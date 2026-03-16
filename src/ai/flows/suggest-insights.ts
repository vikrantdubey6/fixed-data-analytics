'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const OutputSchema = z.object({
  summary: z.string(),
  keyTrends: z.array(z.string()),
  potentialRisks: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type SuggestInsightsInput = {
  dataSample: string;
  dataSummary: string;
  analysisResults: string;
};
export type SuggestInsightsOutput = z.infer<typeof OutputSchema>;

export async function suggestInsights(input: SuggestInsightsInput): Promise<SuggestInsightsOutput> {
  const prompt = `You are a senior data analyst. Your audience is a non-technical business executive.

Context:
- Data Cleaning Summary: ${input.dataSummary}
- Initial Analysis: ${input.analysisResults}
- Cleaned Data Sample (CSV):
${input.dataSample}

Return a JSON object with exactly these keys:
{
  "summary": "2-3 sentence executive summary",
  "keyTrends": ["trend 1", "trend 2", "trend 3"],
  "potentialRisks": ["risk 1", "risk 2"],
  "recommendations": ["recommendation 1", "recommendation 2"]
}

Use **bold** markdown to highlight key business terms. Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return OutputSchema.parse(JSON.parse(cleaned));
}
