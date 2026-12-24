// tests/citation-parts.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { citationParts } from "../src/lib/citation-parts";

test("numbers in square brackets become source parts", () => {
  assert.deepEqual(citationParts("Five days [1][2]. Fast."), [
    { type: "text", text: "Five days " },
    { type: "source", number: 1 },
    { type: "source", number: 2 },
    { type: "text", text: ". Fast." },
  ]);
});

test("other brackets stay text", () => {
  assert.deepEqual(citationParts("Use items[i] here"), [{ type: "text", text: "Use items[i] here" }]);
});
