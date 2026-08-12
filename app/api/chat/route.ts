import { NextResponse } from "next/server";

import { getSalaryRefusal, isSalaryQuestion, sanitizeAssistantReply } from "@/lib/chat/guardrails";
import { getFaqReply } from "@/lib/chat/faq";
import { buildSystemPrompt } from "@/lib/chat/systemPrompt";
import { chatRequestSchema } from "@/lib/chat/validation";
import { loadKnowledgeBase } from "@/lib/content/loadKnowledge";
import { generateChatReply, isGeminiConfigured, isGeminiRateLimitError, openChatStream, GEMINI_QUOTA_ERROR_CODE } from "@/lib/gemini";
import { buildRagSystemPrompt } from "@/lib/rag/prompt";
import { retrieveRelevantChunks } from "@/lib/rag/retrieve";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isSupabaseConfigured } from "@/lib/supabase";

/** Streaming Gemini + RAG — allow enough time on Vercel (Hobby caps at 10s). */
export const maxDuration = 60;

function getLastUserMessage(
  messages: { role: string; content: string }[],
): string | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role === "user") {
      return message.content;
    }
  }
  return null;
}

async function buildPromptForRequest(
  locale: "fr" | "en",
  lastUserMessage: string,
): Promise<{ systemPrompt: string; mode: "rag" | "baseline" }> {
  if (isSupabaseConfigured()) {
    const chunks = await retrieveRelevantChunks(lastUserMessage, locale);
    return {
      systemPrompt: buildRagSystemPrompt(locale, chunks),
      mode: "rag",
    };
  }

  const knowledgeBase = await loadKnowledgeBase(locale);
  return {
    systemPrompt: buildSystemPrompt(locale, knowledgeBase),
    mode: "baseline",
  };
}

function geminiQuotaResponse(
  extraHeaders: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(
    { error: "Gemini quota exceeded.", code: GEMINI_QUOTA_ERROR_CODE },
    {
      status: 429,
      headers: {
        ...extraHeaders,
        "X-Error-Code": GEMINI_QUOTA_ERROR_CODE,
      },
    },
  );
}

function faqResponse(
  reply: string,
  wantsStream: boolean,
  extraHeaders: Record<string, string>,
): Response {
  const headers = {
    ...extraHeaders,
    "X-Chat-Mode": "faq",
  };

  if (wantsStream) {
    return new Response(reply, {
      headers: {
        ...headers,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  }

  return NextResponse.json({ reply }, { headers });
}

async function tryFaqResponse(
  locale: "fr" | "en",
  message: string,
  wantsStream: boolean,
  extraHeaders: Record<string, string>,
): Promise<Response | null> {
  const faqReply = await getFaqReply(locale, message);
  if (!faqReply) return null;

  return faqResponse(faqReply, wantsStream, extraHeaders);
}

export async function POST(request: Request) {
  let faqContext: {
    locale: "fr" | "en";
    lastUserMessage: string;
    wantsStream: boolean;
    responseHeaders: Record<string, string>;
  } | null = null;

  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(clientIp);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rateLimit.resetAt),
          },
        },
      );
    }

    const body = await request.json();
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { locale, messages } = parsed.data;
    const lastUserMessage = getLastUserMessage(messages);

    if (!lastUserMessage) {
      return NextResponse.json(
        { error: "A user message is required." },
        { status: 400 },
      );
    }

    const acceptHeader = request.headers.get("accept") ?? "";
    const wantsStream =
      acceptHeader.includes("text/plain") ||
      acceptHeader.includes("text/event-stream");

    const responseHeaders: Record<string, string> = {
      "X-RateLimit-Remaining": String(rateLimit.remaining),
    };

    faqContext = {
      locale,
      lastUserMessage,
      wantsStream,
      responseHeaders,
    };

    if (isSalaryQuestion(lastUserMessage)) {
      return NextResponse.json(
        { reply: getSalaryRefusal(locale) },
        {
          headers: {
            ...responseHeaders,
            "X-Chat-Mode": isSupabaseConfigured() ? "rag" : "baseline",
          },
        },
      );
    }

    const faqEarly = await tryFaqResponse(
      locale,
      lastUserMessage,
      wantsStream,
      responseHeaders,
    );
    if (faqEarly) {
      return faqEarly;
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { error: "AI service is not configured." },
        { status: 503 },
      );
    }

    const { systemPrompt, mode } = await buildPromptForRequest(
      locale,
      lastUserMessage,
    );

    responseHeaders["X-Chat-Mode"] = mode;

    if (!wantsStream) {
      const rawReply = await generateChatReply(systemPrompt, messages);
      const reply = sanitizeAssistantReply(rawReply, locale);

      return NextResponse.json({ reply }, { headers: responseHeaders });
    }

    const encoder = new TextEncoder();

    let geminiStream;
    try {
      geminiStream = await openChatStream(systemPrompt, messages);
    } catch (error) {
      if (isGeminiRateLimitError(error)) {
        const faqFallback = await tryFaqResponse(
          locale,
          lastUserMessage,
          wantsStream,
          responseHeaders,
        );
        if (faqFallback) {
          return faqFallback;
        }

        return geminiQuotaResponse(responseHeaders);
      }
      throw error;
    }

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of geminiStream) {
            const text = chunk.text;
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...responseHeaders,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("[/api/chat]", error);

    if (isGeminiRateLimitError(error)) {
      if (faqContext) {
        const faqFallback = await tryFaqResponse(
          faqContext.locale,
          faqContext.lastUserMessage,
          faqContext.wantsStream,
          faqContext.responseHeaders,
        );
        if (faqFallback) {
          return faqFallback;
        }
      }

      return geminiQuotaResponse(faqContext?.responseHeaders ?? {});
    }

    return NextResponse.json(
      { error: "Failed to generate a response." },
      { status: 500 },
    );
  }
}
