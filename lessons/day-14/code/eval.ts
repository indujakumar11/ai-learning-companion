// scripts/eval.ts - measure the search with all your questions.
//   npm run ts scripts/eval.ts                  measure, and compare with the saved numbers
//   npm run ts scripts/eval.ts save             measure, and save the numbers
//   npm run ts scripts/eval.ts data/other.pdf   use another document
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { textForEmbedding } from "../src/lib/chunk";
import { openDb } from "../src/lib/db";
import { hybridSearch, isRelevant, type HybridHit } from "../src/lib/hybrid";
import { keywordSearch } from "../src/lib/keyword";
import { loadFile } from "../src/lib/load-file";
import { average, diagnose, gotWorse, recall, reciprocalRank, type EvalCase } from "../src/lib/measure";
import { saveDocument } from "../src/lib/store";

const CASES: EvalCase[] = JSON.parse(readFileSync("data/eval-set.json", "utf8"));
const BASELINE = "data/eval-baseline.json";
const scope = { ownerId: "eval" };
const percent = (n: number) => `${Math.round(n * 100)}%`.padStart(5);

async function main() {
  const args = process.argv.slice(2);
  const files = args.filter((arg) => arg !== "save");
  const db = await openDb(); // in memory, so every run starts clean
  const texts: string[] = [];
  for (const file of files.length > 0 ? files : ["data/acme-handbook.pdf"]) {
    const chunks = await loadFile(file);
    texts.push(...chunks.map(textForEmbedding));
    await saveDocument(db, scope.ownerId, chunks[0].source, chunks);
  }

  // 1. Check the questions first. A wrong label gives a wrong number.
  for (const { id, needs } of CASES) {
    for (const need of needs) if (recall(texts, [need]) === 0) console.log(`CHECK ${id}: "${need}" is in no chunk`);
  }

  // 2. Search with every question, in three ways.
  const answered = CASES.filter((c) => c.needs.length > 0);
  const places = new Map<string, HybridHit[]>();
  const results = { meaning: [] as string[][], words: [] as string[][], both: [] as string[][] };
  for (const { id, question } of CASES) places.set(id, await hybridSearch(db, scope, question, 1000));
  for (const { id, question } of answered) {
    const both = places.get(id)!;
    const documents = both.map((hit) => ({ id: hit.id, text: textForEmbedding(hit) }));
    const textOf = new Map(documents.map((doc) => [doc.id, doc.text]));
    results.both.push(documents.map((doc) => doc.text));
    results.meaning.push([...both].sort((a, b) => b.score - a.score).map((hit) => textOf.get(hit.id)!));
    results.words.push(keywordSearch(question, documents).map((hit) => textOf.get(hit.id)!));
  }
  await db.close();

  console.log(`${texts.length} chunks, ${CASES.length} questions, ${answered.length} of them with an answer\n`);
  console.log("search    recall@1  recall@3  average 1/place");
  for (const [name, lists] of Object.entries(results)) {
    const at = (k: number) => percent(average(lists.map((list, i) => recall(list.slice(0, k), answered[i].needs))));
    const mrr = average(lists.map((list, i) => reciprocalRank(list, answered[i].needs)));
    console.log(`${name.padEnd(10)}${at(1).padStart(8)}${at(3).padStart(10)}${mrr.toFixed(2).padStart(17)}`);
  }

  // 3. What reaches the model after the gate? This is what decides the answer.
  const prompt = (c: EvalCase) => places.get(c.id)!.filter(isRelevant).slice(0, 3).map(textForEmbedding);
  const reached = (cases: EvalCase[]) => average(cases.map((c) => recall(prompt(c), c.needs)));
  const refused = (cases: EvalCase[]) => average(cases.map((c) => (prompt(c).length === 0 ? 1 : 0)));

  console.log("\nkind of question      result");
  for (const kind of new Set(CASES.map((c) => c.kind))) {
    const cases = CASES.filter((c) => c.kind === kind);
    const hasAnswer = cases[0].needs.length > 0;
    const result = hasAnswer ? `${percent(reached(cases))} reached the prompt` : `${percent(refused(cases))} refused by the gate`;
    console.log(`${kind.padEnd(14)}${String(cases.length).padStart(3)}  ${result}`);
  }

  console.log("\nFAILURES");
  for (const c of answered) {
    for (const need of c.needs.filter((text) => recall(prompt(c), [text]) === 0)) {
      console.log(`${c.id} ${c.question}\n    ${diagnose(places.get(c.id)!, need, isRelevant)}`);
    }
  }

  // 4. Compare with last time.
  const now = {
    recallAt3: average(results.both.map((list, i) => recall(list.slice(0, 3), answered[i].needs))),
    reachedPrompt: reached(answered),
    refused: refused(CASES.filter((c) => c.needs.length === 0)),
  };
  console.log(`\n${Object.entries(now).map(([name, n]) => `${name} ${n.toFixed(2)}`).join("   ")}`);
  if (args.includes("save")) {
    writeFileSync(BASELINE, JSON.stringify(now, null, 2));
    console.log("Saved as the baseline.");
  } else if (existsSync(BASELINE)) {
    const worse = gotWorse(now, JSON.parse(readFileSync(BASELINE, "utf8")));
    console.log(worse.length > 0 ? `WORSE THAN THE BASELINE: ${worse.join(", ")}` : "Not worse than the baseline.");
    if (worse.length > 0) process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
