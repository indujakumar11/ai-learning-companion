// ask-check.ts - test the retry with a pretend model that answers from a list.
import assert from "node:assert/strict";
import { askForJson } from "./ask-json";
import type { Message } from "./llm";
import { Ticket } from "./ticket";

function pretendModel(replies: string[], doneReason = "stop") {
  const calls: Message[][] = [];
  const ask = async (messages: Message[]) => {
    calls.push([...messages]);
    return { text: replies[calls.length - 1], doneReason, tokensIn: 0, tokensOut: 0 };
  };
  return { ask, calls };
}

const start: Message[] = [{ role: "user", content: "Read this ticket" }];
const good = JSON.stringify({ category: "bug", urgency: 4, summary: "Export fails.", customer_email: null });
const bad = JSON.stringify({ category: "bug", urgency: 9, summary: "Export fails.", customer_email: null });

async function main() {
  const fixed = pretendModel([bad, good]);
  const ticket = await askForJson(fixed.ask, Ticket, start);
  assert.equal(ticket.urgency, 4);
  assert.equal(fixed.calls.length, 2);
  console.log("Second request ended with:\n" + fixed.calls[1].at(-1)?.content);

  const hopeless = pretendModel(["Sure! Here it is.", "Sorry!", "never asked for"]);
  await assert.rejects(askForJson(hopeless.ask, Ticket, start), /after 2 attempts/);
  assert.equal(hopeless.calls.length, 2, "it must stop at the limit");

  const cutOff = pretendModel(['{"category": "bu'], "length");
  await assert.rejects(askForJson(cutOff.ask, Ticket, start), /cut off/);
  assert.equal(cutOff.calls.length, 1, "the same limit would cut it off again");

  console.log("\nAll retry checks passed.");
}

main();
