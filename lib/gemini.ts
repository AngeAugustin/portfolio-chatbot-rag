import { GoogleGenAI } from "@google/genai";

import type { ApiChatMessage } from "@/lib/chat/validation";

export { GEMINI_QUOTA_ERROR_CODE, isGeminiRateLimitError } from "@/lib/gemini/errors";

let client: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }

  return client;
}

export const CHAT_MODEL =
  process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash";
export const EMBEDDING_MODEL = "gemini-embedding-001" as const;
export const MAX_OUTPUT_TOKENS = 800;

function buildContents(messages: ApiChatMessage[]) {
  return messages.map((message) => ({
    role: message.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: message.content }],
  }));
}

function buildConfig(systemPrompt: string) {
  return {
    systemInstruction: systemPrompt,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    temperature: 0.4,
  };
}

export async function generateChatReply(
  systemPrompt: string,
  messages: ApiChatMessage[],
): Promise<string> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: CHAT_MODEL,
    contents: buildContents(messages),
    config: buildConfig(systemPrompt),
  });

  const reply = response.text?.trim();

  if (!reply) {
    throw new Error("Gemini returned an empty response");
  }

  return reply;
}

export async function openChatStream(
  systemPrompt: string,
  messages: ApiChatMessage[],
) {
  const ai = getGeminiClient();

  return ai.models.generateContentStream({
    model: CHAT_MODEL,
    contents: buildContents(messages),
    config: buildConfig(systemPrompt),
  });
}

export async function* streamChatReply(
  systemPrompt: string,
  messages: ApiChatMessage[],
): AsyncGenerator<string> {
  const stream = await openChatStream(systemPrompt, messages);

  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) {
      yield text;
    }
  }
}
