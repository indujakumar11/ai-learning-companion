// src/lib/sensitive.ts - find things that don't belong in a prompt, an answer or a log.

/** Wide digits become normal ones, and invisible characters disappear. */
export const plain = (text: string) => text.normalize("NFKC").replace(/[\u00AD\u200B\u2060\uFEFF]/g, "");

/** Real card numbers follow a rule that most other long numbers break (the Luhn check). */
function isCardNumber(match: string) {
  const digits = [...match.replace(/\D/g, "")].reverse().map(Number);
  const sum = digits.reduce((total, digit, i) => total + (i % 2 === 0 ? digit : digit > 4 ? digit * 2 - 9 : digit * 2), 0);
  return sum % 10 === 0;
}

const CARD = /\b\d(?:[ -]?\d){12,18}\b/g;
const CODE = /\b(one[- ]time code|otp|verification code)(\D{0,12})\d{4,8}\b/gi;
const SECRET = /\b(?:sk|ghp|github_pat|xoxb)[-_][A-Za-z0-9_-]{16,}|\bAKIA[A-Z0-9]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

export const hasSecret = (text: string) => SECRET.test(text);

/** `found` holds only names, such as "card". Never put the value itself into a log. */
export function hideSensitive(text: string) {
  const found = new Set<string>();
  const hidden = text
    .replace(CARD, (match) => (isCardNumber(match) ? (found.add("card"), "[card number removed]") : match))
    .replace(CODE, (_, word, between) => (found.add("code"), `${word}${between}[code removed]`));
  return { text: hidden, found: [...found] };
}
