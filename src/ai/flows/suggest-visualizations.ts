'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const VisualizationSchema = z.object({
  type: z.enum(['Bar Chart', 'Line Chart', 'Pie Chart', 'Area Chart', 'Scatter Plot']),
  title: z.string(),
  labelColumn: z.string(),
  valueColumn: z.string(),
  valueColumn2: z.string().optional(),
  description: z.string(),
  aggregation: z.enum(['Sum', 'Average', 'Count', 'None']).optional(),
});

const SuggestVisualizationsOutputSchema = z.object({
  visualizations: z.array(VisualizationSchema),
});

export type SuggestVisualizationsInput = {
  dataSample: string;
};
export type SuggestVisualizationsOutput = z.infer<typeof SuggestVisualizationsOutputSchema>;

export async function suggestVisualizations(input: SuggestVisualizationsInput): Promise<SuggestVisualizationsOutput> {
  const prompt = `You are a data visualization expert. Based on the following CSV data sample, suggest 3-5 different visualizations that would be most insightful for a business user.

Data Sample (CSV):
${input.dataSample}

For each visualization, specify:
1. Type: Bar Chart, Line Chart, Pie Chart, Area Chart, or Scatter Plot.
2. Title: A descriptive title.
3. labelColumn: The column to use for the X-axis or labels.
4. valueColumn: The column to use for the Y-axis or values (must be numeric).
5. valueColumn2: For Scatter Plots, a second numeric column for dot size (optional).
6. description: A brief explanation of what this chart shows and why it's interesting.
7. aggregation: Sum, Average, Count, or None.

Return a JSON object with a "visualizations" key containing the array of suggestions. Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return SuggestVisualizationsOutputSchema.parse(JSON.parse(cleaned));
}
