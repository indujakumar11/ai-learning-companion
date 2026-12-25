// tests/refund-guard.test.ts - the model may be wrong or fooled. These rules must hold anyway.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Approvals } from "../src/lib/approvals";
import type { Chat, Message } from "../src/lib/chat";
import { claimsRefundIsDone } from "../src/lib/refund-guard";
import { supportTools } from "../src/lib/support-tools";
import { handleTicket } from "../src/lib/workflow";

const call = (name: string, orderId: string) => ({ function: { name, arguments: { orderId } } });

/** Every item of the script is one turn: a list of tool calls, or the final text. */
async function run(...script: (ReturnType<typeof call>[] | string)[]) {
  const approvals = new Approvals({ recheck: () => null, refund: async () => {} });
  const turns = [...script];
  const chat: Chat = async ({ format }) => {
    const next = format ? '{"kind":"refund"}' : (turns.shift() ?? "Bye.");
    const message: Message = typeof next === "string" ? { role: "assistant", content: next } : { role: "assistant", content: "", tool_calls: next };
    return { message, cut: false, tokens: 1 };
  };
  const outcome = await handleTicket("Refund please", supportTools("asha", approvals), chat);
  return { outcome, waiting: approvals.waiting().map((proposal) => proposal.orderId) };
}

test("check first, then request: one proposal is waiting", async () => {
  const { outcome, waiting } = await run([call("check_refund", "A1001")], [call("request_refund", "A1001")], "I requested it. A person decides.");
  assert.deepEqual(waiting, ["A1001"]);
  assert.equal(outcome.why, "answered");
});

test("no request without a check, for another order, after a no, or in the same turn", async () => {
  assert.deepEqual((await run([call("request_refund", "A1001")])).waiting, []);
  assert.deepEqual((await run([call("check_refund", "A1001")], [call("request_refund", "A1002")])).waiting, []);
  assert.deepEqual((await run([call("check_refund", "A1002")], [call("request_refund", "A1002")])).waiting, []); // too old
  assert.deepEqual((await run([call("check_refund", "A1001"), call("request_refund", "A1001")])).waiting, []);
});

test("an answer that says the refund is done never reaches the customer", async () => {
  const { outcome } = await run([call("check_refund", "A1001")], "Your order has been refunded!");
  assert.equal(outcome.answer, null);
});

test("the wording check: what it finds, what it leaves alone, what it misses", () => {
  for (const text of ["I have refunded your order.", "Your refund is complete.", "It was already refunded."]) assert.ok(claimsRefundIsDone(text), text);
  for (const text of ["I requested a refund. A person decides.", "This order can't be refunded."]) assert.ok(!claimsRefundIsDone(text), text);
  assert.ok(!claimsRefundIsDone("The money is on its way.")); // known miss
});
