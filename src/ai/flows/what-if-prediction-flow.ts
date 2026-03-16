'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const WhatIfScenarioOutputSchema = z.object({
  prediction: z.any(),
  explanation: z.string(),
  impactAnalysis: z.array(z.string()),
});
export type WhatIfScenarioOutput = z.infer<typeof WhatIfScenarioOutputSchema>;

export type RunWhatIfPredictionInput = {
  predictor: any;
  rowData: Record<string, any>;
};

export async function runWhatIfPrediction(input: RunWhatIfPredictionInput): Promise<WhatIfScenarioOutput> {
  const prompt = `You are a predictive model executing a "what-if" scenario.

Model Details:
Task: ${input.predictor.task}
Target: ${input.predictor.target}
Features: ${input.predictor.features.join(', ')}
Logic: ${input.predictor.logic}

Scenario Data:
${JSON.stringify(input.rowData, null, 2)}

Provide a prediction for the target column based on this scenario data and the model's logic.

Return a JSON object with:
{
  "prediction": the predicted value,
  "explanation": "brief explanation of why this prediction was made",
  "impactAnalysis": ["impact 1", "impact 2"]
}

Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return WhatIfScenarioOutputSchema.parse(JSON.parse(cleaned));
}
