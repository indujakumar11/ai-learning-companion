// check-bullets.mjs - reads bullets.txt, one line for each point of your résumé
import { readFileSync } from "node:fs";

const VERBS = "added automated built created cut debugged deployed designed evaluated fixed found implemented improved measured migrated reduced replaced reviewed shipped tested wrote".split(" ");
const WEAK = ["responsible for", "worked on", "helped with", "involved in", "exposure to"];
const EMPTY = ["passionate", "hard-working", "hardworking", "team player", "cutting-edge", "world-class", "guru", "ninja", "rockstar"];

export function checkBullet(text) {
  const lower = text.trim().toLowerCase();
  const problems = [];
  if (WEAK.some((start) => lower.startsWith(start))) problems.push("weak start: say what YOU did");
  else if (!VERBS.includes(lower.split(/\s+/)[0])) problems.push("no action verb at the start");
  if (!/\d/.test(lower)) problems.push("no number: what did you count or measure?");
  if (lower.length > 200) problems.push("longer than 200 characters");
  for (const word of EMPTY) if (lower.includes(word)) problems.push(`says nothing: "${word}"`);
  return problems;
}

const file = process.argv[2] ?? "bullets.txt";
for (const line of readFileSync(file, "utf8").split(/\r?\n/).filter((text) => text.trim())) {
  const problems = checkBullet(line);
  console.log(`${problems.length ? "FIX" : "ok "} ${line}`);
  for (const problem of problems) console.log(`      ${problem}`);
}
