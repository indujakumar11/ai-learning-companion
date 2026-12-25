// src/lib/invoice.ts - what we ask the model for, and how we check what it says.
import { z } from "zod";
import { parseDate } from "./dates";
import { parseMoney } from "./money";

/** The model copies. It never calculates or converts. null is an honest answer. */
const Copied = z.object({
  value: z.string().nullable().describe("Exactly as written, or null if the document doesn't say"),
  quote: z.string().nullable().describe("The line of the document that contains the value, or null"),
});
export const Reply = z.object({
  vendor: Copied.describe("Who sent the invoice"),
  number: Copied.describe("The invoice number"),
  date: Copied.describe("The invoice date, not the date of payment"),
  subtotal: Copied,
  tax: Copied,
  total: Copied.describe("The final amount to pay"),
  lines: z.array(z.object({ description: z.string(), amount: z.string(), quote: z.string() })),
});
export type Reply = z.infer<typeof Reply>;

export type Invoice = {
  vendor: string | null;
  number: string | null;
  date: string | null; // 2026-05-04
  currency: string | null;
  subtotal: number | null; // all amounts in cents
  tax: number | null;
  total: number | null;
};
export type Issue = { field: string; message: string };

const squash = (text: string) => text.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();

export function checkInvoice(document: string, reply: Reply): { invoice: Invoice; issues: Issue[] } {
  const issues: Issue[] = [];
  const add = (field: string, message: string) => void issues.push({ field, message });

  /** Is the quote really in the document, and the value really in the quote? */
  function proven(field: string, value: string | null, quote: string | null, required = true) {
    if (!value) return required ? (add(field, "not found in the document"), null) : null;
    if (!quote || !squash(document).includes(squash(quote))) add(field, "the quote is not in the document");
    else if (!squash(quote).includes(squash(value))) add(field, "the value is not in its quote");
    return value;
  }

  const currencies = new Set<string>();
  function money(field: string, value: string | null, quote: string | null, required = true) {
    const text = proven(field, value, quote, required);
    const parsed = text === null ? null : parseMoney(text);
    if (text !== null && !parsed) add(field, `can't read the amount "${text}"`);
    if (parsed?.currency) currencies.add(parsed.currency);
    return parsed?.cents ?? null;
  }

  const dateText = proven("date", reply.date.value, reply.date.quote);
  const date = dateText === null ? null : parseDate(dateText);
  if (dateText !== null && !date) add("date", `can't read the date "${dateText}"`);
  if (date?.unclear) add("date", "day and month could be the other way round");

  const lines = reply.lines.map((line, i) => money(`line ${i + 1}`, line.amount, line.quote));
  const invoice: Invoice = {
    vendor: proven("vendor", reply.vendor.value, reply.vendor.quote),
    number: proven("number", reply.number.value, reply.number.quote),
    date: date?.iso ?? null,
    subtotal: money("subtotal", reply.subtotal.value, reply.subtotal.quote, false),
    tax: money("tax", reply.tax.value, reply.tax.quote, false),
    total: money("total", reply.total.value, reply.total.quote),
    currency: null,
  };
  if (currencies.size === 1) invoice.currency = [...currencies][0];
  else add("currency", currencies.size === 0 ? "not found" : "more than one currency");

  // An invoice must add up. If ours doesn't, the document or the model is wrong.
  const { total } = invoice;
  const sum = lines.reduce<number>((all, cents) => all + (cents ?? 0), 0);
  const subtotal = invoice.subtotal ?? sum;
  if (lines.length === 0) add("lines", "no lines found");
  else if (sum !== subtotal) add("subtotal", "the lines don't add up to it");
  if (total !== null && subtotal + (invoice.tax ?? 0) !== total) add("total", "subtotal and tax don't add up to it");

  return { invoice, issues };
}
