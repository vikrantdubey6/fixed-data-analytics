
export type CleanedData = {
  data: string;
  suggestions: string[];
};

export type AggregationType = 'Sum' | 'Average' | 'Count' | 'None';

export type VisualizationSuggestion = {
  id: number;
  type: 'Bar Chart' | 'Line Chart' | 'Pie Chart' | 'Area Chart' | 'Scatter Plot';
  labelColumn: string;
  valueColumn: string;
  valueColumn2?: string;
  title: string;
  description: string;
  aggregation?: AggregationType;
};

export type Insight = {
  summary: string;
  keyTrends: string[];
  potentialRisks: string[];
  recommendations: string[];
};

// =================================================================================
// Schemas for Prediction Flow v2 (Artifact-based)
// =================================================================================

type ColumnSchema = {
  name: string;
  dataType: 'numeric' | 'categorical' | 'datetime' | 'other';
  role: 'feature' | 'target';
};

type ColumnStats = {
    min?: number;
    max?: number;
    mean?: number;
    median?: number;
    stdDev?: number;
    uniqueValues?: any[];
};

type PreprocessingSchema = {
  stats: Record<string, ColumnStats>;
};

type FeatureSignal = {
  feature: string;
  statistic: string;
  value: number;
  strength: 'weak' | 'moderate' | 'strong';
}

type ClassificationMetrics = {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    confusionMatrix: { name: string, actual: number, predicted: number }[];
};

type RegressionMetrics = {
    rmse: number;
    rSquared: number;
};

export type PredictorArtifact = {
  id: string;
  version: string;
  createdAt: string;
  task: 'REGRESSION' | 'CLASSIFICATION' | 'TIME_SERIES';
  schema: ColumnSchema[];
  target: string;
  features: string[];
  preprocessing: PreprocessingSchema;
  featureSignals: FeatureSignal[];
  sample: Record<string, any>[];
  predictions: any[];
  metrics: ClassificationMetrics | RegressionMetrics | Record<string, any>;
  explanation?: string;
  logic?: string;
};

export type WhatIfScenarioOutput = {
    prediction: any;
    explanation: string;
    impactAnalysis?: string[];
};


// =================================================================================
// Main Report Type
// =================================================================================

export type Report = {
    id: string;
    name: string;
    date: string;
    records: number;
    cleanedData: CleanedData;
    dataSummary: string;
    analysisResults: string;
    insights: Insight;
    visualizations: VisualizationSuggestion[];
    predictor?: PredictorArtifact;
}
