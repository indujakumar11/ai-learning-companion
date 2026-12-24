// tests/pdf.test.ts - put acme-handbook.pdf in data/ first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkPassword, hashPassword } from "../src/lib/password";
import { chunkPages, readPages, tidy } from "../src/lib/pdf";

const handbook = new Uint8Array(readFileSync("data/acme-handbook.pdf"));

test("a chunk knows its page", async () => {
  const chunks = chunkPages(await readPages(handbook), "acme-handbook.pdf");
  const pageOf = (words: string) => chunks.find((chunk) => chunk.text.includes(words))?.page;
  assert.equal(pageOf("Reset links expire after 30 minutes"), 2);
  assert.equal(pageOf("ERR-4012 means"), 4);
});

test("files that are not readable PDFs are refused with a clear message", async () => {
  const bytes = (text: string) => new TextEncoder().encode(text);
  await assert.rejects(readPages(bytes("hello")), /not a PDF/);
  await assert.rejects(readPages(bytes("%PDF-1.7 broken")), /could not be read/);
  await assert.rejects(readPages(new Uint8Array(11 * 1024 * 1024)), /too large/);
});

test("line breaks inside sentences and words are repaired", () => {
  assert.equal(tidy("encryp-\ntion is\non.\n\nNext part"), "encryption is on.\n\nNext part");
});

test("a password is checked against its hash", async () => {
  const stored = await hashPassword("correct horse battery");
  assert.ok(!stored.includes("correct"));
  assert.equal(await checkPassword("correct horse battery", stored), true);
  assert.equal(await checkPassword("wrong horse battery", stored), false);
});
