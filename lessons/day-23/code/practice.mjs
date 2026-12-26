// practice.mjs - asks random questions, measures the time and writes a log
// node practice.mjs fundamentals 10
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { isStumble, load, missingParts, partsOf, pick, readLog, TOPICS } from "./kit.mjs";

const [topic = "all", count = "10"] = process.argv.slice(2);
if (![...TOPICS, "design", "again", "all"].includes(topic) || !(Number(count) > 0)) {
  console.error(`Use: node practice.mjs <${[...TOPICS, "design", "all"].join(" | ")}> <how many>`);
  process.exit(1);
}

const screen = createInterface({ input: process.stdin });
const lines = screen[Symbol.asyncIterator]();
async function ask(text) {
  process.stdout.write(text);
  const { value, done } = await lines.next();
  if (done) process.exit(0); // the window was closed; every finished answer is already saved
  return value.trim();
}

const chosen = pick(load(topic), Number(count));
let stumbles = 0;
for (const [i, item] of chosen.entries()) {
  const parts = partsOf(item.topic);
  console.log(`\n${i + 1} of ${chosen.length} (${item.topic})\n${item.question}`);
  const start = Date.now();
  await ask("Answer aloud, then press Enter. ");
  const seconds = Math.round((Date.now() - start) / 1000);
  await ask(`${seconds} seconds. Follow-up: ${item.followUp}\nAnswer aloud, then press Enter. `);

  console.log(parts.map((part, n) => `${n + 1} ${part}`).join(", "));
  const typed = await ask("Which parts did you really say? For example 124: ");
  const note = await ask("Where did you stumble? (Enter = nowhere) ");

  const entry = { date: new Date().toISOString().slice(0, 10), ...item, seconds, missing: missingParts(typed, parts), note };
  writeFileSync("log.json", JSON.stringify([...readLog(), entry], null, 2));
  if (isStumble(entry)) stumbles++;
}
console.log(`\n${chosen.length} answers, ${stumbles} with a stumble. Everything is in log.json.`);
screen.close();
