/**
 * Computes the Chi-Squared statistic for a contingency table.
 * 
 * @param matrix A 2D array representing the contingency table.
 * @returns An object containing the chi-squared value and optionally other metadata.
 */
export function chiSquaredTest(matrix: number[][]): { value: number } {
  const rowSums = matrix.map(row => row.reduce((a, b) => a + b, 0));
  const total = rowSums.reduce((a, b) => a + b, 0);
  const colSums = matrix[0].map((_, i) => matrix.reduce((sum, row) => sum + row[i], 0));

  let chiSquared = 0;

  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[i].length; j++) {
      const observed = matrix[i][j];
      const expected = (rowSums[i] * colSums[j]) / total;
      
      if (expected > 0) {
        chiSquared += Math.pow(observed - expected, 2) / expected;
      }
    }
  }

  return { value: chiSquared };
}
