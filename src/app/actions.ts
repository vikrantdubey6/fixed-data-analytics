
'use server';

import { suggestInsights } from '@/ai/flows/suggest-insights';
import { suggestVisualizations } from '@/ai/flows/suggest-visualizations';
import { refineData as refineDataFlow } from '@/ai/flows/refine-data-flow';
import { questionInsights as questionInsightsFlow } from '@/ai/flows/question-insights-flow';
import { generateVisualization as generateVisualizationFlow } from '@/ai/flows/generate-visualization-flow';
import { explainVisualization as explainVisualizationFlow } from '@/ai/flows/explain-visualization-flow';
import { createPredictor as createPredictorFlow } from '@/ai/flows/create-predictor-flow';
import { runWhatIfPrediction as runWhatIfPredictionFlow } from '@/ai/flows/what-if-prediction-flow';

import type { VisualizationSuggestion, Insight, CleanedData, PredictorArtifact, WhatIfScenarioOutput } from '@/types';
import { cleanDataset, applyRefinement, type CleaningSummary } from '@/lib/data-cleaner';
import { calculateMetrics } from '@/lib/prediction-utils';
import Papa from 'papaparse';


function formatCleaningSummary(summary: CleaningSummary, fileName: string): { dataSummary: string, analysisResults: string[] } {
    const analysisResults: string[] = [];

    if (summary.originalRowCount !== summary.finalRowCount) {
        analysisResults.push(`Started with ${summary.originalRowCount} records and finished with ${summary.finalRowCount}.`);
    }
    if (summary.removedEmptyRows > 0) {
        analysisResults.push(`Removed ${summary.removedEmptyRows} empty row(s).`);
    }
    if (summary.removedDuplicateRows > 0) {
        analysisResults.push(`Removed ${summary.removedDuplicateRows} duplicate row(s).`);
    }
    if (summary.filledMissingValues > 0) {
        analysisResults.push(`Standardized ${summary.filledMissingValues} missing or empty value(s).`);
    }
    if (summary.droppedColumns.length > 0) {
        analysisResults.push(`Dropped ${summary.droppedColumns.length} empty column(s): ${summary.droppedColumns.join(', ')}.`);
    }

    if (analysisResults.length === 0) {
       analysisResults.push("No immediate cleaning issues were found. The dataset looks well-structured.");
    }
    
    const dataSummary = `The dataset from ${fileName} has been successfully cleaned and processed.`;
    
    return { dataSummary, analysisResults };
}

export async function processData(fileContent: string, fileName:string) {
    try {
        const { cleanedCsv, summary } = cleanDataset(fileContent);
        
        const { dataSummary, analysisResults } = formatCleaningSummary(summary, fileName);

        const cleanedData: CleanedData = {
            data: cleanedCsv,
            suggestions: analysisResults
        };
        
        return { cleanedData, dataSummary, analysisResults: analysisResults.join(' ') };

    } catch (error: any) {
        console.error('Error processing data:', error);
        return { error: `Failed to process data. ${error.message || 'Please check the file format.'}` };
    }
}


export async function getInsights(dataSummary: string, analysisResults: string, cleanedData: string): Promise<{ insights: Insight } | { error: string }> {
    if (!cleanedData) {
      return { error: 'Cleaned data is not available to generate insights.' };
    }
    try {
      const dataSample = cleanedData.split('\n').slice(0, 20).join('\n');
      const result = await suggestInsights({
          dataSummary,
          analysisResults,
          dataSample,
      });
      return { insights: result };
    } catch(e) {
      console.error('Error generating insights:', e);
      return { error: 'Failed to generate insights.' };
    }
}

export async function getVisualizations(cleanedData: string): Promise<{ visualizations: VisualizationSuggestion[] } | { error: string }> {
  if (!cleanedData) {
    return { error: 'Cleaned data is not available to suggest visualizations.' };
  }
  try {
    const dataSample = cleanedData.split('\n').slice(0, 50).join('\n');
    const result = await suggestVisualizations({ dataSample });

    const visualizationsWithIds = result.visualizations.map((viz, index) => ({
      ...viz,
      id: index + 1,
    }));

    return { visualizations: visualizationsWithIds };
  } catch (e) {
    console.error('Error suggesting visualizations:', e);
    return { error: 'Failed to suggest visualizations.' };
  }
}

