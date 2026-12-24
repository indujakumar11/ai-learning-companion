// src/lib/chat-schema.ts - what the browser is allowed to send.
import { z } from "zod";
import { MAX_CHARS, MAX_MESSAGES } from "./chat-rules";

export const ChatRequest = z.object({
  messages: z
    .array(
      z.strictObject({
        role: z.enum(["user", "assistant"]), // never "system": those rules belong to the server
        content: z.string().trim().min(1).max(MAX_CHARS),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES)
    .refine((messages) => messages.at(-1)?.role === "user", "The last message must be from the user"),
});

export type ChatMessage = z.infer<typeof ChatRequest>["messages"][number];
