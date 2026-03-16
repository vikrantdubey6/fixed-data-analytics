
import type { PredictorArtifact } from "@/types";
import { sampleCorrelation, min, max, mean, median, standardDeviation } from 'simple-statistics';
import { chiSquaredTest } from './stats-utils';

type ColumnInfo = {
    name: string;
    dataType: 'numeric' | 'categorical' | 'datetime' | 'other';
    role: 'feature' | 'target';
};

type FeatureSignal = {
    feature: string;
    statistic: string;
    value: number;
    strength: 'weak' | 'moderate' | 'strong';
}

/**
 * Analyzes columns of a dataset to determine their data type and role.
 */
export function analyzeColumns(data: Record<string, any>[], targetColumn: string): ColumnInfo[] {
    if (data.length === 0) return [];
    const headers = Object.keys(data[0]);

    return headers.map(header => {
        let dataType: ColumnInfo['dataType'] = 'other';
        const nonNullValues = data.map(row => row[header]).filter(v => v !== null && v !== undefined);
        
        if (nonNullValues.length > 0) {
            const numericCount = nonNullValues.filter(v => typeof v === 'number' && isFinite(v)).length;
            const dateCount = nonNullValues.filter(v => v instanceof Date || !isNaN(Date.parse(v))).length;

            if (numericCount / nonNullValues.length > 0.8) {
                dataType = 'numeric';
            } else if (dateCount / nonNullValues.length > 0.8) {
                dataType = 'datetime';
            } else if (new Set(nonNullValues).size / nonNullValues.length < 0.5 || nonNullValues.every(v => typeof v === 'string')) {
                dataType = 'categorical';
            }
        }

        return {
            name: header,
            dataType,
            role: header === targetColumn ? 'target' : 'feature',
        };
    });
}

/**
 * Determines the machine learning task based on the target column's data type.
 */
export function determineTask(targetDataType?: ColumnInfo['dataType']): PredictorArtifact['task'] {
    if (targetDataType === 'numeric') return 'REGRESSION';
    if (targetDataType === 'datetime') return 'TIME_SERIES';
    return 'CLASSIFICATION';
}

function getSignalStrength(value: number): 'weak' | 'moderate' | 'strong' {
    const absValue = Math.abs(value);
    if (absValue < 0.3) return 'weak';
    if (absValue < 0.7) return 'moderate';
    return 'strong';
}

/**
 * Calculates signals between features and the target variable.
 */
export function calculateFeatureSignals(sample: Record<string, any>[], features: string[], target: string, task: PredictorArtifact['task']): FeatureSignal[] {
    const signals: FeatureSignal[] = [];
    const targetValues = sample.map(row => row[target]);

    if(task === 'REGRESSION') {
        const numericTarget = targetValues.map(v => Number(v)).filter(v => !isNaN(v));
        features.forEach(feature => {
            const featureValues = sample.map(row => Number(row[feature])).filter(v => !isNaN(v));
            if (featureValues.length < 2 || numericTarget.length < 2) return;
            try {
                const correlation = sampleCorrelation(featureValues, numericTarget);
                if(!isNaN(correlation)) {
                    signals.push({ feature, statistic: 'Pearson', value: Math.abs(correlation), strength: getSignalStrength(correlation) });
                }
            } catch(e) {
                // simple-statistics can throw error if variance is zero
                console.warn(`Could not calculate correlation for ${feature}:`, e);
            }
        });
    } else { // CLASSIFICATION
         features.forEach(feature => {
            const featureValues = sample.map(row => row[feature]);
            try {
                const contingencyTable: number[][] = [];
                const featureCategories = [...new Set(featureValues)];
                const targetCategories = [...new Set(targetValues)];

                if (featureCategories.length < 2 || targetCategories.length < 2) return;

                targetCategories.forEach(tc => {
                    const row: number[] = [];
                    featureCategories.forEach(fc => {
                        row.push(sample.filter(r => r[target] === tc && r[feature] === fc).length);
                    });
                    contingencyTable.push(row);
                });
                
                const chi2Result = chiSquaredTest(contingencyTable);
                const chi2 = chi2Result.value;
                if(!isNaN(chi2)) {
                    // Normalize by sample size for a more comparable strength measure (Cramer's V)
                    const n = sample.length;
                    const k = Math.min(featureCategories.length, targetCategories.length);
                    const cramersV = Math.sqrt(chi2 / (n * (k - 1)));
                    signals.push({ feature, statistic: 'Chi-Squared', value: chi2, strength: getSignalStrength(cramersV) });
                }

            } catch(e) {
                console.warn(`Could not calculate Chi-Squared for ${feature}:`, e);
            }
         });
    }
    return signals;
}

