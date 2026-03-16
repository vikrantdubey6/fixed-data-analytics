'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const VisualizationSchema = z.object({
  type: z.enum(['Bar Chart', 'Line Chart', 'Pie Chart', 'Area Chart', 'Scatter Plot']),
  title: z.string(),
  labelColumn: z.string(),
  valueColumn: z.string(),
  valueColumn2: z.string().optional(),
  aggregation: z.enum(['Sum', 'Average', 'Count', 'None']).optional(),
});

export type GenerateVisualizationInput = {
  headers: string[];
  prompt: string;
};
export type GenerateVisualizationOutput = z.infer<typeof VisualizationSchema>;

export async function generateVisualization(input: GenerateVisualizationInput): Promise<GenerateVisualizationOutput> {
  const prompt = `You are a data visualization assistant. The user wants to create a chart based on this prompt: "${input.prompt}".

Available Columns: ${input.headers.join(', ')}

Available Chart Types: Bar Chart, Line Chart, Pie Chart, Area Chart, Scatter Plot.

Return a JSON object with:
{
  "type": "one of the above",
  "title": "a descriptive title",
  "labelColumn": "the column for the X-axis/label",
  "valueColumn": "the column for the Y-axis/value",
  "valueColumn2": "optional second numeric column for scatter dot size",
  "aggregation": "Sum, Average, Count, or None"
}

Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return VisualizationSchema.parse(JSON.parse(cleaned));
}
