// trim.ts - keep the newest messages that fit.
export type Message = { role: "user" | "assistant"; content: string };

// A cautious guess: about 2.5 characters per token.
export const estimateTokens = (text: string) => Math.ceil(text.length / 2.5);

export function fitToWindow(messages: Message[], maxTokens: number): Message[] {
  const kept: Message[] = [];
  let used = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const cost = estimateTokens(messages[i].content);
    if (used + cost > maxTokens) break;
    kept.unshift(messages[i]);
    used += cost;
  }
  return kept;
}
