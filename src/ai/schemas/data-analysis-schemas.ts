
/**
 * @fileOverview This file contains all Zod schemas and TypeScript types for data analysis flows.
 * It is designed to be a single source of truth for data structures, safe for import in any environment.
 */

import { z } from 'zod';

// =================================================================================
// Schemas for Main Report Generation Flows
// =================================================================================

export const CleanDataInputSchema = z.object({
  fileContent: z.string().describe("The raw data content, typically a CSV string."),
  fileName: z.string().describe("The name of the uploaded file.")
});
export type CleanDataInput = z.infer<typeof CleanDataInputSchema>;

export const CleanDataOutputSchema = z.object({
    cleanedData: z.string().describe("The cleaned, valid CSV data as a single string."),
    cleaningSuggestions: z.array(z.string()).describe('A list of actions taken to clean the data (e.g., "Removed 3 rows with missing values").'),
});
export type CleanDataOutput = z.infer<typeof CleanDataOutputSchema>;


export const InsightsInputSchema = z.object({
    fileContent: z.string().describe("The cleaned CSV data string."),
});
export type InsightsInput = z.infer<typeof InsightsInputSchema>;

export const InsightsOutputSchema = z.object({
    summary: z.string().describe("A brief, high-level executive summary of the data's key findings."),
    keyTrends: z.array(z.string()).describe("A list of the most important trends, patterns, or correlations found in the data."),
    potentialRisks: z.array(z.string()).describe("A list of potential risks, anomalies, or areas of concern identified in the data."),
    recommendations: z.array(z.string()).describe("A list of actionable recommendations or next steps based on the analysis."),
});
export type InsightsOutput = z.infer<typeof InsightsOutputSchema>;


export const VisualizationSuggestionSchema = z.object({
  type: z.enum(['Bar Chart', 'Line Chart', 'Pie Chart', 'Area Chart', 'Scatter Plot']),
  labelColumn: z.string(),
  valueColumn: z.string(),
  valueColumn2: z.string().optional(),
  title: z.string(),
  description: z.string(),
  aggregation: z.enum(['Sum', 'Average', 'Count', 'None']),
});

export const VisualizationSuggestionsInputSchema = z.object({
    fileContent: z.string().describe("The cleaned CSV data string."),
});
export type VisualizationSuggestionsInput = z.infer<typeof VisualizationSuggestionsInputSchema>;

export const VisualizationSuggestionsOutputSchema = z.object({
    visualizationSuggestions: z.array(VisualizationSuggestionSchema).describe("An array of 3-5 relevant visualization suggestions."),
});
export type VisualizationSuggestionsOutput = z.infer<typeof VisualizationSuggestionsOutputSchema>;


// =================================================================================
// Schemas for Ancillary Standalone Flows
// =================================================================================

export const RefineDataInputSchema = z.object({
  fileContent: z.string(),
  command: z.string(),
});
export type RefineDataInput = z.infer<typeof RefineDataInputSchema>;

export const RefineDataOutputSchema = z.object({
  refinedData: z.string(),
});
export type RefineDataOutput = z.infer<typeof RefineDataOutputSchema>;


export const AskQuestionInputSchema = z.object({
    fileContent: z.string(),
    question: z.string(),
});
export type AskQuestionInput = z.infer<typeof AskQuestionInputSchema>;

export const AskQuestionOutputSchema = z.object({
    answer: z.string(),
});
export type AskQuestionOutput = z.infer<typeof AskQuestionOutputSchema>;


export const ExplainVisualizationInputSchema = z.object({
    fileContent: z.string(),
    visualization: VisualizationSuggestionSchema,
});
export type ExplainVisualizationInput = z.infer<typeof ExplainVisualizationInputSchema>;

export const ExplainVisualizationOutputSchema = z.object({
    explanation: z.string().describe("A comprehensive but easy-to-understand explanation of the chart's meaning and significance. Use markdown for formatting, especially bolding for key terms."),
});
export type ExplainVisualizationOutput = z.infer<typeof ExplainVisualizationOutputSchema>;


