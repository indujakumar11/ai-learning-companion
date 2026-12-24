// src/lib/rewrite.ts - turn "and for annual plans?" into a question that can be searched.
export type Turn = { role: "user" | "assistant"; content: string };
type Ask = (system: string, user: string) => Promise<string>;

const FOLLOW_UP = /^(and|but|also|so|then|what about|how about)\b|\b(it|its|that|this|those|these|they|them|there)\b/i;
const CODES = /\b[A-Z]{2,}-\d+\b/g;

const RULES = `Rewrite the last question so that it makes sense without the conversation.
Replace words like "it" with what they refer to. Keep every code, name and number.
Don't answer the question. Reply with the rewritten question only.`;

export function needsRewrite(history: Turn[], question: string) {
  return history.length > 0 && (question.split(/\s+/).length <= 5 || FOLLOW_UP.test(question));
}

export async function rewriteQuestion(history: Turn[], question: string, ask: Ask): Promise<string> {
  if (!needsRewrite(history, question)) return question;
  const talk = history.slice(-6).map((turn) => `${turn.role}: ${turn.content.slice(0, 500)}`).join("\n");
  try {
    const rewritten = (await ask(RULES, `Conversation:\n${talk}\n\nLast question: ${question}`)).trim();
    const keptCodes = (question.match(CODES) ?? []).every((code) => rewritten.includes(code));
    const looksRight = rewritten.length > 0 && rewritten.length <= 300 && !rewritten.includes("\n");
    return keptCodes && looksRight ? rewritten : question;
  } catch {
    return question; // a failed rewrite must never break the chat
  }
}
