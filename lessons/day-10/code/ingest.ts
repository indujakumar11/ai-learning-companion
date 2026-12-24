// scripts/ingest.ts - read files, cut them, embed them, save them.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { chunkMarkdown } from "../src/lib/chunk";
import { openDb } from "../src/lib/db";
import { saveDocument } from "../src/lib/store";

async function main() {
  const db = await openDb("data/db");
  for (const file of process.argv.slice(2)) {
    const source = basename(file);
    const chunks = chunkMarkdown(readFileSync(file, "utf8"), source);
    const { embedded, unchanged, deleted } = await saveDocument(db, source, chunks);
    console.log(`${source}: embedded ${embedded}, unchanged ${unchanged}, deleted ${deleted}`);
  }
  await db.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
