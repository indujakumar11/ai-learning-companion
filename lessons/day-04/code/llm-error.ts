// src/lib/llm-error.ts - what can go wrong, and what the visitor may know about it.
export type LlmErrorKind = "not_running" | "model_missing" | "bad_request" | "busy" | "timeout" | "failed";

export class LlmError extends Error {
  constructor(readonly kind: LlmErrorKind, message: string) {
    super(message);
  }
}

export function errorFromStatus(status: number, detail: string) {
  if (status === 404) return new LlmError("model_missing", detail);
  if (status === 429 || status === 503) return new LlmError("busy", detail);
  if (status < 500) return new LlmError("bad_request", detail);
  return new LlmError("failed", detail);
}

export function toLlmError(error: unknown) {
  if (error instanceof LlmError) return error;
  if (error instanceof Error && error.name === "TimeoutError") return new LlmError("timeout", "No answer in time");
  if (error instanceof TypeError) return new LlmError("not_running", "Could not connect to Ollama"); // fetch failed
  return new LlmError("failed", String(error));
}

const SAFE: Record<LlmErrorKind, { status: number; message: string }> = {
  not_running: { status: 502, message: "The AI service is not available right now." },
  model_missing: { status: 500, message: "Something went wrong on our side." },
  bad_request: { status: 500, message: "Something went wrong on our side." },
  busy: { status: 503, message: "The AI service is busy. Please try again in a moment." },
  timeout: { status: 504, message: "That took too long. Please try again." },
  failed: { status: 502, message: "The AI service had a problem. Please try again." },
};

export function toSafeError(error: unknown) {
  return SAFE[toLlmError(error).kind];
}
