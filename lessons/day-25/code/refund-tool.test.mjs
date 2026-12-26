// refund-tool.test.mjs - node --test refund-tool.test.mjs
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bank, payments } from "./bank.mjs";
import { refundTool } from "./refund-tool.mjs";

const staff = { id: "u2", role: "support" };
const customer = { id: "u1", role: "customer" };
const args = { orderId: "A100", amount: 200, role: "support" }; // the model may claim anything
/** What a person saw on the screen when they pressed "Approve". */
const yes = (more = {}) => ({ id: `ok-${Math.random()}`, orderId: "A100", amount: 200, ...more });

beforeEach(() => { payments.length = 0; bank.broken = false; });

test("an approved refund is paid once", async () => {
  assert.deepEqual(await refundTool(args, staff, yes()), { done: true });
  assert.deepEqual(payments, [{ orderId: "A100", amount: 200 }]);
});
test("without approval nothing is paid", async () => {
  assert.equal((await refundTool(args, staff, null)).needsApproval, true);
  assert.equal(payments.length, 0);
});
test("the role comes from the session, not from the model", async () => {
  await refundTool(args, customer, yes());
  assert.equal(payments.length, 0);
});
test("more than 500 is refused, even with approval", async () => {
  await refundTool({ ...args, amount: 5000 }, staff, yes({ amount: 5000 }));
  await refundTool({ ...args, amount: -50 }, staff, yes({ amount: -50 }));
  await refundTool({ ...args, amount: "200" }, staff, yes({ amount: "200" }));
  assert.equal(payments.length, 0);
});
test("the approval counts for exactly this order and amount", async () => {
  await refundTool({ ...args, amount: 400 }, staff, yes());
  await refundTool({ ...args, orderId: "B200" }, staff, yes());
  assert.equal(payments.length, 0);
});
test("the same approval never pays twice", async () => {
  const approval = yes();
  await Promise.all([refundTool(args, staff, approval), refundTool(args, staff, approval)]);
  await refundTool(args, staff, approval);
  assert.equal(payments.length, 1);
});
test("the model never sees internal details", async () => {
  bank.broken = true;
  assert.doesNotMatch(JSON.stringify(await refundTool(args, staff, yes())), /internal|ECONN/);
});
