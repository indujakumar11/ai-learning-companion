// scripts/ingest.ts - save files for one person: npm run ts scripts/ingest.ts asha data/handbook.md
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { chunkMarkdown } from "../src/lib/chunk";
import { openDb } from "../src/lib/db";
import { saveDocument } from "../src/lib/store";

async function main() {
  const [ownerId, ...files] = process.argv.slice(2);
  const db = await openDb("data/db");
  for (const file of files) {
    const source = basename(file);
    const chunks = chunkMarkdown(readFileSync(file, "utf8"), source);
    const { embedded, unchanged, deleted } = await saveDocument(db, ownerId, source, chunks);
    console.log(`${ownerId}/${source}: embedded ${embedded}, unchanged ${unchanged}, deleted ${deleted}`);
  }
  await db.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
