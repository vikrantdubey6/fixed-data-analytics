'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const VisualizationSchema = z.object({
  type: z.enum(['Bar Chart', 'Line Chart', 'Pie Chart', 'Area Chart', 'Scatter Plot']),
  title: z.string(),
  labelColumn: z.string(),
  valueColumn: z.string(),
  valueColumn2: z.string().optional(),
  description: z.string().optional(),
  aggregation: z.enum(['Sum', 'Average', 'Count', 'None']).optional(),
});

const ExplainVisualizationInputSchema = z.object({
  fileContent: z.string(),
  visualization: VisualizationSchema,
});
export type ExplainVisualizationInput = z.infer<typeof ExplainVisualizationInputSchema>;

const ExplainVisualizationOutputSchema = z.object({
  explanation: z.string(),
});
export type ExplainVisualizationOutput = z.infer<typeof ExplainVisualizationOutputSchema>;

export async function explainVisualization(input: ExplainVisualizationInput): Promise<ExplainVisualizationOutput> {
  const prompt = `You are a data analyst telling a story. Explain this visualization in a way that is insightful for a business user.

Visualization Config:
${JSON.stringify(input.visualization, null, 2)}

Data Sample (CSV):
${input.fileContent}

Provide a 2-3 paragraph explanation in markdown. Focus on the "so what?" behind the data. If there are interesting trends or outliers visible, mention them.

Return a JSON object with an "explanation" key. Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return ExplainVisualizationOutputSchema.parse(JSON.parse(cleaned));
}
