// invoice-check.ts - test the rule with data you typed yourself. No model needed.
import { z } from "zod";
import { Invoice } from "./invoice";

const invoice = {
  invoice_number: "INV-7",
  currency: "INR",
  lines: [{ description: "Design", amount: 0.1 }, { description: "Hosting", amount: 0.2 }],
  total: 0.3,
};

console.log("Correct total:", Invoice.safeParse(invoice).success);
const wrong = Invoice.safeParse({ ...invoice, total: 0.5 });
if (!wrong.success) console.log(z.prettifyError(wrong.error));
const empty = Invoice.safeParse({ ...invoice, lines: [] });
console.log("No lines accepted:", empty.success);
