// refund-tool.mjs - every rule is in the code
import { payBack } from "./bank.mjs";

const MAX = 500;
const used = new Set(); // in a real app: a table with a unique column

export async function refundTool(args, user, approval) {
  const { orderId, amount } = args;
  if (!/^[A-Z]\d{3}$/.test(orderId) || !Number.isInteger(amount) || amount < 1 || amount > MAX) return { error: "invalid arguments" };
  if (user.role !== "support") return { error: "not allowed" };
  if (!approval || approval.orderId !== orderId || approval.amount !== amount) {
    return { error: "a person must approve exactly this", needsApproval: true };
  }
  if (used.has(approval.id)) return { error: "this approval was already used" };
  used.add(approval.id); // before the payment, so that a second call can't slip in
  try {
    await payBack(orderId, amount);
    return { done: true };
  } catch (error) {
    console.error("refund failed", approval.id, error); // for us, not for the model
    return { error: "the refund could not be confirmed, a person must check it" };
  }
}
