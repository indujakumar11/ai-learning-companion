// src/lib/orders.ts - a pretend database. In a real app, this is an SQL query with WHERE customer_id = $1.
export type Order = { id: string; customerId: string; plan: "monthly" | "annual"; chargedOn: string; status: "paid" | "refunded" };

/** Dates move with today, so the examples stay true. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const ORDERS: Order[] = [
  { id: "A1001", customerId: "asha", plan: "monthly", chargedOn: daysAgo(3), status: "paid" },
  { id: "A1002", customerId: "asha", plan: "monthly", chargedOn: daysAgo(33), status: "paid" },
  { id: "A1003", customerId: "ben", plan: "annual", chargedOn: daysAgo(15), status: "paid" },
];

export const findOrder = (customerId: string, id: string) =>
  ORDERS.find((order) => order.id === id && order.customerId === customerId);
