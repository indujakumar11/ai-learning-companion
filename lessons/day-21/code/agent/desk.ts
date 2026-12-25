// src/lib/desk.ts - the one list of refund requests. In a real app, this is a database table.
import "server-only";
import { Approvals } from "./approvals";
import { findOrder } from "./orders";
import { refundCheck } from "./refund-rules";
import { today } from "./support-tools";

const store = globalThis as { __approvals?: Approvals }; // survives a reload while you develop

export const approvals = (store.__approvals ??= new Approvals({
  recheck: ({ customerId, orderId }) => {
    const order = findOrder(customerId, orderId);
    if (!order) return "the order doesn't exist";
    const { allowed, reason } = refundCheck(order, today());
    return allowed ? null : reason;
  },
  refund: async ({ customerId, orderId }) => {
    findOrder(customerId, orderId)!.status = "refunded"; // a real app would call the payment service here
  },
}));
