// src/lib/support-tools.ts - the tools for one customer.
import { z } from "zod";
import { findOrder } from "./orders";
import { defineTool, type Tool } from "./tools";

const OrderInput = z.strictObject({
  orderId: z.string().regex(/^A\d{4}$/, "must look like A1001").describe("The order number, such as A1001"),
});

/** customerId comes from the login. The model can't choose it. */
export function supportTools(customerId: string): Tool[] {
  return [
    defineTool({
      name: "get_order_status",
      description:
        "Look up one order of the current customer. Returns the plan, the date of the charge and the status. " +
        "Use it when the customer mentions an order number. It only reads and changes nothing.",
      schema: OrderInput,
      run: ({ orderId }) => {
        const order = findOrder(customerId, orderId);
        if (!order) return { found: false, message: `This customer has no order ${orderId}.` };
        return { found: true, orderId, plan: order.plan, chargedOn: order.chargedOn, status: order.status };
      },
    }),
  ];
}
