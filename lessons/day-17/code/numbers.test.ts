// tests/numbers.test.ts - a number that isn't in the sources is a reason to look.
import assert from "node:assert/strict";
import { test } from "node:test";
import { unsupportedNumbers } from "../src/lib/numbers";

const SOURCES = ["Refunds take 5 days. The limit is 1,000 requests.", "Plans start at 9.50 euros."];

test("a changed number is found", () => {
  assert.deepEqual(unsupportedNumbers("Refunds take 7 days [1].", SOURCES), ["7"]);
  assert.deepEqual(unsupportedNumbers("Plans start at 9.05 euros [2].", SOURCES), ["9.05"]);
});

test("correct numbers and source numbers are left alone", () => {
  assert.deepEqual(unsupportedNumbers("5 days [1]. You get 1000 requests [2].", SOURCES), []);
});

test("a number from the question is allowed", () => {
  assert.deepEqual(unsupportedNumbers("No, not after 30 days.", ["Can I get a refund after 30 days?", ...SOURCES]), []);
});

test("known misses: words, and a real number in the wrong place", () => {
  assert.deepEqual(unsupportedNumbers("Refunds take seven days.", SOURCES), []);
  assert.deepEqual(unsupportedNumbers("Refunds take 1000 days.", SOURCES), []);
});
