// src/lib/llm.ts - the one file that talks to Ollama. Server only.
import "server-only";
import type { ChatMessage } from "./chat-schema";
import { errorFromStatus, toLlmError } from "./llm-error";

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "qwen3:8b";

const SYSTEM = `You help React developers learn about AI.
Answer in short, clear sentences. If you are not sure, say so.`;

export async function chat(messages: ChatMessage[], signal: AbortSignal) {
  try {
    const response = await fetch(`${HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM }, ...messages],
        stream: false,
        think: false,
        options: { num_predict: 500 },
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)]),
    });
    if (!response.ok) throw errorFromStatus(response.status, await response.text());

    const data = await response.json();
    return { text: String(data.message.content), cutOff: data.done_reason === "length" };
  } catch (error) {
    throw toLlmError(error);
  }
}
