// src/lib/money.ts - "€1,234.50" becomes 123450 cents. Whole numbers only, because 0.1 + 0.2 isn't 0.3.
const SYMBOLS: Record<string, string> = { "€": "EUR", EUR: "EUR", "£": "GBP", GBP: "GBP", $: "USD", USD: "USD", "₹": "INR", INR: "INR" };

/** Returns null when the text isn't clear. A missing number is better than a wrong one. */
export function parseMoney(text: string): { cents: number; currency: string | null } | null {
  const symbol = text.match(/€|£|\$|₹|\b(?:EUR|GBP|USD|INR)\b/)?.[0];
  const number = text.replace(/€|£|\$|₹|\b(?:EUR|GBP|USD|INR)\b/g, "").trim();

  // 1,234.50 and 1234.50, or 1.234,50 and 1234,50. The decimals must have two digits.
  const english = number.match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?$/);
  const european = number.match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?$/);
  const match = english ?? european;
  if (!match) return null;

  const cents = Number(match[1].replace(/[.,]/g, "")) * 100 + Number(match[2] ?? 0);
  return { cents, currency: symbol ? SYMBOLS[symbol] : null };
}
