// src/lib/password.ts - keep a slow, salted hash. Never keep the password.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 17; // how much work and memory one guess costs. OWASP's current minimum with r = 8, p = 1
const OPTIONS = { N, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

function slowHash(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, 64, OPTIONS, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await slowHash(password, salt)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(":");
  return timingSafeEqual(await slowHash(password, salt), Buffer.from(expected, "hex"));
}
