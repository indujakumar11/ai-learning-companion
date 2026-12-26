// check-readme.mjs - finds what is missing in a README. It can't know whether the text is true.
// node check-readme.mjs C:\path\to\project
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SECTIONS = ["what it does", "how to run", "how it works", "tests", "limits"];
const folder = process.argv[2] ?? ".";
const problems = [];

const readme = existsSync(join(folder, "README.md")) ? readFileSync(join(folder, "README.md"), "utf8") : "";
const text = readme.replace(/```[\s\S]*?```/g, ""); // a "# comment" inside a code block is no heading
const headings = [...text.matchAll(/^#{1,3}\s+(.+)$/gm)].map((match) => match[1].toLowerCase());

for (const section of SECTIONS) if (!headings.some((heading) => heading.includes(section))) problems.push(`Section is missing: ${section}`);
if (!readme.includes("```")) problems.push("No code block. Show the commands.");
if (/create-next-app/.test(readme)) problems.push("This still contains the text of the Next.js template.");

// Every "npm run x" must really exist.
const scripts = JSON.parse(readFileSync(join(folder, "package.json"), "utf8")).scripts ?? {};
for (const name of new Set([...readme.matchAll(/npm run ([\w:-]+)/g)].map((match) => match[1]))) {
  if (!scripts[name]) problems.push(`"npm run ${name}" is in the README, but not in package.json.`);
}
if (/\.env\.example/.test(readme) && !existsSync(join(folder, ".env.example"))) problems.push("The README names .env.example, but the file does not exist.");

for (const problem of problems) console.log(`- ${problem}`);
console.log(problems.length === 0 ? "The form is fine. Is every sentence true?" : `${problems.length} things to repair.`);
process.exitCode = problems.length > 0 ? 1 : 0;
