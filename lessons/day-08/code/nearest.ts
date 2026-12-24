// scripts/nearest.ts - find the texts that are closest to a question.
import { embed, EMBED_MODEL } from "../src/lib/embed";
import { nearest } from "../src/lib/vector";
import { HELP_TEXTS } from "./help-texts";

const QUESTIONS = [
  "How do I reset my password?",
  "Can I get a refund?",
  "I want my money back",
  "What is the capital of France?",
];

async function main() {
  const vectors = await embed(HELP_TEXTS, "document");
  const items = HELP_TEXTS.map((text, i) => ({ text, vector: vectors[i] }));
  console.log(`Model: ${EMBED_MODEL}. ${items.length} texts, ${vectors[0].length} numbers each.`);

  for (const question of QUESTIONS) {
    const [query] = await embed([question], "query");
    console.log(`\n${question}`);
    for (const { item, score } of nearest(query, items, 3)) {
      console.log(`  ${score.toFixed(3)}  ${item.text}`);
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
