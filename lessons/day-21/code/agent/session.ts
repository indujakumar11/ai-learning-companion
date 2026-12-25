// src/lib/session.ts - a small signed cookie. The browser can read it, but can't change it unnoticed.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/** Secrets come from .env.local. A missing or short one stops the app instead of weakening it. */
function secret(name: string) {
  const value = process.env[name] ?? "";
  if (value.length < 32) throw new Error(`${name} must have at least 32 characters`);
  return value;
}

const sign = (text: string) => createHmac("sha256", secret("SESSION_SECRET")).update(text).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function startSession(customerId: string) {
  (await cookies()).set("customer", `${customerId}.${sign(customerId)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function currentCustomer(): Promise<string | null> {
  const [customerId, signature = ""] = ((await cookies()).get("customer")?.value ?? "").split(".");
  return customerId && same(signature, sign(customerId)) ? customerId : null;
}

/** Hash both sides, so that they always have the same length. */
export const isStaff = (request: Request) => same(sign(request.headers.get("x-staff-token") ?? ""), sign(secret("STAFF_TOKEN")));

export const problem = (status: number, message: string) => Response.json({ error: message }, { status });
