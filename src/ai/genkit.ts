
/**
 * @fileOverview Centralised Google GenAI client.
 * Uses the official @google/genai SDK.
 */

import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error('GEMINI_API_KEY environment variable is not set.');
}

export const genAI = new GoogleGenAI({ apiKey });
export const MODEL = 'gemini-3-flash-preview';
