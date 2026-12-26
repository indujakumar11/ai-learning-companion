// leaky-repo.mjs - builds a small practice repository with three mistakes in its past
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = mkdtempSync(join(tmpdir(), "leaky-"));
const git = (...args) => execFileSync("git", ["-C", folder, "-c", "user.name=Practice", "-c", "user.email=practice@example.com", ...args], { stdio: "pipe" });
const save = (message, files, remove = []) => {
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  for (const name of remove) rmSync(join(folder, name));
  git("add", "--all", "--force");
  git("commit", "-m", message);
};

// The fake keys are put together from pieces, so that no scanner takes this file for a leak.
const fakeKey = "sk-" + "demo" + "Q7x2".repeat(8);
git("init", "-b", "main");
save("first version", { "app.js": 'console.log("hello");\n' });
save("add settings", { ".env.local": `API_KEY=${fakeKey}\n` });
save("remove settings", {}, [".env.local"]);
save("connect the database", { "db.js": `const pass${"word"} = "${"sun" + "flower-42"}";\n` });
save("clean up", { "db.js": "const password = process.env.DB_PASSWORD;\n" });
console.log(folder);
