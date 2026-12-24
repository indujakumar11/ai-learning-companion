// ticket.ts - one description of the data, used for types, checking and the model.
import { z } from "zod";

export const Ticket = z.object({
  category: z.enum(["billing", "bug", "feature_request", "other"]),
  urgency: z.number().int().min(1).max(5).describe("1 = can wait, 5 = customer cannot work"),
  summary: z.string().min(1).max(120).describe("One plain sentence"),
  customer_email: z.string().nullable().describe("null when the ticket has no email address"),
});

export type Ticket = z.infer<typeof Ticket>;
