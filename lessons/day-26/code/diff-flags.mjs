// diff-flags.mjs - shows lines in a change that a person should look at
// git diff | node diff-flags.mjs     or: node diff-flags.mjs change.diff
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const isTest = (file) => /(^|\/)tests?\/|\.(test|spec)\.[tj]sx?$/.test(file);
const ASSERT = /\b(assert|expect)\b/;
const RULES = [
  ["possible key", /\bsk-[\w-]{20,}|PRIVATE KEY-----|(password|secret|token|api[_-]?key)["']?\s*[:=]\s*["'][^"']{8,}["']/i],
  ["test switched off", /\.(only|skip)\s*\(/],
  ["check switched off", /eslint-disable|@ts-(ignore|nocheck|expect-error)/],
  ["type any", /:\s*any\b|\bas any\b|<any>/],
  ["debug output", /\bconsole\.log\(/, (file) => !isTest(file)],
  ["unfinished", /\b(TODO|FIXME)\b/],
  ["runs text as code or HTML", /\beval\s*\(|new Function\s*\(|dangerouslySetInnerHTML/],
  ["new or changed package", /^\s*"[@\w./-]+"\s*:\s*"[\^~]?\d/, (file) => file.endsWith("package.json")],
];

export function flags(diff) {
  const found = [];
  const asserts = {};
  let file = "", line = 0, size = 0;
  for (const raw of diff.split(/\r?\n/)) {
    if (raw.startsWith("+++ ")) { file = raw.slice(4).replace(/^b\//, ""); continue; }
    if (raw.startsWith("--- ")) continue;
    const place = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (place) { line = Number(place[1]); continue; }
    if (raw.startsWith("+")) {
      for (const [what, pattern, where = () => true] of RULES) if (pattern.test(raw.slice(1)) && where(file)) found.push(`${file}:${line}  ${what}`);
    }
    if (/^[+-]/.test(raw)) {
      size++;
      if (isTest(file) && ASSERT.test(raw)) asserts[file] = (asserts[file] ?? 0) + (raw[0] === "+" ? 1 : -1);
    }
    if (/^[+ ]/.test(raw)) line++;
  }
  for (const [name, change] of Object.entries(asserts)) if (change < 0) found.push(`${name}  ${-change} fewer checks than before`);
  if (size > 400) found.push(`${size} changed lines: too many to review well`);
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const found = flags(readFileSync(process.argv[2] ?? 0, "utf8"));
  console.log(found.join("\n") || "Nothing noticed. That does not mean the change is right.");
}
