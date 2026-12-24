// scripts/trace.ts - follow one question: npm run ts scripts/trace.ts "I forgot my login details"
import { openDb } from "../src/lib/db";
import { hybridSearch, isRelevant } from "../src/lib/hybrid";
import { loadFile } from "../src/lib/load-file";
import { saveDocument } from "../src/lib/store";

async function main() {
  const [question, file = "data/acme-handbook.pdf"] = process.argv.slice(2);
  const db = await openDb();
  const chunks = await loadFile(file);
  await saveDocument(db, "trace", chunks[0].source, chunks);
  const hits = await hybridSearch(db, { ownerId: "trace" }, question, 10);
  await db.close();

  console.log(question);
  let room = 3;
  for (const hit of hits) {
    const fate = !isRelevant(hit) ? "stopped by the gate" : room-- > 0 ? "IN THE PROMPT" : "no room";
    console.log(`  meaning ${hit.score.toFixed(3)}  words ${hit.coverage.toFixed(2)}  ${fate.padEnd(20)} ${hit.id} (page ${hit.page})`);
    console.log(`      ${hit.text.replace(/\s+/g, " ").slice(0, 90)}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
