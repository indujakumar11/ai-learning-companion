// src/app/api/ask/route.ts - ask your own documents.
import { z } from "zod";
import { answerQuestion } from "@/lib/answer";
import { appDb } from "@/lib/app-db";
import { currentUser, fromOurSite, problem } from "@/lib/auth";
import { checkInput } from "@/lib/guard-input";
import { hybridSearch, isRelevant } from "@/lib/hybrid";
import { ask } from "@/lib/llm";
import { toSafeError } from "@/lib/llm-error";
import { whereFrom } from "@/lib/prompt";
import { RateLimiter } from "@/lib/rate-limit";

const Body = z.strictObject({
  question: z.string().max(5000), // checkInput has the real limit
  source: z.string().max(100).optional(), // search in one document only
});
const limiter = new RateLimiter(5, 0.2);

export async function POST(request: Request) {
  if (!fromOurSite(request)) return problem(403, "Request not allowed.");
  const user = await currentUser();
  if (!user) return problem(401, "Please log in.");
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return problem(400, "Ask a question of 1 to 500 characters.");
  const input = checkInput(body.data.question);
  if (!input.ok) {
    console.log("[ask] refused:", ...input.found);
    return problem(400, input.message);
  }
  if (limiter.secondsToWait(user.id) > 0) return problem(429, "You are asking too fast. Please wait a moment.");

  try {
    const db = await appDb();
    const answer = await answerQuestion(input.text, {
      search: (question) => hybridSearch(db, { ownerId: user.id, source: body.data.source }, question),
      isRelevant,
      ask,
    });
    console.log(`[ask] sources ${answer.sources.length}, model ${answer.askedModel}`, ...input.found, ...answer.warnings);
    return Response.json({
      text: answer.text,
      sources: answer.sources.map((s) => ({ number: s.number, where: whereFrom(s), text: s.text, cited: s.cited })),
    });
  } catch (error) {
    console.error("[ask]", error instanceof Error ? error.message : error);
    const safe = toSafeError(error);
    return problem(safe.status, safe.message);
  }
}
