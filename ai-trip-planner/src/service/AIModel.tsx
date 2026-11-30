import { GoogleGenerativeAI, type GenerationConfig } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GOOGLE_GEMINI_API_KEY);

// `thinkingConfig` isn't in this SDK's types yet, but the API accepts it and the
// SDK forwards generationConfig as-is. Gemini 3 uses thinkingLevel (low/medium/high).
const generationConfig = {
  temperature: 1,
  topP: 0.95,
  topK: 64,
  // Includes thinking tokens on Gemini 3, so leave room to avoid cut-off JSON.
  maxOutputTokens: 16384,
  responseMimeType: 'application/json',
  thinkingConfig: { thinkingLevel: 'high' },
} as GenerationConfig;

// Flash-Lite with high thinking: ~11s vs ~22s for 2.5 Flash on a 3-day trip,
// slightly fewer activities. Low thinking was ~5s but returned broken JSON.
// One stateless request per trip: a shared chat kept every past trip in its history,
// so each new trip re-sent all earlier ones (slower, costlier, could mix destinations).
export const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash-lite', generationConfig });
