// tests/copy-answer.hidden.test.ts - from the same spec, but the AI tool never sees this file.
import assert from "node:assert/strict";
import { test } from "node:test";
import { answerAsText } from "../src/lib/copy-answer";

const SOURCES = [
  { number: 1, where: "a.pdf" },
  { number: 2, where: "b.pdf" },
  { number: 3, where: "c.pdf" },
];

test("requirement 3: the order in the text counts", () => {
  assert.equal(answerAsText("X [3]. Y [1]. Z [3].", SOURCES), "X [1]. Y [2]. Z [1].\n\nSources:\n[1] c.pdf\n[2] a.pdf");
});

test("requirement 4: a number without a source goes away", () => {
  assert.equal(answerAsText("X [9]. Y [2].", SOURCES), "X. Y [1].\n\nSources:\n[1] b.pdf");
});

test("requirement 5: nothing left to list", () => {
  assert.equal(answerAsText("X [9].", SOURCES), "X.");
});
