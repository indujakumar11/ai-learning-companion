// tests/repeated-lines.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { dropRepeatedLines } from "../src/lib/repeated-lines";

test("a footer goes, the text stays", () => {
  const pages = ["Handbook. Page 1\nRefunds", "Handbook. Page 2\nPasswords", "Handbook. Page 3\nExports"];
  assert.deepEqual(dropRepeatedLines(pages), ["Refunds", "Passwords", "Exports"]);
});

test("a short document is left alone", () => {
  assert.deepEqual(dropRepeatedLines(["Same", "Same"]), ["Same", "Same"]);
});
