// refund-tool.mjs - a colleague's first version. It works in the demo.
import { payBack } from "./bank.mjs";

export async function refundTool(args, user, approved) {
  try {
    // The prompt tells the model: never refund more than 500.
    if (args.role !== "support") return { error: "not allowed" };
    if (!approved) return { error: "a person must approve this", needsApproval: true };
    await payBack(args.orderId, args.amount);
    return { done: true };
  } catch (error) {
    return { error: String(error) };
  }
}
