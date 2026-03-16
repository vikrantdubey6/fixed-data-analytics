'use server';

import { genAI, MODEL } from '@/ai/genkit';
import { z } from 'zod';

const RefineDataInputSchema = z.object({
  headers: z.array(z.string()),
  command: z.string(),
});
export type RefineDataInput = z.infer<typeof RefineDataInputSchema>;

const RefineDataOutputSchema = z.object({
  operation: z.enum(['filter', 'remove_column', 'rename_column', 'fill_na', 'none']),
  parameters: z.object({
    column: z.string().optional(),
    oldName: z.string().optional(),
    newName: z.string().optional(),
    fillValue: z.any().optional(),
    conditions: z.array(z.object({
        column: z.string(),
        operator: z.string(),
        value: z.any(),
    })).optional(),
  }),
});
export type RefineDataOutput = z.infer<typeof RefineDataOutputSchema>;

export async function refineData(input: RefineDataInput): Promise<RefineDataOutput> {
  const prompt = `You are a data engineering assistant. A user wants to refine their dataset based on this command: "${input.command}".

Available Columns: ${input.headers.join(', ')}

Translate this command into a structured operation.
Operations:
- filter: Remove rows based on conditions.
- remove_column: Remove a specific column.
- rename_column: Change a column name.
- fill_na: Fill null/empty values in a specific column.
- none: If the command is unclear or not supported.

Return a JSON object with:
{
  "operation": "one of the above",
  "parameters": {
    "column": "column name (for remove_column, fill_na)",
    "oldName": "current column name (for rename_column)",
    "newName": "new column name (for rename_column)",
    "fillValue": "value to fill (for fill_na)",
    "conditions": [
        { "column": "col", "operator": "==, !=, >, <, >=, <=, contains, not contains", "value": "val" }
    ] (for filter)
  }
}

Return ONLY valid JSON.`;

  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const text = response.text ?? '';
  const cleaned = text.replace(/```json|```/g, '').trim();
  return RefineDataOutputSchema.parse(JSON.parse(cleaned));
}
