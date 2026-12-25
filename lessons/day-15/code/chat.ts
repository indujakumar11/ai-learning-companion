// src/lib/chat.ts - one call to the model. New: it may answer with tool calls instead of text.
import { errorFromStatus, toLlmError } from "./llm-error";

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "qwen3:8b";

export type ToolCall = { function: { name: string; arguments: unknown } };
export type Message = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[]; // only from the assistant
  tool_name?: string; // only on a tool result
};
export type ToolSpec = { type: "function"; function: { name: string; description: string; parameters: unknown } };
export type ChatReply = { message: Message; cut: boolean; tokens: number };
export type Chat = (request: { messages: Message[]; tools?: ToolSpec[]; format?: unknown }) => Promise<ChatReply>;

export const chat: Chat = async ({ messages, tools, format }) => {
  try {
    const response = await fetch(`${HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages,
        tools,
        format,
        stream: false,
        think: false,
        options: { temperature: 0, num_predict: 500, num_ctx: 8192 },
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw errorFromStatus(response.status, await response.text());
    const data = await response.json();
    return {
      message: data.message,
      cut: data.done_reason === "length", // it ran out of room
      tokens: (data.prompt_eval_count ?? 0) + (data.eval_count ?? 0),
    };
  } catch (error) {
    throw toLlmError(error);
  }
};
