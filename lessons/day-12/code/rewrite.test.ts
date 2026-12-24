// tests/rewrite.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { rewriteQuestion, type Turn } from "../src/lib/rewrite";

const HISTORY: Turn[] = [
  { role: "user", content: "How long do I have to refund a monthly plan?" },
  { role: "assistant", content: "Within 7 days of a charge [1]." },
];
const says = (reply: string) => async () => reply;
const mustNotAsk = async () => assert.fail("the model should not be asked");

test("a follow-up is rewritten", async () => {
  const better = "How long do I have to refund an annual plan?";
  assert.equal(await rewriteQuestion(HISTORY, "And for annual plans?", says(better)), better);
});

test("a clear question costs no extra call", async () => {
  await rewriteQuestion([], "And for annual plans?", mustNotAsk);
  await rewriteQuestion(HISTORY, "How can customers export all of their projects today?", mustNotAsk);
});

test("a bad rewrite falls back to the original question", async () => {
  const question = "And what does ERR-4021 mean?";
  for (const bad of ["", "What does the card error mean?", "ERR-4021\nmeans the card was declined", `ERR-4021 ${"x".repeat(400)}`]) {
    assert.equal(await rewriteQuestion(HISTORY, question, says(bad)), question);
  }
  const broken = async () => Promise.reject(new Error("model stopped"));
  assert.equal(await rewriteQuestion(HISTORY, question, broken), question);
});
