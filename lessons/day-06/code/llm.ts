// src/lib/llm.ts - the one file that talks to Ollama. New today: chatStream.
import "server-only";
import type { ChatMessage } from "./chat-schema";
import type { ChatEvent } from "./events";
import { errorFromStatus, LlmError, toLlmError } from "./llm-error";
import { readLines } from "./read-lines";

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "qwen3:8b";
export const MAX_OUTPUT_TOKENS = 500;

const SYSTEM = `You help React developers learn about AI.
Answer in short, clear sentences. If you are not sure, say so.`;

function post(messages: ChatMessage[], stream: boolean, signal: AbortSignal) {
  return fetch(`${HOST}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: SYSTEM }, ...messages],
      stream,
      think: false,
      options: { num_predict: MAX_OUTPUT_TOKENS },
    }),
    signal,
  });
}

export async function chat(messages: ChatMessage[], signal: AbortSignal) {
  try {
    const response = await post(messages, false, AbortSignal.any([signal, AbortSignal.timeout(120_000)]));
    if (!response.ok) throw errorFromStatus(response.status, await response.text());
    const data = await response.json();
    return { text: String(data.message.content), cutOff: data.done_reason === "length" };
  } catch (error) {
    throw toLlmError(error);
  }
}

export async function* chatStream(messages: ChatMessage[], signal: AbortSignal): AsyncGenerator<ChatEvent> {
  // Give up if the first word takes too long. After that, a long answer may take its time.
  const tooSlow = new AbortController();
  const timer = setTimeout(() => tooSlow.abort(new DOMException("No first word", "TimeoutError")), 120_000);
  try {
    const response = await post(messages, true, AbortSignal.any([signal, tooSlow.signal]));
    if (!response.ok) throw errorFromStatus(response.status, await response.text());
    if (!response.body) throw new LlmError("failed", "The reply had no body");

    for await (const line of readLines(response.body)) {
      clearTimeout(timer);
      const data = JSON.parse(line);
      if (data.error) throw new LlmError("failed", data.error); // the status was already 200
      if (data.message?.content) yield { type: "text", text: data.message.content };
      if (data.done) {
        yield {
          type: "done",
          tokensIn: data.prompt_eval_count ?? 0,
          tokensOut: data.eval_count ?? 0,
          cutOff: data.done_reason === "length",
        };
        return;
      }
    }
    throw new LlmError("failed", "The stream ended too early");
  } catch (error) {
    throw toLlmError(error);
  } finally {
    clearTimeout(timer);
  }
}
