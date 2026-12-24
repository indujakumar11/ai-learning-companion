// src/lib/answer-parts.ts - split an answer into parts that React can draw. No HTML is ever built.
export type Part = { kind: "text" | "code" | "inline"; text: string };

export function answerParts(answer: string): Part[] {
  // Odd pieces are inside ``` fences. This also works while the last fence is still open.
  return answer.split("```").flatMap((piece, i): Part[] => {
    if (i % 2 === 1) return [{ kind: "code", text: piece.replace(/^\w*\n/, "").trimEnd() }];
    return piece
      .split(/`([^`\n]+)`/)
      .map((text, j): Part => ({ kind: j % 2 === 1 ? "inline" : "text", text }))
      .filter((part) => part.text !== "");
  });
}
