export const GEMINI_QUOTA_ERROR_CODE = "gemini_quota_exceeded" as const;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return JSON.stringify(error);
}

export function isGeminiRateLimitError(error: unknown): boolean {
  const message = getErrorMessage(error);

  return (
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("quota") ||
    message.includes("Quota exceeded")
  );
}
