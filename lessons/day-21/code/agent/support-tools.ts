// src/lib/support-tools.ts - the tools for one customer. New: request_refund.
import { z } from "zod";
import type { Approvals } from "./approvals";
import { findOrder } from "./orders";
import { refundCheck } from "./refund-rules";
import { defineTool, type Tool } from "./tools";

const OrderInput = z.strictObject({
  orderId: z.string().regex(/^A\d{4}$/, "must look like A1001").describe("The order number, such as A1001"),
});

export const today = () => new Date().toISOString().slice(0, 10);

/** customerId comes from the server. Without a list of approvals, there is no tool to request a refund. */
export function supportTools(customerId: string, approvals?: Approvals): Tool[] {
  const notFound = (orderId: string) => ({ found: false, message: `This customer has no order ${orderId}.` });
  const reading = [
    defineTool({
      name: "get_order_status",
      description:
        "Look up one order of the current customer. Returns the plan, the date of the charge and the status. " +
        "Use it when the customer mentions an order number. Don't use it to decide about refunds: use check_refund. " +
        "It only reads and changes nothing.",
      schema: OrderInput,
      run: ({ orderId }) => {
        const order = findOrder(customerId, orderId);
        if (!order) return notFound(orderId);
        return { found: true, orderId, plan: order.plan, chargedOn: order.chargedOn, status: order.status };
      },
    }),
    defineTool({
      name: "check_refund",
      description:
        "Check whether an order can be refunded, and why. Use it when the customer asks for a refund or their money back. " +
        "It only checks. It does not refund anything.",
      schema: OrderInput,
      run: ({ orderId }) => {
        const order = findOrder(customerId, orderId);
        return order ? { found: true, orderId, ...refundCheck(order, today()) } : notFound(orderId);
      },
    }),
  ];
  if (!approvals) return reading;

  return [
    ...reading,
    defineTool({
      name: "request_refund",
      description:
        "Ask a member of staff to refund an order. Use it only after check_refund said that a refund is allowed. " +
        "It refunds nothing. Afterwards, tell the customer that the refund was requested and that a person will decide.",
      schema: OrderInput,
      run: ({ orderId }) => {
        if (!findOrder(customerId, orderId)) return notFound(orderId);
        return { requested: true, requestNumber: approvals.propose(customerId, orderId).id, message: "Requested. A person decides. Not refunded yet." };
      },
    }),
  ];
}
