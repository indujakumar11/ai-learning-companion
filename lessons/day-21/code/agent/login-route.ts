// src/app/api/login/route.ts - DEMO ONLY: you choose who you are, without a password.
import { z } from "zod";
import { problem, startSession } from "@/lib/session";

const Body = z.strictObject({ customer: z.enum(["asha", "ben"]) });

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return problem(400, "Choose Asha or Ben.");
  await startSession(body.data.customer);
  return Response.json({ ok: true });
}
