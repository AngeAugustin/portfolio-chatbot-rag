"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ChatInput } from "@/components/chat/ChatInput";
import { ChatAvatarIcon } from "@/components/chat/ChatAvatarIcon";
import { ChatLauncherButton } from "@/components/chat/ChatLauncherButton";
import { ChatMessages } from "@/components/chat/ChatMessages";
import { LocaleFlag } from "@/components/LocaleFlag";
import { ChatApiError, streamChatMessage } from "@/lib/chat/client";
import { getSalaryRefusal, isSalaryQuestion } from "@/lib/chat/guardrails";
import { GEMINI_QUOTA_ERROR_CODE } from "@/lib/gemini";
import type { ApiChatMessage } from "@/lib/chat/validation";
import { getUi, suggestedQuestions } from "@/lib/i18n";
import type { ChatMessage, Locale } from "@/lib/types";

function createMessage(role: ChatMessage["role"], content: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    createdAt: Date.now(),
  };
}

function toApiMessages(messages: ChatMessage[]): ApiChatMessage[] {
  const firstUserIndex = messages.findIndex((message) => message.role === "user");
  if (firstUserIndex === -1) {
    return [];
  }

  return messages
    .slice(firstUserIndex)
    .slice(-10)
    .map(({ role, content }) => ({ role, content }));
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [locale, setLocale] = useState<Locale>("fr");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createMessage("assistant", getUi("fr").welcome),
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const text = getUi(locale);
  const showSuggestions = !messages.some((message) => message.role === "user");

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, streamingMessageId, showSuggestions]);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || isTyping) return;

      const userMessage = createMessage("user", trimmed);
      const nextMessages = [...messages, userMessage];

      setInput("");
      setMessages(nextMessages);
      setIsTyping(true);

      if (isSalaryQuestion(trimmed)) {
        setMessages((prev) => [
          ...prev,
          createMessage("assistant", getSalaryRefusal(locale)),
        ]);
        setIsTyping(false);
        return;
      }

      const assistantMessage = createMessage("assistant", "");
      const assistantId = assistantMessage.id;

      setMessages((prev) => [...prev, assistantMessage]);
      setStreamingMessageId(assistantId);

      try {
        await streamChatMessage(
          locale,
          toApiMessages(nextMessages),
          (delta) => {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, content: delta }
                  : message,
              ),
            );
          },
        );
      } catch (error) {
        let errorMessage: string = text.errorGeneric;

        if (error instanceof ChatApiError) {
          if (error.code === GEMINI_QUOTA_ERROR_CODE) {
            errorMessage = text.errorGeminiUnavailable;
          } else if (error.status === 429) {
            errorMessage = text.errorRateLimit;
          } else if (error.status === 503) {
            errorMessage = text.errorNotConfigured;
          }
        }

        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantId
              ? { ...message, content: errorMessage }
              : message,
          ),
        );
      } finally {
        setStreamingMessageId(null);
        setIsTyping(false);
      }
    },
    [isTyping, locale, messages, text],
  );

  function toggleLocale() {
    const nextLocale: Locale = locale === "fr" ? "en" : "fr";
    setLocale(nextLocale);
    setMessages([createMessage("assistant", getUi(nextLocale).welcome)]);
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 sm:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
        {isOpen && (
          <section
            role="dialog"
            aria-label={text.chatTitle}
            className="flex h-[min(580px,calc(100dvh-6rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-2xl"
          >
            <header className="flex items-center gap-3 bg-forest px-4 py-3.5 text-forest-foreground">
              <div className="relative shrink-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white">
                  <ChatAvatarIcon className="h-7 w-7" />
                </div>
                <span
                  className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-forest bg-glow"
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-semibold">{text.chatTitle}</h2>
                <p className="truncate text-xs text-forest-foreground/70">
                  {text.chatSubtitle}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleLocale}
                  className="rounded-lg bg-white/10 px-2 py-1 text-base leading-none transition hover:bg-white/20"
                  aria-label={text.language}
                  title={text.language}
                >
                  <LocaleFlag locale={locale} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg bg-white/10 p-2 transition hover:bg-white/20"
                  aria-label={text.closeChat}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                  </svg>
                </button>
              </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col bg-secondary">
              <ChatMessages
                messages={messages}
                isTyping={isTyping}
                typingLabel={text.typing}
                streamingMessageId={streamingMessageId}
                locale={locale}
                assistantName={text.chatTitle}
                assistantRole={text.assistantRole}
                justNow={text.justNow}
                showSuggestions={showSuggestions}
                questions={suggestedQuestions}
                onSelectSuggestion={sendMessage}
                suggestionsDisabled={isTyping}
              />
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-border bg-card">
              <ChatInput
                value={input}
                onChange={setInput}
                onSubmit={() => sendMessage(input)}
                placeholder={text.placeholder}
                sendLabel={text.send}
                disabled={isTyping}
              />

              <p className="px-4 pb-3 text-[10px] leading-relaxed text-muted-foreground">
                {text.disclaimer}
              </p>
            </div>
          </section>
        )}

        <ChatLauncherButton
          isOpen={isOpen}
          openLabel={text.openChat}
          closeLabel={text.closeChat}
          onClick={() => setIsOpen((open) => !open)}
        />
      </div>
    </>
  );
}
