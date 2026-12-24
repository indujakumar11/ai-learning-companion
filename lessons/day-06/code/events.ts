// src/lib/events.ts - the messages our server sends while it is streaming.
export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "done"; tokensIn: number; tokensOut: number; cutOff: boolean }
  | { type: "error"; message: string };

export const encodeEvent = (event: ChatEvent) => `${JSON.stringify(event)}\n`;
