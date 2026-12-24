// src/lib/auth.ts - who is making this request?
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { appDb } from "./app-db";

const COOKIE = "session";
const DAYS = 7;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type User = { id: string; email: string };

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { rows } = await (await appDb()).query<User>(
    `SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE token_hash = $1 AND expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex"); // far too long to guess
  await (await appDb()).query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))",
    [hashToken(token), userId, DAYS],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // code in the page can't read it
    sameSite: "lax", // other sites can't send it with a POST
    secure: process.env.NODE_ENV === "production", // only over HTTPS (browsers make an exception for localhost)
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await appDb()).query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  jar.delete(COOKIE);
}

/** Refuse requests that another website sent from the visitor's browser. */
export function fromOurSite(request: Request) {
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}

export const problem = (status: number, message: string) => Response.json({ error: message }, { status });
