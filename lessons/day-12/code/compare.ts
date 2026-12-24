// scripts/compare.ts - where does each kind of search put the right chunk?
import { openDb } from "../src/lib/db";
import { hybridSearch } from "../src/lib/hybrid";
import { keywordSearch } from "../src/lib/keyword";
import { textForEmbedding } from "../src/lib/chunk";
import { searchChunks } from "../src/lib/store";

// Each question comes with words that only the right chunk contains.
const QUESTIONS = [
  ["ERR-4012", "old signing secret"],
  ["What does ERR-5003 mean?", "one project at a time"],
  ["Which port does the sync agent need?", "port 443"],
  ["How long do reset links last?", "expire after 30 minutes"],
  ["Can I get my files out as a spreadsheet?", "CSV or JSON"],
  ["I want my money back", "Monthly plans can be refunded"],
  ["The bank said no to my card", "bank declined the card"],
  ["My phone was stolen and I can't sign in", "lost their device"],
];

async function main() {
  const db = await openDb("data/db");
  const scope = { ownerId: "asha" };
  console.log("meaning  words  both   question");
  for (const [question, answer] of QUESTIONS) {
    const meaning = await searchChunks(db, scope, question, 100);
    const byWords = keywordSearch(question, meaning.map((hit) => ({ id: hit.id, text: textForEmbedding(hit) })));
    const both = await hybridSearch(db, scope, question, 100);
    const right = meaning.find((hit) => hit.text.includes(answer))!.id;
    const place = (list: { id: string }[]) => {
      const i = list.findIndex((hit) => hit.id === right);
      return (i === -1 ? "-" : String(i + 1)).padStart(4);
    };
    console.log(`${place(meaning)}     ${place(byWords)}  ${place(both)}   ${question}`);
  }
  await db.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
