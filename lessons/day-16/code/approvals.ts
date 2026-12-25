// src/lib/approvals.ts - the model may only propose. A person approves, and then it happens once.
export type Proposal = {
  id: number;
  customerId: string;
  orderId: string;
  status: "waiting" | "working" | "done" | "refused" | "failed";
  decidedBy?: string;
};

type Deps = {
  /** Is it still allowed NOW? Returns a reason to refuse, or null. */
  recheck: (proposal: Proposal) => string | null | Promise<string | null>;
  /** The real action. */
  refund: (proposal: Proposal) => Promise<void>;
};

export class Approvals {
  private items: Proposal[] = [];
  constructor(private readonly deps: Deps) {}

  /** The same request twice gives the same proposal. */
  propose(customerId: string, orderId: string): Proposal {
    const open = this.items.find((p) => p.customerId === customerId && p.orderId === orderId && (p.status === "waiting" || p.status === "working"));
    if (open) return open;
    const proposal: Proposal = { id: this.items.length + 1, customerId, orderId, status: "waiting" };
    this.items.push(proposal);
    return proposal;
  }

  waiting = () => this.items.filter((proposal) => proposal.status === "waiting");

  /** Returns what happened, in a sentence for the staff. */
  async approve(id: number, staffName: string): Promise<string> {
    const proposal = this.items.find((item) => item.id === id);
    if (!proposal) return "There is no such proposal.";
    if (proposal.status !== "waiting") return `Nothing was done: it is already ${proposal.status}.`;

    proposal.status = "working"; // before the first await, so a second click finds it taken
    proposal.decidedBy = staffName;
    try {
      const problem = await this.deps.recheck(proposal);
      if (problem) {
        proposal.status = "refused";
        return `Refused: ${problem}.`;
      }
      await this.deps.refund(proposal);
      proposal.status = "done";
      return `Order ${proposal.orderId} was refunded.`;
    } catch (error) {
      console.error("[approvals]", error);
      proposal.status = "failed"; // it may have worked halfway: a person must look before anyone tries again
      return "It failed. Check the payment system before you try again.";
    }
  }
}
