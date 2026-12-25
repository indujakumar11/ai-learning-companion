// scripts/eval.ts - how often is a value wrong, and how often does nobody notice?
import { readFileSync } from "node:fs";
import { chat } from "../src/lib/chat";
import { extractInvoice } from "../src/lib/extract";

type Case = { id: string; text: string; right: Record<string, string | number> };

async function main() {
  const cases: Case[] = JSON.parse(readFileSync("data/invoices.json", "utf8"));
  const count = { "right, no warning": 0, "right, but a person must look": 0, "wrong, and a person must look": 0, "WRONG AND NOBODY NOTICES": 0 };

  for (const { id, text, right } of cases) {
    const result = await extractInvoice(text, chat);
    const got: Record<string, unknown> = result.status === "failed" ? {} : result.invoice;
    const wrong = Object.keys(right).filter((field) => got[field] !== right[field]);
    const noticed = result.status !== "ok";
    const group = wrong.length === 0 ? (noticed ? "right, but a person must look" : "right, no warning") : noticed ? "wrong, and a person must look" : "WRONG AND NOBODY NOTICES";
    count[group]++;
    console.log(id.padEnd(22) + group + (wrong.length > 0 ? ` (${wrong.join(", ")})` : ""));
  }
  console.log();
  for (const [group, n] of Object.entries(count)) console.log(`${n}  ${group}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
