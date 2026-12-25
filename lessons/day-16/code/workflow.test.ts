// tests/workflow.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { BudgetError, withBudget } from "../src/lib/budget";
import type { Chat, Message } from "../src/lib/chat";
import { supportTools } from "../src/lib/support-tools";
import { handleTicket } from "../src/lib/workflow";

const LIMITS = { maxCalls: 6, maxTokens: 1000, maxMs: 1000 };
const tools = supportTools("asha");
const answer = (content: string, tokens = 10) => ({ message: { role: "assistant", content } as Message, cut: false, tokens });
const asks = (name: string) => ({
  message: { role: "assistant", content: "", tool_calls: [{ function: { name, arguments: { orderId: "A1001" } } }] } as Message,
  cut: false,
  tokens: 10,
});

/** Step 1 answers with label, step 2 plays the replies and repeats the last one. */
function pretend(label: string, ...replies: ReturnType<typeof answer>[]) {
  const offered: string[][] = [];
  const chat: Chat = async ({ format, tools: specs }) => {
    if (format) return answer(label);
    offered.push((specs ?? []).map((spec) => spec.function.name));
    return replies[Math.min(offered.length, replies.length) - 1];
  };
  return { chat, offered };
}

test("the label decides which tools step 2 can use", async () => {
  const order = pretend('{"kind":"order"}', answer("Paid."));
  assert.equal((await handleTicket("A1001?", tools, order.chat, LIMITS)).answer, "Paid.");
  assert.deepEqual(order.offered, [["get_order_status"]]);
  const refund = pretend('{"kind":"refund"}', answer("Yes."));
  await handleTicket("Refund A1001", tools, refund.chat, LIMITS);
  assert.deepEqual(refund.offered, [["get_order_status", "check_refund"]]);
});

test("an unclear label goes to a person, without a second step", async () => {
  for (const label of ['{"kind":"other"}', "Sure! A refund.", '{"kind":"delete_account"}', ""]) {
    const { chat, offered } = pretend(label, answer("unused"));
    assert.equal((await handleTicket("?", tools, chat, LIMITS)).answer, null, label);
    assert.equal(offered.length, 0);
  }
});

test("a model that never stops ends with a person", async () => {
  const { chat, offered } = pretend('{"kind":"order"}', asks("get_order_status"));
  const outcome = await handleTicket("A1001?", tools, chat, { ...LIMITS, maxCalls: 3 });
  assert.equal(outcome.answer, null);
  assert.match(outcome.why, /more than 3 model calls/);
  assert.equal(offered.length, 2); // step 1 used the first of the three calls
});

test("tokens and time have a limit too", async () => {
  let time = 0;
  const costly: Chat = async () => answer("x", 600);
  const byTokens = withBudget(costly, LIMITS, () => time);
  await byTokens({ messages: [] });
  await byTokens({ messages: [] });
  await assert.rejects(byTokens({ messages: [] }), BudgetError); // 1,200 tokens used
  const byTime = withBudget(costly, LIMITS, () => time);
  time = 1000;
  await assert.rejects(byTime({ messages: [] }), /longer than 1000 ms/);
});

test("a broken service is an error, not a handed-over ticket", async () => {
  const down: Chat = async () => Promise.reject(new Error("no connection"));
  await assert.rejects(handleTicket("A1001?", tools, down, LIMITS), /no connection/);
});
