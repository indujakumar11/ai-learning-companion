// tests/approvals.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Approvals } from "../src/lib/approvals";

function setup(problem: string | null = null, crash = false) {
  const refunded: string[] = [];
  const approvals = new Approvals({
    recheck: async () => problem,
    refund: async ({ orderId }) => {
      if (crash) throw new Error("bank said: account 1234");
      refunded.push(orderId);
    },
  });
  return { approvals, refunded };
}

test("a proposal alone refunds nothing, and asking twice makes one", () => {
  const { approvals, refunded } = setup();
  assert.equal(approvals.propose("asha", "A1001"), approvals.propose("asha", "A1001"));
  assert.equal(approvals.waiting().length, 1);
  assert.deepEqual(refunded, []);
});

test("two people press the button at the same moment: one refund", async () => {
  const { approvals, refunded } = setup();
  const { id } = approvals.propose("asha", "A1001");
  const answers = await Promise.all([approvals.approve(id, "kim"), approvals.approve(id, "lee")]);
  assert.deepEqual(refunded, ["A1001"]);
  assert.match(answers[1], /Nothing was done/);
});

test("the rules are checked again when someone approves", async () => {
  const { approvals, refunded } = setup("already refunded");
  const { id } = approvals.propose("asha", "A1001");
  assert.match(await approvals.approve(id, "kim"), /already refunded/);
  assert.deepEqual(refunded, []);
});

test("a failure says nothing private and can't be repeated by accident", async (t) => {
  t.mock.method(console, "error", () => {});
  const { approvals } = setup(null, true);
  const { id } = approvals.propose("asha", "A1001");
  assert.ok(!(await approvals.approve(id, "kim")).includes("1234"));
  assert.match(await approvals.approve(id, "kim"), /already failed/);
});
