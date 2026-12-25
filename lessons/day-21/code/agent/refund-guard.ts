// src/lib/refund-guard.ts - rules around the refund tool, in code and not in the prompt.
import type { Guard, Step } from "./loop";

const orderOf = (input: unknown) => (input as { orderId?: unknown } | null)?.orderId;

/** Did an EARLIER turn check this same order, and was a refund allowed? */
function wasAllowed(step: Step, orderId: unknown) {
  return step.tool === "check_refund" && step.ok && orderOf(step.input) === orderId && JSON.parse(step.result).allowed === true;
}

export const refundGuard: Guard = (tool, input, earlier) => {
  if (tool !== "request_refund") return null;
  if (earlier.some((step) => step.tool === "request_refund" && step.ok)) return "a refund was already requested in this conversation.";
  if (!earlier.some((step) => wasAllowed(step, orderOf(input)))) return "call check_refund for this order first. Continue only if it says allowed.";
  return null;
};

/** Only a person can finish a refund, so a sentence that says it's finished is wrong. */
const DONE = /\b(?:was|been|is|have|i've|we've) (?:now |already |successfully )*refunded\b|\brefund (?:is |was |has been )?(?:done|complete|completed|processed|approved)\b/i;

export const claimsRefundIsDone = (answer: string) => DONE.test(answer);