export const GenerateVisualizationInputSchema = z.object({
    headers: z.array(z.string()),
    prompt: z.string(),
});
export type GenerateVisualizationInput = z.infer<typeof GenerateVisualizationInputSchema>;

export const GenerateVisualizationOutputSchema = VisualizationSuggestionSchema.omit({ description: true });


export const DataSummaryInputSchema = z.object({
    fileContent: z.string().describe("The cleaned CSV data string."),
});
export type DataSummaryInput = z.infer<typeof DataSummaryInputSchema>;

export const DataSummaryOutputSchema = z.object({
    dataSummary: z.string().describe("A brief, high-level overview of the data, including the number of records, columns, and main topics."),
    analysisResults: z.string().describe("A deeper analysis of the data, identifying key correlations, distributions, and any notable outliers."),
});
export type DataSummaryOutput = z.infer<typeof DataSummaryOutputSchema>;


// =================================================================================
// Schemas for Prediction Flow v2 (Artifact-based)
// =================================================================================

const ColumnSchema = z.object({
  name: z.string(),
  dataType: z.enum(['numeric', 'categorical', 'datetime', 'other']),
  role: z.enum(['feature', 'target'])
});

const ColumnStatsSchema = z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    mean: z.number().optional(),
    median: z.number().optional(),
    stdDev: z.number().optional(),
    uniqueValues: z.array(z.any()).optional(),
});

const PreprocessingSchema = z.object({
  stats: z.record(z.string(), ColumnStatsSchema).describe("Key-value pairs of column name and its calculated statistics."),
});

const FeatureSignalSchema = z.object({
  feature: z.string(),
  statistic: z.string().describe("e.g., Pearson, Chi-Squared"),
  value: z.number(),
  strength: z.enum(['weak', 'moderate', 'strong']),
});

const ClassificationMetricsSchema = z.object({
    accuracy: z.number(),
    precision: z.number(),
    recall: z.number(),
    f1Score: z.number(),
    confusionMatrix: z.array(z.object({
        name: z.string(),
        actual: z.number(),
        predicted: z.number()
    })),
});

const RegressionMetricsSchema = z.object({
    rmse: z.number(),
    rSquared: z.number(),
});

export const PredictorArtifactSchema = z.object({
  id: z.string(),
  version: z.string(),
  createdAt: z.string(),
  task: z.enum(['REGRESSION', 'CLASSIFICATION', 'TIME_SERIES']),
  schema: z.array(ColumnSchema),
  target: z.string(),
  features: z.array(z.string()),
  preprocessing: PreprocessingSchema,
  featureSignals: z.array(FeatureSignalSchema),
  sample: z.array(z.record(z.any())).describe("The first 250 rows of the data, used for training and baseline metrics."),
  predictions: z.array(z.any()).describe("The predictions generated by the AI for the sample data."),
  metrics: z.union([ClassificationMetricsSchema, RegressionMetricsSchema, z.record(z.any())]),
});
export type PredictorArtifact = z.infer<typeof PredictorArtifactSchema>;

export const CreatePredictorInputSchema = z.object({
  fileContent: z.string(),
  userPrompt: z.string(),
});
export type CreatePredictorInput = z.infer<typeof CreatePredictorInputSchema>;


export const WhatIfScenarioInputSchema = z.object({
    predictor: PredictorArtifactSchema,
    rowData: z.record(z.any()).describe("A single row of data for a 'what-if' scenario."),
});
export type WhatIfScenarioInput = z.infer<typeof WhatIfScenarioInputSchema>;

export const WhatIfScenarioOutputSchema = z.object({
    prediction: z.any().describe("The predicted value for the scenario."),
    explanation: z.string().describe("A human-readable explanation for the prediction."),
});
export type WhatIfScenarioOutput = z.infer<typeof WhatIfScenarioOutputSchema>;
