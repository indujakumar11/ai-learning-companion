// tests/split-faq.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkFaq } from "../src/lib/split-faq";

const FAQ = `Frequently asked questions

Q: Can I pay by invoice?
A: Yes, on the Business plan.

You get 30 days to pay.

Q: Do you have a phone number?
A: No. Our Q: and A: pages and email cover everything.
`;

test("each question keeps its whole answer", () => {
  const chunks = chunkFaq(FAQ, "faq.txt");
  assert.equal(chunks.length, 2);
  assert.ok(chunks[0].text.includes("30 days to pay"));
  assert.deepEqual(chunks[1].headings, ["Do you have a phone number?"]);
});

test("text without questions gives no chunks", () => {
  assert.deepEqual(chunkFaq("Only a title", "faq.txt"), []);
});
