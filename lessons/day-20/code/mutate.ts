// scripts/mutate.ts - break the code in small ways, and see whether the tests notice.
// Usage: npm run ts scripts/mutate.ts src/lib/rate-limit.ts tests/rate-limit.test.ts
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [file, testFile] = process.argv.slice(2);
const WORK = ".mutants"; // copies only, so your own files are never touched

const CHANGES: [RegExp, string][] = [
  [/>=/g, ">"],
  [/<=/g, "<"],
  [/ < /g, " <= "],
  [/ > /g, " >= "],
  [/===/g, "!=="],
  [/&&/g, "||"],
  [/\|\|/g, "&&"],
  [/ \+ /g, " - "],
  [/ - /g, " + "],
  [/ \* /g, " / "],
  [/\btrue\b/g, "false"],
  [/\bfalse\b/g, "true"],
  [/(?<!=)!(?=[a-z(])/g, ""], // "!ready" becomes "ready"
];

type Mutant = { line: number; before: string; after: string; code: string };

function makeMutants(code: string): Mutant[] {
  const lines = code.split("\n");
  return lines.flatMap((before, i) => {
    if (/^\s*(\/\/|\/?\*|import )/.test(before)) return [];
    return CHANGES.flatMap(([find, replacement]) =>
      [...before.matchAll(find)].map((match) => {
        const after = before.slice(0, match.index) + replacement + before.slice(match.index + match[0].length);
        return { line: i + 1, before, after, code: lines.with(i, after).join("\n") };
      }),
    );
  });
}

/** True if the tests pass with this version of the file. Each version gets its own folder. */
async function testsPass(name: string, code: string) {
  const folder = join(WORK, name);
  mkdirSync(folder, { recursive: true });
  for (const part of ["src", "tests", "tsconfig.json"]) cpSync(part, join(folder, part), { recursive: true });
  writeFileSync(join(folder, file), code);
  const child = spawn(process.execPath, ["--import", "tsx", "--test", testFile], { cwd: folder, timeout: 30_000 });
  return new Promise<boolean>((resolve) => child.on("close", (exitCode) => resolve(exitCode === 0)));
}

async function main() {
  const code = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  if (!(await testsPass("original", code))) throw new Error("The tests must pass before you start.");

  const mutants = makeMutants(code);
  const survivors: Mutant[] = [];
  const queue = [...mutants.entries()];
  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (await testsPass(String(next[0]), next[1].code)) survivors.push(next[1]);
    }
  }
  await Promise.all([worker(), worker(), worker()]); // three at a time

  for (const { line, before, after } of survivors.sort((a, b) => a.line - b.line)) {
    console.log(`SURVIVED line ${line}\n  - ${before.trim()}\n  + ${after.trim()}`);
  }
  console.log(`${mutants.length} mutants, ${mutants.length - survivors.length} caught, ${survivors.length} survived`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => rmSync(WORK, { recursive: true, force: true }));
