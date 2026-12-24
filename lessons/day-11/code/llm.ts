// src/lib/llm.ts - ask the chat model one question.
import { errorFromStatus, toLlmError } from "./llm-error";

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "qwen3:8b";

export async function ask(system: string, user: string): Promise<string> {
  try {
    const response = await fetch(`${HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        stream: false,
        think: false,
        options: { temperature: 0, num_predict: 500 },
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw errorFromStatus(response.status, await response.text());
    const data = await response.json();
    return String(data.message.content).trim();
  } catch (error) {
    throw toLlmError(error);
  }
}
