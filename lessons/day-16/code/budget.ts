// src/lib/budget.ts - a hard stop for one run: calls, tokens and time.
import type { Chat } from "./chat";

export type Limits = { maxCalls: number; maxTokens: number; maxMs: number };
export const LIMITS: Limits = { maxCalls: 6, maxTokens: 20_000, maxMs: 60_000 };

export class BudgetError extends Error {}

/** The same chat function, with a counter in front of it. Make a new one for every run. */
export function withBudget(chat: Chat, limits = LIMITS, now: () => number = Date.now): Chat {
  const start = now();
  let calls = 0;
  let tokens = 0;
  return async (request) => {
    if (calls >= limits.maxCalls) throw new BudgetError(`more than ${limits.maxCalls} model calls`);
    if (tokens >= limits.maxTokens) throw new BudgetError(`used ${tokens} tokens`);
    if (now() - start >= limits.maxMs) throw new BudgetError(`took longer than ${limits.maxMs} ms`);
    calls++;
    const reply = await chat(request);
    tokens += reply.tokens;
    return reply;
  };
}
