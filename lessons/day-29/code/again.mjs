// again.mjs - writes a question file with everything that had a stumble in its last try
import { writeFileSync } from "node:fs";
import { readLog } from "./kit.mjs";
import { repairPlan } from "./repair.mjs";

const open = repairPlan(readLog()).days.flatMap(({ entries }) => entries).filter((entry) => entry.topic !== "design");
writeFileSync("questions/again.txt", open.map((q) => `${q.day} | ${q.question} | ${q.followUp} | ${q.topic}`).join("\n"));
console.log(`${open.length} questions are waiting in questions/again.txt.`);
