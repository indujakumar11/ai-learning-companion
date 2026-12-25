// scripts/bisect-practice.mjs - makes a small practice repository with six commits. One of them breaks the code.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = mkdtempSync(join(tmpdir(), "bisect-practice-"));
const git = (...args) => execFileSync("git", args, { cwd: folder, stdio: "ignore" });
const commit = (message, files) => {
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  git("add", ".");
  git("-c", "user.name=Practice", "-c", "user.email=practice@example.com", "commit", "-q", "-m", message);
};
const code = (start, extra = "") => `${extra}export function page(items, number, size) {
  const start = ${start};
  return items.slice(start, start + size);
}
`;

git("init", "-q", "-b", "main");
git("config", "core.autocrlf", "false");
commit("add page() and its check", {
  "page.mjs": code("(number - 1) * size"),
  "check.mjs": `import assert from "node:assert/strict";
import { page } from "./page.mjs";
assert.deepEqual(page(["a", "b", "c", "d"], 1, 2), ["a", "b"]);
console.log("page 1 is correct");
`,
});
commit("add a README", { "README.md": "# Practice\n" });
commit("explain page()", { "page.mjs": code("(number - 1) * size", "// Pages start at 1.\n") });
commit("small cleanup", { "page.mjs": code("number * size", "// Pages start at 1.\n") });
commit("add a list of ideas", { "ideas.md": "- sort the items\n" });
commit("improve the README", { "README.md": "# Practice\n\nPages of a list.\n" });
console.log(folder);
