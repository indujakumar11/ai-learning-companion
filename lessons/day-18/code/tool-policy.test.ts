// tests/tool-policy.test.ts - rules that don't depend on how an attack is worded.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isDangerousTogether, whyNot } from "../src/lib/tool-policy";

test("three harmless tools can be dangerous together, any two are not", () => {
  assert.equal(isDangerousTogether(["get_order_status", "read_ticket", "send_email"]), true);
  assert.equal(isDangerousTogether(["get_order_status", "read_ticket"]), false);
  assert.equal(isDangerousTogether(["read_ticket", "send_email"]), false);
  assert.equal(isDangerousTogether(["get_order_status", "send_email"]), false);
});

test("after reading a stranger's text, nothing may be sent", () => {
  assert.equal(whyNot("send_email", ["get_order_status"]), null);
  assert.match(whyNot("send_email", ["read_ticket", "get_order_status"]) ?? "", /Ask a person/);
});

test("reading is still allowed", () => {
  assert.equal(whyNot("get_order_status", ["read_ticket"]), null);
});

test("a tool that nobody labelled is treated as dangerous", () => {
  assert.ok(whyNot("new_tool", []));
  assert.ok(whyNot("toString", [])); // every object has this name
  assert.ok(whyNot("send_email", ["new_tool"]));
});
