// src/lib/app-db.ts - one open database for the whole app.
import "server-only";
import { openDb } from "./db";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            text PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,   -- a hash, so a stolen database can't be used to log in
  user_id    text NOT NULL REFERENCES users (id),
  expires_at timestamptz NOT NULL
);`;

async function open() {
  const db = await openDb("data/app-db");
  await db.exec(SCHEMA);
  return db;
}

// In development, Next.js loads this file again after every change. globalThis survives that.
const shared = globalThis as typeof globalThis & { appDb?: ReturnType<typeof open> };
export const appDb = () => (shared.appDb ??= open());
