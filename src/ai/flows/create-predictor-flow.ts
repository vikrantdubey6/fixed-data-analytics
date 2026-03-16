'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';
import Papa from 'papaparse';

const PredictorArtifactSchema = z.object({
  id: z.string().optional(),
  version: z.string().optional(),
  createdAt: z.string().optional(),
  task: z.enum(['CLASSIFICATION', 'REGRESSION']),
  target: z.string(),
  features: z.array(z.string()),
  schema: z.array(z.any()).optional(),
  preprocessing: z.any().optional(),
  featureSignals: z.array(z.any()).optional(),
  explanation: z.string().optional(),
  sample: z.array(z.record(z.any())),
  predictions: z.array(z.any()),
  logic: z.string().optional(),
  metrics: z.any().optional(),
});
import type { PredictorArtifact } from '@/types';

const CreatePredictorInputSchema = z.object({
  fileContent: z.string(),
  userPrompt: z.string(),
});
export type CreatePredictorInput = z.infer<typeof CreatePredictorInputSchema>;

export async function createPredictor(input: CreatePredictorInput): Promise<PredictorArtifact> {
  const { data } = Papa.parse(input.fileContent, { header: true, dynamicTyping: true, skipEmptyLines: true });
  const jsonData = data as Record<string, any>[];
  const headers = Object.keys(jsonData[0] || {});
  const dataSample = jsonData.slice(0, 50);

  const prompt = `You are a machine learning expert. The user wants to build a predictor for this goal: "${input.userPrompt}".

IMPORTANT: The target column MUST be one of these exact headers: ${headers.join(', ')}

Data Sample (Top 50 rows):
${JSON.stringify(dataSample, null, 2)}

Your task is to:
1. Identify the target column (must be an EXACT match from the headers above).
2. Identify the best feature columns.
3. Determine if this is a "CLASSIFICATION" or "REGRESSION" task.
4. Provide a simple explanation of how the prediction works.
5. Provide a "logic" field which is a plain text description of the rules or relationship found.
6. Generate "predictions" for the same 50-row sample provided. The "predictions" array MUST have exactly 50 items (or fewer if the sample is shorter).

Return a JSON object with:
{
  "task": "CLASSIFICATION" | "REGRESSION",
  "target": "target_column",
  "features": ["feature1", "feature2"],
  "explanation": "concise explanation",
  "sample": [the EXACT 50-row sample provided to you],
  "predictions": [array of predicted values, same length as sample],
  "logic": "description of the predictive logic"
}

Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  let rawResult;
  try {
     rawResult = JSON.parse(cleaned);
  } catch (e) {
     console.error("AI returned invalid JSON:", text);
     throw new Error("AI returned invalid JSON for the predictor.");
  }
  
  // Normalize task name to uppercase before parsing with Zod
  if (rawResult.task) {
    rawResult.task = rawResult.task.toUpperCase();
  }
  
  // Ensure target exists in headers (simple fix if AI made small case typo)
  if (rawResult.target && !headers.includes(rawResult.target)) {
      const match = headers.find(h => h.toLowerCase() === rawResult.target.toLowerCase());
      if (match) rawResult.target = match;
  }

  const result = PredictorArtifactSchema.parse(rawResult);

  // Fill in mandatory fields for the frontend
  return {
    ...result,
    sample: result.sample || dataSample, // Fallback if AI didn't return sample
    id: result.id || Math.random().toString(36).substring(7),
    version: result.version || '1.0.0',
    createdAt: result.createdAt || new Date().toISOString(),
    schema: result.schema || [],
    preprocessing: result.preprocessing || { stats: {} },
    featureSignals: result.featureSignals || [],
    metrics: result.metrics || {},
    logic: result.logic || result.explanation || '',
  } as PredictorArtifact;
}