export async function refineData(fileContent: string, command: string) {
  if (!fileContent || !command) {
    return { error: 'Data and command must be provided.' };
  }
  try {
    const { data } = Papa.parse(fileContent, { header: true, skipEmptyLines: true });
    const jsonData = data as any[];
    if (!jsonData.length) {
        return { error: 'Cannot refine empty data.' };
    }
    const headers = Object.keys(jsonData[0] as object);

    // Step 1: Get structured command from AI
    const structuredCommand = await refineDataFlow({ headers, command });
    
    // Step 2: Apply the command using our own logic
    const refinedJsonData = applyRefinement(jsonData, structuredCommand);

    // Step 3: Convert back to CSV
    const refinedCsv = Papa.unparse(refinedJsonData);

    return { refinedData: refinedCsv };
  } catch (error) {
    console.error('Error refining data:', error);
    return { error: `Failed to apply the cleaning command. ${error}` };
  }
}

export async function questionInsights(cleanedData: string, question: string) {
  if (!cleanedData || !question) {
    return { error: 'Data and question must be provided.' };
  }
  try {
    const dataSample = cleanedData.split('\n').slice(0, 50).join('\n');
    const result = await questionInsightsFlow({ dataSample, question });
    return { answer: result.answer };
  } catch (error) {
    console.error('Error answering question:', error);
    return { error: 'Failed to get an answer from the AI.' };
  }
}

export async function generateVisualization(headers: string[], prompt: string) {
    if (!prompt || headers.length === 0) {
        return { error: 'Prompt and data headers must be provided.' };
    }
    try {
        const result = await generateVisualizationFlow({ headers, prompt });
        return { visualization: result };
    } catch (e) {
        console.error('Error generating visualization:', e);
        return { error: 'The AI could not generate a chart from your command. Please try rephrasing it.' };
    }
}

export async function explainVisualization(cleanedData: string, visualization: VisualizationSuggestion) {
    if (!cleanedData || !visualization) {
        return { error: 'Data and visualization config must be provided.' };
    }
    try {
        const dataSample = cleanedData.split('\n').slice(0, 50).join('\n');
        const result = await explainVisualizationFlow({ fileContent: dataSample, visualization });
        return { explanation: result.explanation };
    } catch(e) {
        console.error('Error explaining visualization:', e);
        return { error: 'Failed to generate an explanation for this chart.' };
    }
}

export async function createPredictor(fileContent: string, userPrompt: string): Promise<{ predictor: PredictorArtifact } | { error: string }> {
  if (!fileContent || !userPrompt) {
    return { error: 'Data and a prediction goal must be provided.' };
  }
  try {
    const artifact = await createPredictorFlow({ fileContent, userPrompt });
    
    // Post-process: calculate metrics on the sample that was used for prediction.
    const actuals = artifact.sample.map(row => row[artifact.target]);
    
    if (actuals.length !== artifact.predictions.length) {
       console.warn(`Metrics calculation mismatch: ${actuals.length} actuals vs ${artifact.predictions.length} predictions.`);
       // Handle mismatch if necessary, e.g., by truncating or padding one array
    }

    const metrics = calculateMetrics(artifact.task, actuals, artifact.predictions);
    artifact.metrics = metrics;

    return { predictor: artifact };
  } catch (e: any) {
    console.error('Error creating predictor:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred';
    return { error: `Prediction engine encountered an issue: ${errorMessage}` };
  }
}

export async function runWhatIfPrediction(predictor: PredictorArtifact, rowData: Record<string, any>): Promise<{ result: WhatIfScenarioOutput } | { error: string }> {
    if (!predictor || !rowData) {
        return { error: 'Predictor and scenario data must be provided.' };
    }
    try {
        const result = await runWhatIfPredictionFlow({ predictor, rowData }) as WhatIfScenarioOutput;
        return { result };
    } catch (e: any) {
        console.error('Error running what-if scenario:', e);
        return { error: `What-if prediction failed. ${e.message || 'An unknown error occurred.'}` };
    }
}
