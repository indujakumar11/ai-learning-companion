// tests/loop.test.ts - a pretend model that follows a script. No network.
import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import type { Chat, Message } from "../src/lib/chat";
import { runLoop } from "../src/lib/loop";
import { supportTools } from "../src/lib/support-tools";
import { defineTool, runTool } from "../src/lib/tools";

const wants = (name: string, input: unknown) => ({ content: "", tool_calls: [{ function: { name, arguments: input } }] });

/** Plays the replies in order. The last one is repeated for ever. */
function scripted(...replies: { content: string; tool_calls?: Message["tool_calls"]; cut?: boolean }[]) {
  const seen: Message[][] = [];
  const chat: Chat = async ({ messages }) => {
    seen.push(structuredClone(messages));
    const { cut = false, ...rest } = replies[Math.min(seen.length, replies.length) - 1];
    return { message: { role: "assistant", ...rest }, cut, tokens: 10 };
  };
  return { chat, seen };
}
const run = (chat: Chat, customer = "asha", maxTurns = 5) => runLoop("rules", "question", supportTools(customer), chat, maxTurns);

test("the tool runs, and its result goes back to the model", async () => {
  const { chat, seen } = scripted(wants("get_order_status", { orderId: "A1001" }), { content: "It is paid." });
  const result = await run(chat);
  assert.equal(result.status, "done");
  assert.equal(result.text, "It is paid.");
  assert.deepEqual(seen[1].map((message) => message.role), ["system", "user", "assistant", "tool"]);
  assert.match(seen[1][3].content, /"status":"paid"/);
});

test("a wrong input or an unknown tool becomes a message that the model can use", async () => {
  const tools = supportTools("asha");
  assert.match((await runTool(tools, "get_order_status", { orderId: "1001" })).text, /orderId: must look like A1001/);
  assert.match((await runTool(tools, "delete_everything", {})).text, /You can use: get_order_status/);
});

test("the model can't reach another customer", async () => {
  const tools = supportTools("asha");
  const other = await runTool(tools, "get_order_status", { orderId: "A1003" }); // Ben's order
  assert.match(other.text, /"found":false/);
  assert.ok(!other.text.includes("annual"));
  const cheating = await runTool(tools, "get_order_status", { orderId: "A1003", customerId: "ben" });
  assert.equal(cheating.ok, false);
});

test("a model that never stops is stopped", async () => {
  const { chat, seen } = scripted(wants("get_order_status", { orderId: "A1001" }));
  const result = await run(chat, "asha", 3);
  assert.equal(result.status, "too_many_turns");
  assert.equal(seen.length, 3);
});

test("half a tool call is never run", async () => {
  const { chat } = scripted({ ...wants("get_order_status", { orderId: "A1001" }), cut: true });
  const result = await run(chat);
  assert.equal(result.status, "cut_off");
  assert.equal(result.steps.length, 0);
});

test("the model never sees the details of a crash", async (t) => {
  t.mock.method(console, "error", () => {});
  const broken = defineTool({ name: "broken", description: "Always fails", schema: z.strictObject({}), run: () => { throw new Error("password=secret"); } });
  const { ok, text } = await runTool([broken], "broken", {});
  assert.equal(ok, false);
  assert.ok(!text.includes("secret"));
});
