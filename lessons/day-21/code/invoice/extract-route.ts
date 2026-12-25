// src/app/api/extract/route.ts
import { z } from "zod";
import { chat } from "@/lib/chat";
import { extractInvoice } from "@/lib/extract";
import { toSafeError } from "@/lib/llm-error";
import { RateLimiter } from "@/lib/rate-limit";

const Body = z.strictObject({ text: z.string().max(100_000) });
const limiter = new RateLimiter(5, 0.2); // one limit for everybody: this app has no accounts
const problem = (status: number, message: string) => Response.json({ error: message }, { status });

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return problem(400, "Paste the text of an invoice.");
  if (limiter.secondsToWait("everybody") > 0) return problem(429, "Please wait a moment.");
  try {
    const result = await extractInvoice(body.data.text, chat);
    console.log(`[extract] ${result.status}`, ...(result.status === "check" ? result.issues.map((issue) => issue.field) : [])); // never values
    return result.status === "failed" ? problem(422, result.reason) : Response.json(result);
  } catch (error) {
    console.error("[extract]", error instanceof Error ? error.message : error);
    const safe = toSafeError(error);
    return problem(safe.status, safe.message);
  }
}
