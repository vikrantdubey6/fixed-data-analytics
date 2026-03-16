'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const QuestionInsightsInputSchema = z.object({
  dataSample: z.string(),
  question: z.string(),
});
export type QuestionInsightsInput = z.infer<typeof QuestionInsightsInputSchema>;

const QuestionInsightsOutputSchema = z.object({
  answer: z.string(),
});
export type QuestionInsightsOutput = z.infer<typeof QuestionInsightsOutputSchema>;

export async function questionInsights(input: QuestionInsightsInput): Promise<QuestionInsightsOutput> {
  const prompt = `You are a data analyst assistant. Your task is to answer a user's question based on the provided data sample. Be direct, use the data to back up your answer, and keep it concise.

Data Sample (CSV):
${input.dataSample}

User's Question:
"${input.question}"

Based on the data, provide a clear and direct answer to the question in a JSON object with an "answer" key. Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return QuestionInsightsOutputSchema.parse(JSON.parse(cleaned));
}
