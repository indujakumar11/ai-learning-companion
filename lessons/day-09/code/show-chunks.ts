// scripts/show-chunks.ts - read your chunks with your own eyes. No model needed.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { chunkMarkdown } from "../src/lib/chunk";

const file = process.argv[2] ?? "data/handbook.md";
const text = readFileSync(file, "utf8");
const oneLine = (part: string) => part.replace(/\s+/g, " ").trim();

console.log("CUT EVERY 400 CHARACTERS");
for (let start = 0; start < 1200; start += 400) {
  console.log(`  ...${oneLine(text.slice(start, start + 400)).slice(-60)}|`);
}

const chunks = chunkMarkdown(text, basename(file));
console.log(`\nCUT BY HEADINGS: ${chunks.length} chunks`);
for (const chunk of chunks) {
  console.log(`\n${chunk.id}  ${chunk.headings.join(" > ")}  (${chunk.text.length} characters)`);
  console.log(`  starts: ${oneLine(chunk.text).slice(0, 60)}`);
  console.log(`  ends:   ${oneLine(chunk.text).slice(-60)}`);
}
