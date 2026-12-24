// src/lib/limits.ts - created once, so they remember earlier requests.
import "server-only";
import { RateLimiter } from "./rate-limit";
import { DailyBudget } from "./token-budget";

export const limiter = new RateLimiter(5, 0.2); // 5 at once, then one every 5 seconds
export const budget = new DailyBudget(Number(process.env.DAILY_TOKENS ?? 100_000));
