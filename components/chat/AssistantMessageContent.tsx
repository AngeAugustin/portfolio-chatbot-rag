"use client";

import type { ReactNode } from "react";

interface AssistantMessageContentProps {
  content: string;
  isStreaming?: boolean;
}

function renderBoldMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    const open = remaining.indexOf("**");
    if (open === -1) {
      nodes.push(remaining);
      break;
    }

    if (open > 0) {
      nodes.push(remaining.slice(0, open));
      remaining = remaining.slice(open);
    }

    const close = remaining.indexOf("**", 2);
    if (close === -1) {
      nodes.push(remaining.replace(/^\*\*/, ""));
      break;
    }

    nodes.push(
      <strong key={key++} className="font-semibold">
        {remaining.slice(2, close)}
      </strong>,
    );
    remaining = remaining.slice(close + 2);
  }

  return nodes;
}

export function AssistantMessageContent({
  content,
  isStreaming = false,
}: AssistantMessageContentProps) {
  return (
    <span className="whitespace-pre-wrap">
      {renderBoldMarkdown(content)}
      {isStreaming && (
        <span
          className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-glow align-middle"
          aria-hidden="true"
        />
      )}
    </span>
  );
}
