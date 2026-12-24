import { estimateTokens, fitToWindow, type Message } from "./trim";

export function fitToWindowKeepingStart(messages: Message[], maxTokens: number): Message[] {
  if (messages.length === 0) return [];

  const [first, ...rest] = messages;
  const left = maxTokens - estimateTokens(first.content);
  if (left < 0) {
    throw new Error("The first message alone is larger than the token budget.");
  }
  return [first, ...fitToWindow(rest, left)];
}
