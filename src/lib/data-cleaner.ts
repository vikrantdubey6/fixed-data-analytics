
import Papa from 'papaparse';
import type { RefineDataOutput } from '@/ai/flows/refine-data-flow';

export type CleaningSummary = {
    removedDuplicateRows: number;
    removedEmptyRows: number;
    filledMissingValues: number;
    droppedColumns: string[];
    originalRowCount: number;
    finalRowCount: number;
};

type DataRow = Record<string, any>;

/**
 * Parses the raw CSV string into an array of objects.
 * @param csvString The raw CSV data.
 * @returns An array of data rows.
 */
function parseCsv(csvString: string): DataRow[] {
    const { data } = Papa.parse<DataRow>(csvString, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        transformHeader: header => header.trim(),
    });
    return data;
}

/**
 * Converts the cleaned data array back into a CSV string.
 * @param data The array of cleaned data rows.
 * @returns A CSV formatted string.
 */
function toCsv(data: DataRow[]): string {
    if (data.length === 0) return "";
    return Papa.unparse(data);
}

/**
 * Implements the robust generic data cleaning pipeline.
 * @param csvString The raw CSV data string.
 * @returns An object containing the cleaned data as a CSV string and a summary of actions taken.
 */
export function cleanDataset(csvString: string): { cleanedCsv: string; summary: CleaningSummary } {
    const originalData = parseCsv(csvString);
    const originalRowCount = originalData.length;
    let cleanedData = [...originalData];
    
    let removedDuplicateRows = 0;
    let removedEmptyRows = 0;
    let filledMissingValues = 0;
    
    // =================================================================
    // 1. Standardize missing values and trim strings
    // =================================================================
    cleanedData = cleanedData.map(row => {
        const newRow: DataRow = {};
        for (const key in row) {
            let value = row[key];
            if (typeof value === 'string') {
                value = value.trim();
                if (['', 'null', 'na', 'n/a', 'nan', 'undefined'].includes(value.toLowerCase())) {
                    value = null;
                    filledMissingValues++;
                }
            } else if (value === undefined || (typeof value === 'number' && !isFinite(value))) {
                value = null;
                filledMissingValues++;
            }
            newRow[key] = value;
        }
        return newRow;
    });

    // =================================================================
    // 2. Remove rows that are entirely empty (all null values)
    // =================================================================
    const dataAfterEmptyRowRemoval = cleanedData.filter(row => {
        return !Object.values(row).every(val => val === null);
    });
    removedEmptyRows = cleanedData.length - dataAfterEmptyRowRemoval.length;
    cleanedData = dataAfterEmptyRowRemoval;

    // =================================================================
    // 3. Remove duplicate rows
    // =================================================================
    const uniqueRows = new Map<string, DataRow>();
    cleanedData.forEach(row => {
        const rowString = JSON.stringify(Object.values(row).sort());
        if (!uniqueRows.has(rowString)) {
            uniqueRows.set(rowString, row);
        }
    });
    const dataAfterDuplicateRemoval = Array.from(uniqueRows.values());
    removedDuplicateRows = cleanedData.length - dataAfterDuplicateRemoval.length;
    cleanedData = dataAfterDuplicateRemoval;

    // =================================================================
    // 4. Drop columns that are completely empty
    // =================================================================
    const columnsToDrop: string[] = [];
    if (cleanedData.length > 0) {
        const headers = Object.keys(cleanedData[0]);
        headers.forEach(header => {
            const isColumnEmpty = cleanedData.every(row => row[header] === null || row[header] === undefined);
            if (isColumnEmpty) {
                columnsToDrop.push(header);
            }
        });

        if (columnsToDrop.length > 0) {
            cleanedData = cleanedData.map(row => {
                const newRow = { ...row };
                columnsToDrop.forEach(col => delete newRow[col]);
                return newRow;
            });
        }
    }
    
    const finalRowCount = cleanedData.length;
    const cleanedCsv = toCsv(cleanedData);

    const summary: CleaningSummary = {
        removedDuplicateRows,
        removedEmptyRows,
        filledMissingValues,
        droppedColumns: columnsToDrop,
        originalRowCount,
        finalRowCount,
    };

    return { cleanedCsv, summary };
}


/**
 * Applies a structured refinement command to a dataset.
 * @param data The dataset as an array of objects.
 * @param command The structured command from the AI.
 * @returns The modified dataset.
 */
export function applyRefinement(data: DataRow[], command: RefineDataOutput): DataRow[] {
    const { operation, parameters } = command;

    switch (operation) {
        case 'filter':
            if (!parameters.conditions) return data;
            return data.filter(row => {
                return parameters.conditions!.every(cond => {
                    const rowValue = row[cond.column];
                    const condValue = cond.value;
                    const rowValueNum = parseFloat(rowValue);
                    const condValueNum = parseFloat(condValue);

                    switch (cond.operator) {
                        case '==': return rowValue == condValue;
                        case '!=': return rowValue != condValue;
                        case '>': return !isNaN(rowValueNum) && !isNaN(condValueNum) && rowValueNum > condValueNum;
                        case '<': return !isNaN(rowValueNum) && !isNaN(condValueNum) && rowValueNum < condValueNum;
                        case '>=': return !isNaN(rowValueNum) && !isNaN(condValueNum) && rowValueNum >= condValueNum;
                        case '<=': return !isNaN(rowValueNum) && !isNaN(condValueNum) && rowValueNum <= condValueNum;
                        case 'contains': return String(rowValue).toLowerCase().includes(String(condValue).toLowerCase());
                        case 'not contains': return !String(rowValue).toLowerCase().includes(String(condValue).toLowerCase());
                        default: return true;
                    }
                });
            });

        case 'remove_column':
            const colToRemove = parameters.column;
            if (!colToRemove) return data;
            return data.map(row => {
                const newRow = { ...row };
                delete newRow[colToRemove];
                return newRow;
            });

        case 'rename_column':
            const { oldName, newName } = parameters;
            if (!oldName || !newName) return data;
            return data.map(row => {
                if (row.hasOwnProperty(oldName)) {
                    const newRow = { ...row, [newName]: row[oldName] };
                    delete newRow[oldName];
                    return newRow;
                }
                return row;
            });

        case 'fill_na':
            const { column: colToFill, fillValue } = parameters;
            if (!colToFill) return data;
            return data.map(row => {
                if (row[colToFill] === null || row[colToFill] === undefined) {
                    return { ...row, [colToFill]: fillValue };
                }
                return row;
            });

        default:
            return data;
    }
}
