// schema-check.ts - see the schema accept good data and refuse bad data. No model needed.
import { z } from "zod";
import { Ticket } from "./ticket";

const good = { category: "bug", urgency: 4, summary: "Export fails.", customer_email: null };
const bad = { category: "Bug!", urgency: "high", summary: "Export fails." };

const first = Ticket.safeParse(good);
if (first.success) console.log("Good reply:", first.data.category, first.data.urgency);

const second = Ticket.safeParse(bad);
if (!second.success) console.log("Bad reply:\n" + z.prettifyError(second.error));

const { $schema, ...jsonSchema } = z.toJSONSchema(Ticket);
console.log("Sent to the model:", JSON.stringify(jsonSchema.properties?.urgency));
