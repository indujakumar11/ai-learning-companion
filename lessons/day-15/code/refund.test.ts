// tests/refund.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Order } from "../src/lib/orders";
import { refundCheck } from "../src/lib/refund-rules";
import { supportTools } from "../src/lib/support-tools";
import { runTool } from "../src/lib/tools";

const order = (change: Partial<Order>): Order => ({ id: "A1", customerId: "asha", plan: "monthly", chargedOn: "2026-12-01", status: "paid", ...change });

test("the last allowed day counts, the next one doesn't", () => {
  assert.equal(refundCheck(order({}), "2026-12-08").allowed, true); // day 7
  assert.equal(refundCheck(order({}), "2026-12-09").allowed, false); // day 8
  assert.equal(refundCheck(order({ plan: "annual" }), "2026-12-31").allowed, true); // day 30
  assert.equal(refundCheck(order({ status: "refunded" }), "2026-12-02").allowed, false);
});

test("the tool checks the owner too", async () => {
  const tools = supportTools("asha");
  assert.match((await runTool(tools, "check_refund", { orderId: "A1001" })).text, /"allowed":true/);
  assert.match((await runTool(tools, "check_refund", { orderId: "A1002" })).text, /"allowed":false/);
  assert.match((await runTool(tools, "check_refund", { orderId: "A1003" })).text, /"found":false/);
});
