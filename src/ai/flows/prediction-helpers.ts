

export type ModelType = "REGRESSION" | "CLASSIFICATION";

/**
 * Determines the model type based on the target column's data.
 */
export function determineModelType(data: Record<string, any>[], targetColumn: string): ModelType {
  const sampleValue = data[0]?.[targetColumn];
  if (typeof sampleValue === 'number') {
    // Could add more heuristics, e.g., if there are few unique numbers, it might be classification.
    // For now, number -> REGRESSION is a safe bet.
    return "REGRESSION";
  }
  return "CLASSIFICATION";
}

/**
 * Calculates performance metrics after getting predictions.
 */
export function calculateMetrics(modelType: ModelType, actuals: any[], predictions: any[]): Record<string, number> {
  if (modelType === 'CLASSIFICATION') {
    let correct = 0;
    for (let i = 0; i < actuals.length; i++) {
      // Note: May need type coercion (e.g., '5' vs 5)
      if (String(actuals[i]).toLowerCase() === String(predictions[i]).toLowerCase()) {
        correct++;
      }
    }
    const accuracy = actuals.length > 0 ? correct / actuals.length : 0;
    return { accuracy: accuracy * 100 }; // Return as a percentage
  }
  
  if (modelType === 'REGRESSION') {
    let sumOfSquaredErrors = 0;
    for (let i = 0; i < actuals.length; i++) {
      const actual = Number(actuals[i]);
      const predicted = Number(predictions[i]);
      if (!isNaN(actual) && !isNaN(predicted)) {
          const error = actual - predicted;
          sumOfSquaredErrors += error * error;
      }
    }
    const meanSquaredError = actuals.length > 0 ? sumOfSquaredErrors / actuals.length : 0;
    const rmse = Math.sqrt(meanSquaredError);

    // Calculate R-squared
    const meanActual = actuals.reduce((acc, val) => acc + Number(val), 0) / actuals.length;
    let totalSumOfSquares = 0;
    for (let i = 0; i < actuals.length; i++) {
        const actual = Number(actuals[i]);
        if (!isNaN(actual)) {
            totalSumOfSquares += Math.pow(actual - meanActual, 2);
        }
    }
    const rSquared = totalSumOfSquares > 0 ? 1 - (sumOfSquaredErrors / totalSumOfSquares) : 1;

    return { rmse, rSquared: rSquared * 100 };
  }

  return {};
}
