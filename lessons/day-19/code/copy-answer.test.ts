// tests/copy-answer.test.ts - written from the spec, before the code exists.
import assert from "node:assert/strict";
import { test } from "node:test";
import { answerAsText } from "../src/lib/copy-answer";

const SOURCES = [
  { number: 1, where: "handbook.pdf, page 1" },
  { number: 2, where: "handbook.pdf, page 2" },
  { number: 3, where: "prices.pdf, page 1" },
];

test("only the used source is listed, and it becomes number 1", () => {
  assert.equal(answerAsText("Links last 30 minutes [2].", SOURCES), "Links last 30 minutes [1].\n\nSources:\n[1] handbook.pdf, page 2");
});

test("two sources", () => {
  assert.equal(
    answerAsText("Refunds take 7 days [1]. A cable costs 9 euros [3].", SOURCES),
    "Refunds take 7 days [1]. A cable costs 9 euros [2].\n\nSources:\n[1] handbook.pdf, page 1\n[2] prices.pdf, page 1",
  );
});

test("a refusal stays as it is", () => {
  const refusal = "I don't know based on the provided documents.";
  assert.equal(answerAsText(refusal, SOURCES), refusal);
});
