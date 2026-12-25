// src/app/api/ticket/route.ts - one message from a customer.
import { z } from "zod";
import { chat } from "@/lib/chat";
import { approvals } from "@/lib/desk";
import { toSafeError } from "@/lib/llm-error";
import { RateLimiter } from "@/lib/rate-limit";
import { currentCustomer, problem } from "@/lib/session";
import { supportTools } from "@/lib/support-tools";
import { handleTicket } from "@/lib/workflow";

const Body = z.strictObject({ message: z.string().trim().min(1).max(500) });
const limiter = new RateLimiter(5, 0.2);

export async function POST(request: Request) {
  const customer = await currentCustomer();
  if (!customer) return problem(401, "Choose a customer first.");
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return problem(400, "Write 1 to 500 characters.");
  if (limiter.secondsToWait(customer) > 0) return problem(429, "Please wait a moment.");

  try {
    const { kind, answer, why, steps } = await handleTicket(body.data.message, supportTools(customer, approvals), chat);
    console.log(`[ticket] ${kind}, ${why}, ${steps.length} steps`); // never the message
    return Response.json({
      answer: answer ?? "I passed your message to a colleague, who will reply by email.",
      steps: steps.map(({ tool, ok }) => ({ tool, ok })), // names only, no details
    });
  } catch (error) {
    console.error("[ticket]", error instanceof Error ? error.message : error);
    const safe = toSafeError(error);
    return problem(safe.status, safe.message);
  }
}
