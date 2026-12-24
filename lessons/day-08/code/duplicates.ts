// scripts/duplicates.ts - find messages that may be about the same thing.
import { embed } from "../src/lib/embed";
import { cosine } from "../src/lib/vector";

const TICKETS = [
  "The export button does nothing when I click it",
  "Please add a dark mode",
  "Export button does nothing on Firefox",
  "I was charged twice in March",
  "Is there a dark mode?",
  "Clicking the export button does nothing",
];
const MIN_SCORE = Number(process.argv[2] ?? 0.6);

async function main() {
  const vectors = await embed(TICKETS, "document");
  const pairs = [];
  for (let a = 0; a < TICKETS.length; a++) {
    for (let b = a + 1; b < TICKETS.length; b++) {
      pairs.push({ a, b, score: cosine(vectors[a], vectors[b]) });
    }
  }
  pairs.sort((x, y) => y.score - x.score);
  for (const { a, b, score } of pairs.filter((pair) => pair.score >= MIN_SCORE)) {
    console.log(`${score.toFixed(3)}  "${TICKETS[a]}"  <->  "${TICKETS[b]}"`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
