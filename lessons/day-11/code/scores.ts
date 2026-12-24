// scripts/scores.ts - which score separates useful chunks from useless ones?
import { openDb } from "../src/lib/db";
import { searchChunks } from "../src/lib/store";

const ANSWERED = [
  "How long do reset links last?",
  "When are invoices emailed?",
  "How long is the export download link valid?",
  "When does deleting an account become permanent?",
  "What does ERR-4021 mean?",
  "Can annual plans be refunded?",
];
const NOT_ANSWERED = [
  "What is the capital of France?",
  "How do I bake bread?",
  "Who won the match yesterday?",
  "How much does the Business plan cost?", // sounds right, but the handbook never says
  "Is there a phone number for customers?", // the same
];

async function main() {
  const db = await openDb("data/db");
  for (const [title, questions] of [["THE DOCUMENTS ANSWER THIS", ANSWERED], ["THEY DON'T", NOT_ANSWERED]] as const) {
    console.log(`\n${title}`);
    for (const question of questions) {
      const [best] = await searchChunks(db, question, 1);
      console.log(`  ${best.score.toFixed(3)}  ${question}`);
    }
  }
  await db.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
