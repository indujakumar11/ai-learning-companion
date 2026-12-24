// scripts/ask.ts - ask as one person: npm run ts scripts/ask.ts asha "What does ERR-4012 mean?" errors.md
import { answerQuestion } from "../src/lib/answer";
import { openDb } from "../src/lib/db";
import { hybridSearch, isRelevant } from "../src/lib/hybrid";
import { ask } from "../src/lib/llm";
import { whereFrom } from "../src/lib/prompt";

async function main() {
  const [ownerId, question, source] = process.argv.slice(2);
  const db = await openDb("data/db");
  const answer = await answerQuestion(question, {
    search: (text) => hybridSearch(db, { ownerId, source }, text),
    isRelevant,
    ask,
  });
  await db.close();

  console.log(answer.text);
  for (const item of answer.sources) console.log(`  ${item.cited ? "*" : " "} [${item.number}] ${whereFrom(item)}`);
  if (answer.warnings.length > 0) console.warn("WARNING", answer.warnings.join("; "));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
