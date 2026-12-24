// tests/chunk.test.ts - what every good chunk must keep.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chunkMarkdown, splitText, textForEmbedding } from "../src/lib/chunk";

const handbook = readFileSync("data/handbook.md", "utf8");
const squash = (text: string) => text.replace(/\s+/g, " ").trim();

test("nothing is lost and no chunk is too long", () => {
  for (const max of [150, 400, 800]) {
    const all = squash(chunkMarkdown(handbook, "h", max).map((chunk) => chunk.text).join(" "));
    for (const chunk of chunkMarkdown(handbook, "h", max)) assert.ok(chunk.text.length <= max);
    for (const word of handbook.replace(/^#.*$/gm, "").match(/\w+/g) ?? []) assert.ok(all.includes(word), word);
  }
});

test("two sections never share a chunk, and each chunk knows its headings", () => {
  const chunk = chunkMarkdown(handbook, "h", 3000).find((c) => c.text.includes("Monthly plans"))!;
  assert.deepEqual(chunk.headings, ["Acme Cloud Handbook", "Billing", "Refunds"]);
  assert.ok(!chunk.text.includes("Invoices are emailed"));
  assert.ok(textForEmbedding(chunk).startsWith("Acme Cloud Handbook > Billing > Refunds\n"));
});

test("a # inside a code block is not a heading", () => {
  const chunks = chunkMarkdown("# Title\n\n```bash\n# a comment\nls\n```\n", "f");
  assert.equal(chunks.length, 1);
});

test("a heading with nothing below it makes no chunk", () => {
  const chunks = chunkMarkdown("# A\n\n## B\n\nBody of B", "f");
  assert.deepEqual(chunks.map((c) => c.headings), [["A", "B"]]);
});

test("a short last sentence is repeated in the next chunk", () => {
  const [first, second] = splitText(`${"Long text. ".repeat(8)}Short end. ${"More words here. ".repeat(5)}`, 100, 30);
  const lastSentence = first.split(". ").at(-1)!;
  assert.ok(second.startsWith(lastSentence.replace(/\.$/, "")));
});
