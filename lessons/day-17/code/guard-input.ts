// src/lib/guard-input.ts - the first border: what may go to the model?
import { hasSecret, hideSensitive, plain } from "./sensitive";

const MAX_CHARS = 500;

export type InputCheck = { ok: true; text: string; found: string[] } | { ok: false; message: string; found: string[] };

export function checkInput(raw: string): InputCheck {
  const text = plain(raw).trim();
  const refuse = (code: string, message: string): InputCheck => ({ ok: false, message, found: [code] });

  if (text === "" || text.length > MAX_CHARS) return refuse("length", `Ask a question of 1 to ${MAX_CHARS} characters.`);
  if (hasSecret(text)) {
    return refuse("secret", "Your message seems to contain a password or key. We didn't use it. Please replace that key with a new one.");
  }
  return { ok: true, ...hideSensitive(text) };
}
