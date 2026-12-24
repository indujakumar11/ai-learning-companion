// src/app/api/chat-sdk/route.ts - the same job, using the AI SDK.
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { MAX_CHARS, MAX_MESSAGES } from "@/lib/chat-rules";

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "qwen3:8b";
const ollama = createOpenAICompatible({ name: "ollama", baseURL: `${HOST}/v1` });

// The SDK checks the shape. Which roles and parts we accept is our own decision.
function allowed(messages: UIMessage[]) {
  return (
    messages.length <= MAX_MESSAGES &&
    messages.at(-1)?.role === "user" &&
    messages.every(
      (message) =>
        message.role === "assistant" ||
        (message.role === "user" &&
          message.parts.every((part) => part.type === "text" && part.text.length <= MAX_CHARS)),
    )
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const checked = await safeValidateUIMessages({ messages: body?.messages });
  if (!checked.success || !allowed(checked.data)) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = streamText({
    model: ollama(MODEL),
    instructions: "You help React developers learn about AI. Answer in short, clear sentences.",
    messages: await convertToModelMessages(checked.data),
    maxOutputTokens: 500,
    abortSignal: request.signal,
    providerOptions: { ollama: { reasoningEffort: "none" } }, // the same idea as think: false
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (error) => {
        console.error("[chat-sdk]", error);
        return "The AI service had a problem. Please try again.";
      },
    }),
  });
}
