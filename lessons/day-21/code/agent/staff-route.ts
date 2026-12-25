// src/app/api/staff/route.ts - the list of requests, and the button that really refunds. The model can't reach this.
import { z } from "zod";
import { approvals } from "@/lib/desk";
import { isStaff, problem } from "@/lib/session";

const Body = z.strictObject({ id: z.number().int().positive() });

export async function GET(request: Request) {
  if (!isStaff(request)) return problem(401, "Wrong staff token.");
  return Response.json({ waiting: approvals.waiting() });
}

export async function POST(request: Request) {
  if (!isStaff(request)) return problem(401, "Wrong staff token.");
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return problem(400, "Which request?");
  return Response.json({ message: await approvals.approve(body.data.id, "staff") });
}
