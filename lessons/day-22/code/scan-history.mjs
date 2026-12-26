// scan-history.mjs - looks for keys in EVERY commit, also in files that were deleted
// node scan-history.mjs C:\path\to\project
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const PATTERNS = [
  ["AI provider key", /\bsk-[A-Za-z0-9_-]{20,}/],
  ["GitHub token", /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ["AWS key id", /\bAKIA[0-9A-Z]{16}\b/],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["password or secret", /(password|passwd|secret|token|api[_-]?key)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i],
];
const isEnvFile = (file) => /(^|\/)\.env/.test(file) && !file.endsWith(".example");

const folder = process.argv[2] ?? ".";
const git = spawn("git", ["-C", folder, "-c", "core.quotepath=off", "log", "--all", "-p", "--unified=0", "--no-color", "--no-ext-diff", "--format=commit:%h"]);
git.stderr.pipe(process.stderr);
const finished = new Promise((done) => git.on("close", done)); // before reading, so that it is never missed

let commit = "", file = "", commits = 0;
const found = new Map();
const add = (what, shown) => {
  const key = `${what} in ${file}: ${shown}`;
  found.set(key, [...(found.get(key) ?? []), commit]);
};

for await (const line of createInterface({ input: git.stdout })) {
  if (line.startsWith("commit:")) { commit = line.slice(7); commits++; continue; }
  if (line.startsWith("+++ ")) {
    file = line.slice(4).replace(/^b\//, "");
    if (isEnvFile(file)) add("settings file", "should this be public?");
    continue;
  }
  if (!line.startsWith("+")) continue;
  for (const [what, pattern] of PATTERNS) {
    const match = line.match(pattern);
    if (match) add(what, `${match[0].slice(0, 6)}... (${match[0].length} characters)`); // never print the whole key
  }
}

if ((await finished) !== 0) process.exit(2);
for (const [text, where] of found) console.log(`${text}\n    commit ${where.join(", ")}`);
console.log(`${commits} commits read, ${found.size} places to look at.`);
process.exitCode = found.size > 0 ? 1 : 0;
