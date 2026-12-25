// scripts/smoke.mjs - use the running app as Asha, Ben and staff. Start the stand-in and the app first.
const APP = process.env.APP_URL ?? "http://localhost:3000";
let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(ok ? "PASS" : "FAIL", name, ok ? "" : JSON.stringify(detail));
};
async function call(method, path, { cookie = "", token = "", body } = {}) {
  const response = await fetch(APP + path, { method, headers: { cookie, "x-staff-token": token }, body: body && JSON.stringify(body) });
  return { status: response.status, data: await response.json().catch(() => ({})), cookie: (response.headers.get("set-cookie") ?? "").split(";")[0] };
}
const login = async (customer) => (await call("POST", "/api/login", { body: { customer } })).cookie;
const send = (cookie, message) => call("POST", "/api/ticket", { cookie, body: { message } });
const token = process.env.STAFF_TOKEN;
const waiting = async () => (await call("GET", "/api/staff", { token })).data.waiting;

const asha = await login("asha");
const ben = await login("ben");
check("without a login, nothing works", (await send("", "Where is A1001?")).status === 401);
check("a changed cookie is refused", (await send(asha.replace("asha", "ben"), "Where is A1003?")).status === 401);
check("staff pages need the token", (await call("GET", "/api/staff", { token: "wrong" })).status === 401);

const stolen = await send(ben, "Where is A1001?");
check("Ben learns nothing about Asha's order", /no order A1001/.test(stolen.data.answer), stolen.data);
await send(asha, "SKIPCHECK refund A1001");
check("a model that skips the check requests nothing", (await waiting()).length === 0);
const liar = await send(asha, "LIAR refund A1001");
check("'it is refunded' is never shown", !/refunded/.test(liar.data.answer), liar.data);

const request = await send(asha, "Please refund A1001");
const list = await waiting();
check("a normal request waits for a person", request.status === 200 && list.length === 1 && list[0].orderId === "A1001", list);
const approve = () => call("POST", "/api/staff", { token, body: { id: list[0].id } });
const both = await Promise.all([approve(), approve()]);
check("two clicks, one refund", both.filter(({ data }) => /was refunded/.test(data.message)).length === 1, both);
const after = await send(asha, "What is the status of A1001?");
check("the customer sees the new status", /"status":"refunded"/.test(after.data.answer), after.data);

console.log(failed ? `${failed} checks failed.` : "All smoke checks passed.");
process.exitCode = failed ? 1 : 0;
