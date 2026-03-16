
export const isColumnNumeric = (column: string, data: string): boolean => {
    if (!column || !data) return false;
    const lines = data.trim().split('\n');
    if (lines.length < 2) return false;

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const columnIndex = headers.indexOf(column);
    if (columnIndex === -1) return false;

    // Check a sample of up to 10 data rows to infer type
    const sample = lines.slice(1, 11);
    const numericCount = sample.reduce((acc, line) => {
        const values = line.split(',');
        // Ensure the column exists for the row before attempting to access it
        if (values.length > columnIndex) {
            const value = values[columnIndex]?.trim().replace(/"/g, '');
            // Check if the value is not empty and is a valid number
            if (value && value.trim() !== '' && !isNaN(Number(value.replace(/[^0-9.-]/g, '')))) {
                return acc + 1;
            }
        }
        return acc;
    }, 0);

    // Filter out rows where the column might be empty or missing
    const nonEmptyCells = sample.filter(line => {
        const values = line.split(',');
        if (values.length > columnIndex) {
            const value = values[columnIndex]?.trim().replace(/"/g, '');
            return value && value.trim() !== '';
        }
        return false;
    }).length;

    // If there are no non-empty cells in the sample, we cannot determine the type.
    if (nonEmptyCells === 0) return false;

    // Consider the column numeric if more than half of its non-empty cells are numeric.
    return (numericCount / nonEmptyCells) > 0.5;
};


export const isColumnDate = (column: string, data: string): boolean => {
    if (!column || !data) return false;
    const lines = data.trim().split('\n');
    if (lines.length < 2) return false;

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const columnIndex = headers.indexOf(column);
    if (columnIndex === -1) return false;

    // Check a sample of up to 10 data rows to infer type
    const sample = lines.slice(1, 11);
    const dateCount = sample.reduce((acc, line) => {
        const values = line.split(',');
        if (values.length > columnIndex) {
            const value = values[columnIndex]?.trim().replace(/"/g, '');
            // Basic check for YYYY-MM-DD or MM/DD/YYYY formats and parsable by Date
            if (value && !isNaN(Date.parse(value))) {
                return acc + 1;
            }
        }
        return acc;
    }, 0);

    const nonEmptyCells = sample.filter(line => {
        const values = line.split(',');
        if (values.length > columnIndex) {
            const value = values[columnIndex]?.trim().replace(/"/g, '');
            return value && value.trim() !== '';
        }
        return false;
    }).length;

    if (nonEmptyCells === 0) return false;

    // Consider the column a date if more than half of its non-empty cells are valid dates.
    return (dateCount / nonEmptyCells) > 0.5;
};
