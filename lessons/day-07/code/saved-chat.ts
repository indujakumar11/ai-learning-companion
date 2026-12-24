// src/lib/saved-chat.ts - keep the chat in this browser.
import type { ChatMessage } from "./chat-schema";

const KEY = "ai-chat:v1";

export function loadChat(): ChatMessage[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string");
  } catch {
    return []; // storage is blocked or damaged: start with an empty chat
  }
}

export function saveChat(messages: ChatMessage[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(messages));
  } catch {
    // storage is full or blocked: the chat still works, it just isn't saved
  }
}
