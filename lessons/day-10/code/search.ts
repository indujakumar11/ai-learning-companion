// scripts/search.ts - search the saved chunks.
import { openDb } from "../src/lib/db";
import { searchChunks } from "../src/lib/store";

async function main() {
  const db = await openDb("data/db");
  for (const hit of await searchChunks(db, process.argv[2] ?? "How do I reset a password?", 3)) {
    console.log(`${hit.score.toFixed(3)}  ${hit.id}  ${hit.headings.join(" > ")}`);
    console.log(`       ${hit.text.replace(/\s+/g, " ").slice(0, 80)}`);
  }
  await db.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
