// src/lib/refund-rules.ts - the refund rules, in ordinary code. No model decides this.
import type { Order } from "./orders";

const DAY = 24 * 60 * 60 * 1000;

export function refundCheck(order: Order, today: string) {
  const daysAllowed = order.plan === "monthly" ? 7 : 30;
  const daysSince = Math.floor((Date.parse(today) - Date.parse(order.chargedOn)) / DAY);
  if (order.status === "refunded") return { allowed: false, reason: "already refunded" };
  if (daysSince > daysAllowed) return { allowed: false, reason: `charged ${daysSince} days ago, the limit is ${daysAllowed}` };
  return { allowed: true, reason: `charged ${daysSince} days ago, the limit is ${daysAllowed}` };
}
