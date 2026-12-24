// invoice.ts - an invoice whose total must match its lines.
import { z } from "zod";

export const Invoice = z
  .object({
    invoice_number: z.string().min(1),
    currency: z.enum(["INR", "USD", "EUR", "GBP"]),
    lines: z.array(z.object({ description: z.string().min(1), amount: z.number() })).min(1),
    total: z.number(),
  })
  .refine(
    (invoice) => {
      const sum = invoice.lines.reduce((total, line) => total + line.amount, 0);
      return Math.abs(sum - invoice.total) <= 0.01;
    },
    { path: ["total"], message: "The total does not equal the sum of the lines" },
  );
