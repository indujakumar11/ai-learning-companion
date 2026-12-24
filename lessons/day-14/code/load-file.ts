// src/lib/load-file.ts - turn a Markdown or PDF file into chunks.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { chunkMarkdown } from "./chunk";
import { chunkPages, readPages } from "./pdf";

export async function loadFile(file: string) {
  const source = basename(file);
  const bytes = readFileSync(file);
  return source.endsWith(".pdf")
    ? chunkPages(await readPages(new Uint8Array(bytes)), source)
    : chunkMarkdown(bytes.toString("utf8"), source);
}
