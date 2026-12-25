// tests/gaps.test.ts - each test here exists because a broken version of the code was not noticed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCitations } from "../src/lib/citations";
import { checkInput } from "../src/lib/guard-input";
import { checkOutput } from "../src/lib/guard-output";
import { average } from "../src/lib/measure";
import { hideSensitive } from "../src/lib/sensitive";

test("the last source can be cited too", () => {
  assert.deepEqual(checkCitations("A [1]. B [2].", 2), { cited: [1, 2], invented: [], uncited: [] });
});

test("there is no source 0", () => {
  assert.deepEqual(checkCitations("A [0].", 2).invented, [0]);
});

test("exactly 500 characters are allowed, 501 are not", () => {
  assert.equal(checkInput("x".repeat(500)).ok, true);
  assert.equal(checkInput("x".repeat(501)).ok, false);
});

test("only a leak blocks the answer, a removed link doesn't", () => {
  assert.equal(checkOutput("sk-" + "a1b2".repeat(6), "marker").blocked, true);
  assert.equal(checkOutput("See https://evil.example/", "marker").blocked, false);
});

test("a card number with high digits is found", () => {
  assert.equal(hideSensitive("5555 5555 5555 4444").text, "[card number removed]"); // a public test number
});

test("the average is right, and an empty list gives 0", () => {
  assert.equal(average([1, 0, 0.5]), 0.5);
  assert.equal(average([]), 0);
});