/**
 * Calculates performance metrics after getting predictions.
 */
export function calculateMetrics(task: PredictorArtifact['task'], actuals: any[], predictions: any[]): Record<string, any> {
  if (task === 'CLASSIFICATION') {
    let truePositives = 0;
    let trueNegatives = 0;
    let falsePositives = 0;
    let falseNegatives = 0;
    
    // Determine the 'positive' class. Handle numeric/string cases.
    const uniqueActuals = [...new Set(actuals)];
    const positiveClass = String(uniqueActuals.length > 1 ? uniqueActuals[1] : uniqueActuals[0]);

    for (let i = 0; i < actuals.length; i++) {
        const actual = String(actuals[i]);
        const predicted = String(predictions[i]);

        if(actual === positiveClass && predicted === positiveClass) truePositives++;
        else if(actual !== positiveClass && predicted !== positiveClass) trueNegatives++;
        else if(actual !== positiveClass && predicted === positiveClass) falsePositives++;
        else if(actual === positiveClass && predicted !== positiveClass) falseNegatives++;
    }
    
    const accuracy = (truePositives + trueNegatives) / actuals.length;
    const precision = truePositives / (truePositives + falsePositives) || 0;
    const recall = truePositives / (truePositives + falseNegatives) || 0;
    const f1Score = 2 * (precision * recall) / (precision + recall) || 0;

    return { 
        accuracy, 
        precision,
        recall,
        f1Score,
        confusionMatrix: [
            { name: 'True Positive', actual: truePositives + falseNegatives, predicted: truePositives },
            { name: 'False Negative', actual: truePositives + falseNegatives, predicted: falseNegatives },
            { name: 'True Negative', actual: falsePositives + trueNegatives, predicted: trueNegatives },
            { name: 'False Positive', actual: falsePositives + trueNegatives, predicted: falsePositives },
        ]
    };
  }
  
  if (task === 'REGRESSION') {
    let sumOfSquaredErrors = 0;
    const actualNumbers: number[] = [];

    for (let i = 0; i < actuals.length; i++) {
      const actual = Number(actuals[i]);
      const predicted = Number(predictions[i]);
      if (!isNaN(actual) && !isNaN(predicted)) {
          actualNumbers.push(actual);
          const error = actual - predicted;
          sumOfSquaredErrors += error * error;
      }
    }
    const meanSquaredError = actualNumbers.length > 0 ? sumOfSquaredErrors / actualNumbers.length : 0;
    const rmse = Math.sqrt(meanSquaredError);

    // Calculate R-squared
    const meanActual = actualNumbers.length > 0 ? mean(actualNumbers) : 0;
    let totalSumOfSquares = 0;
    for (const actual of actualNumbers) {
        totalSumOfSquares += Math.pow(actual - meanActual, 2);
    }
    const rSquared = totalSumOfSquares > 0 ? 1 - (sumOfSquaredErrors / totalSumOfSquares) : 1;

    return { rmse, rSquared };
  }

  return {};
}

/**
 * Calculates summary statistics for given columns in a dataset.
 */
export function getColumnStats(data: Record<string, any>[], columns: string[]): Record<string, any> {
    const stats: Record<string, any> = {};
    if (data.length === 0) return stats;

    columns.forEach(col => {
        const values = data.map(row => row[col]).filter(v => v !== null && v !== undefined);
        if (values.length === 0) return;

        const numericValues = values.map(Number).filter(v => !isNaN(v) && isFinite(v));

        if (numericValues.length / values.length > 0.8) { // Treat as numeric
            stats[col] = {
                min: min(numericValues),
                max: max(numericValues),
                mean: mean(numericValues),
                median: median(numericValues),
                stdDev: standardDeviation(numericValues),
            };
        } else { // Treat as categorical
            stats[col] = {
                uniqueValues: [...new Set(values)].slice(0, 100), // Limit to 100 unique values
            };
        }
    });

    return stats;
}
