// llm.ts - the one file that talks to Ollama. New today: format.
export type Message = { role: "system" | "user" | "assistant"; content: string };
export type Reply = { text: string; doneReason: string; tokensIn: number; tokensOut: number };
type Options = { temperature?: number; maxTokens?: number; format?: object };

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "qwen3:8b";

export async function chat(messages: Message[], options: Options = {}): Promise<Reply> {
  let response: Response;
  try {
    response = await fetch(`${HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages,
        stream: false,
        think: false,
        format: options.format, // a JSON Schema, or nothing
        options: {
          num_predict: options.maxTokens ?? 300,
          temperature: options.temperature, // left out of the request when undefined
        },
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("No answer within 2 minutes. The first call is slow. Try again.");
    }
    throw new Error("Could not reach Ollama. Is the app running?");
  }

  if (response.status === 404) {
    throw new Error(`Model not found. Run: ollama pull ${MODEL}`);
  }
  if (!response.ok) {
    throw new Error(`Ollama error ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  return {
    text: data.message.content,
    doneReason: data.done_reason,
    tokensIn: data.prompt_eval_count,
    tokensOut: data.eval_count,
  };
}
