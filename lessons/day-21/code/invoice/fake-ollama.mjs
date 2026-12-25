// scripts/fake-ollama.mjs - a stand-in that finds invoice fields with simple patterns. It is NOT a model.
// Put one of these words in an invoice to cause a problem on purpose:
//   MISREAD (a wrong digit in the total)   INVENT (a number that isn't there)   DUEDATE (takes the wrong date)
//   BADJSON (text instead of JSON)   CUT   BUSY
import { createServer } from "node:http";

const AMOUNT = String.raw`((?:[€£$₹] ?|EUR )?\d[\d.,]*(?: ?(?:€|EUR))?)\s*$`;

function extract(document) {
  const rows = document.split("\n").map((row) => row.trim()).filter(Boolean);
  const find = (pattern) => {
    for (const row of rows) {
      const match = row.match(new RegExp(pattern, "i"));
      if (match) return { value: match[1].trim(), quote: row };
    }
    return { value: null, quote: null };
  };
  const reply = {
    vendor: { value: rows[0] ?? null, quote: rows[0] ?? null },
    number: find(String.raw`^invoice (?:number|no\.?):?\s*(\S+)$`),
    date: find(String.raw`^${document.includes("DUEDATE") ? "due" : "(?:invoice )?"}\s?date:\s*(.+)$`),
    subtotal: find(`^subtotal:?.*?${AMOUNT}`),
    tax: find(`^(?:vat|tax).*?${AMOUNT}`),
    total: find(`^total.*?${AMOUNT}`),
    lines: [],
  };
  const first = rows.findIndex((row) => /date:/i.test(row));
  for (const row of rows.slice(first + 1)) {
    const match = row.match(new RegExp(String.raw`^(.*?\S)\s{2,}${AMOUNT}`));
    if (match && !/^(subtotal|vat|tax|total)|date/i.test(row)) reply.lines.push({ description: match[1], amount: match[2], quote: row });
  }
  if (document.includes("MISREAD")) reply.total.value = reply.total.value?.replace(/\d/, (digit) => String((Number(digit) + 5) % 10));
  if (document.includes("INVENT")) reply.number = { value: "INV-0001", quote: "Invoice number: INV-0001" };
  return JSON.stringify(reply);
}

createServer(async (request, response) => {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const reply = (status, data) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
  if (request.url !== "/api/chat") return reply(404, { error: "only /api/chat exists here" });
  if (raw.includes("BUSY")) return reply(503, { error: "server busy, please try again" });
  const document = JSON.parse(raw).messages.at(-1).content.replace(/^<document>\n|\n<\/document>$/g, "");
  console.log(`/api/chat   ${document.length} characters`);
  reply(200, {
    message: { role: "assistant", content: document.includes("BADJSON") ? "Here is your invoice!" : extract(document) },
    done: true,
    done_reason: document.includes("CUT") ? "length" : "stop",
    prompt_eval_count: Math.ceil(raw.length / 4),
    eval_count: 200,
  });
}).listen(4010, "127.0.0.1", () => console.log("Fake Ollama for invoices on http://localhost:4010 (not a real model)"));
