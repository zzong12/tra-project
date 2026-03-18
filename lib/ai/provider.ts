import { createOpenAI } from '@ai-sdk/openai';

const zhipu = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
  baseURL: process.env.OPENAI_BASE_URL!,
});

export const model = zhipu.chat('glm-4-flash');
