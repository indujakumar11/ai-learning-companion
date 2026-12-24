// scripts/smoke.mjs - use the running app as two people. Start it first with: npm run build, npm start
import { readFileSync } from "node:fs";

const APP = process.env.APP_URL ?? "http://localhost:3000";
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(ok ? "PASS" : "FAIL", name, ok ? "" : detail);
};

async function call(cookie, method, path, body, headers = { origin: APP }) {
  const response = await fetch(APP + path, { method, headers: { cookie, ...headers }, body });
  const set = response.headers.get("set-cookie") ?? "";
  return { status: response.status, data: await response.json().catch(() => ({})), cookie: set.split(";")[0], set };
}

const PASSWORD = "a long test password";
const auth = (action, email, password = PASSWORD) => call("", "POST", "/api/auth", JSON.stringify({ action, email, password }));
const ask = (cookie, question) => call(cookie, "POST", "/api/ask", JSON.stringify({ question }));
const pdf = (bytes, name) => {
  const form = new FormData();
  form.set("file", new File([bytes], name, { type: "application/pdf" }));
  return form;
};

const run = Date.now();
const asha = await auth("register", `asha-${run}@example.com`);
const ben = await auth("register", `ben-${run}@example.com`);
check("two people can register", asha.status === 201 && ben.status === 201, `${asha.status} ${ben.status}`);
check("the cookie is hidden from page code", /httponly/i.test(asha.set) && /samesite=lax/i.test(asha.set));

const wrong = await auth("login", `asha-${run}@example.com`, "the wrong password");
const nobody = await auth("login", `nobody-${run}@example.com`, "the wrong password");
check("a wrong password and an unknown email look the same", wrong.status === 401 && wrong.data.error === nobody.data.error);

check("without a login, nothing works", (await call("", "GET", "/api/docs")).status === 401 && (await ask("", "Hi")).status === 401);
const foreign = await call(asha.cookie, "POST", "/api/ask", "{}", { origin: "https://evil.example" });
check("another website is refused", foreign.status === 403, foreign.status);

const file = readFileSync("data/acme-handbook.pdf");
const uploaded = await call(asha.cookie, "POST", "/api/docs", pdf(file, "acme-handbook.pdf"));
check("a PDF can be uploaded", uploaded.status === 201, JSON.stringify(uploaded.data));
const notPdf = await call(asha.cookie, "POST", "/api/docs", pdf("hello", "fake.pdf"));
check("a file that only claims to be a PDF is refused", notPdf.status === 400, notPdf.status);

const answer = await ask(asha.cookie, "How long do reset links last?");
const cited = answer.data.sources?.find((source) => source.cited);
check("the answer cites the right page", cited?.where === "acme-handbook.pdf, page 2", JSON.stringify(answer.data));
const unknown = await ask(asha.cookie, "What is the capital of France?");
check("no useful text means no answer and no sources", unknown.data.text?.startsWith("I don't know") && unknown.data.sources.length === 0);

const benDocs = await call(ben.cookie, "GET", "/api/docs");
const benAnswer = await ask(ben.cookie, "How long do reset links last?");
check("Ben cannot see or search Asha's document", benDocs.data.docs.length === 0 && benAnswer.data.sources.length === 0);
const benDelete = await call(ben.cookie, "DELETE", "/api/docs?source=acme-handbook.pdf");
check("Ben cannot delete it either, and learns nothing", benDelete.status === 404, benDelete.status);

await call(asha.cookie, "DELETE", "/api/auth");
check("after logging out, the old cookie is useless", (await call(asha.cookie, "GET", "/api/docs")).status === 401);

console.log(failed ? `${failed} checks failed.` : "All smoke checks passed.");
process.exitCode = failed ? 1 : 0;
