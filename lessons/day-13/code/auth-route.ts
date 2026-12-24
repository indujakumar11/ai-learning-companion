// src/app/api/auth/route.ts - POST registers or logs in, DELETE logs out.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { appDb } from "@/lib/app-db";
import { endSession, fromOurSite, problem, startSession } from "@/lib/auth";
import { checkPassword, hashPassword } from "@/lib/password";
import { RateLimiter } from "@/lib/rate-limit";

const Body = z.strictObject({
  action: z.enum(["register", "login"]),
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(10).max(128),
});
const limiter = new RateLimiter(5, 1 / 12); // 5 quick tries, then one every 12 seconds
const nobody = hashPassword("no account has this password");

export async function POST(request: Request) {
  if (!fromOurSite(request)) return problem(403, "Request not allowed.");
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return problem(400, "Enter an email address and a password of at least 10 characters.");
  const { action, email, password } = body.data;
  if (limiter.secondsToWait(email) > 0) return problem(429, "Too many tries. Please wait a minute.");

  const db = await appDb();
  if (action === "register") {
    const { rows } = await db.query<{ id: string }>(
      "INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id",
      [randomUUID(), email, await hashPassword(password)],
    );
    if (rows.length === 0) return problem(409, "That email address is already registered.");
    await startSession(rows[0].id);
    return Response.json({ ok: true }, { status: 201 });
  }

  const { rows } = await db.query<{ id: string; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [email],
  );
  // Check a password even when the account doesn't exist, so both cases take the same time.
  const right = await checkPassword(password, rows[0]?.password_hash ?? (await nobody));
  if (!right || rows.length === 0) return problem(401, "Wrong email or password.");
  await startSession(rows[0].id);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!fromOurSite(request)) return problem(403, "Request not allowed.");
  await endSession();
  return Response.json({ ok: true });
}
