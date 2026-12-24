// src/lib/history.ts - send only as much of the chat as the model can read.
import type { ChatMessage } from "./chat-schema";

export const MAX_HISTORY_CHARS = 8000; // about 3,200 tokens, which leaves room in a 4,000-token window

export function trimHistory(messages: ChatMessage[], maxChars = MAX_HISTORY_CHARS) {
  let start = messages.length - 1; // the newest message always stays
  let total = messages[start].content.length;
  while (start > 0 && total + messages[start - 1].content.length <= maxChars) {
    start--;
    total += messages[start].content.length;
  }
  while (messages[start].role === "assistant" && start < messages.length - 1) start++; // begin with a question
  return messages.slice(start);
}
