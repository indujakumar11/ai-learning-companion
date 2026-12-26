// repair.mjs - turns log.json into a short list of what to read again
import { pathToFileURL } from "node:url";
import { isStumble, MAX_SECONDS, readLog } from "./kit.mjs";

export function repairPlan(log) {
  // Only the last try of each question counts.
  const last = new Map(log.map((entry) => [entry.question, entry]));
  const open = [...last.values()].filter(isStumble);

  const days = new Map();
  for (const entry of open) days.set(entry.day, [...(days.get(entry.day) ?? []), entry]);

  const missing = {};
  for (const entry of open) for (const part of entry.missing) missing[part] = (missing[part] ?? 0) + 1;

  return {
    asked: last.size,
    open: open.length,
    tooLong: open.filter((entry) => entry.topic !== "design" && entry.seconds > MAX_SECONDS).length,
    habits: Object.entries(missing).sort((a, b) => b[1] - a[1]),
    days: [...days].map(([day, entries]) => ({ day, entries })).sort((a, b) => b.entries.length - a.entries.length || a.day - b.day),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plan = repairPlan(readLog());
  console.log(`${plan.asked} different questions, ${plan.open} still open, ${plan.tooLong} too long.`);
  if (plan.habits.length) console.log(`Left out most often: ${plan.habits.slice(0, 3).map(([part, n]) => `${part} (${n})`).join(", ")}`);
  plan.days.forEach(({ day, entries }, i) => {
    console.log(`\n${i < 3 ? "TODAY" : "later"}  Day ${day}`);
    for (const entry of entries) console.log(`  - ${entry.question}${entry.note ? `  [${entry.note}]` : ""}`);
  });
}
