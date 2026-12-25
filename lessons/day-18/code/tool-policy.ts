// src/lib/tool-policy.ts - which tools are dangerous together? This file never reads any text.
export type Labels = {
  private: boolean; // can it return data that outsiders must not see?
  untrusted: boolean; // can it return text that a stranger wrote?
  outside: boolean; // can it send something out, or change the world?
};

const LABELS: Record<string, Labels> = {
  get_order_status: { private: true, untrusted: false, outside: false },
  check_refund: { private: true, untrusted: false, outside: false },
  read_ticket: { private: false, untrusted: true, outside: false },
  send_email: { private: false, untrusted: false, outside: true },
};
const UNKNOWN: Labels = { private: true, untrusted: true, outside: true }; // forgotten means dangerous

const labelsOf = (tool: string) => (Object.hasOwn(LABELS, tool) ? LABELS[tool] : UNKNOWN);

/** True if this set of tools can read secrets, read a stranger's text AND send something out. */
export function isDangerousTogether(tools: string[]) {
  return (["private", "untrusted", "outside"] as const).every((label) => tools.some((tool) => labelsOf(tool)[label]));
}

/** Returns a reason to refuse, or null. `others` are all other tools used in this run, also in this same turn. */
export function whyNot(tool: string, others: string[]): string | null {
  if (!labelsOf(tool).outside) return null;
  if (labelsOf(tool).untrusted || others.some((other) => labelsOf(other).untrusted)) {
    return "This run has read text from outside, so it may not send or change anything. Ask a person to do it.";
  }
  return null;
}
