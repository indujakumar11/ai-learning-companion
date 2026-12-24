// scripts/ask.ts - ask your documents a question.
import { answerQuestion } from "../src/lib/answer";
import { openDb } from "../src/lib/db";
import { ask } from "../src/lib/llm";
import { whereFrom } from "../src/lib/prompt";
import { searchChunks } from "../src/lib/store";

const MIN_SCORE = Number(process.env.MIN_SCORE ?? 0.2); // measure your own with scripts/scores.ts

async function main() {
  const question = process.argv[2] ?? "How long do reset links last?";
  const db = await openDb("data/db");
  const answer = await answerQuestion(question, {
    search: (text) => searchChunks(db, text),
    isRelevant: (hit) => hit.score >= MIN_SCORE,
    ask,
  });
  await db.close();

  console.log(answer.text);
  for (const source of answer.sources) {
    console.log(`  ${source.cited ? "*" : " "} [${source.number}] ${whereFrom(source)}`);
  }
  console.log(`(asked the model: ${answer.askedModel ? "yes" : "no"})`);
  if (answer.warnings.length > 0) console.warn("WARNING", answer.warnings.join("; "));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
