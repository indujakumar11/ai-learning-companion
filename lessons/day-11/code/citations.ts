// src/lib/citations.ts - are the [1] [2] in an answer real?
import { NO_ANSWER } from "./prompt";

export function checkCitations(answer: string, sourceCount: number) {
  const numbers = [...new Set([...answer.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1])))];
  const exists = (n: number) => n >= 1 && n <= sourceCount;

  // Models write "5 days [1]." and also "5 days. [1]", so never split between a full stop and its [1].
  const sentences = answer.split(/(?<=[.!?](?:\s*\[\d+\])*)\s+(?!\[)/).filter(Boolean);
  const refused = answer.trim() === NO_ANSWER;

  return {
    cited: numbers.filter(exists),
    invented: numbers.filter((n) => !exists(n)),
    uncited: refused ? [] : sentences.filter((sentence) => !/\[\d+\]/.test(sentence)),
  };
}

/** Never show a made-up number to a reader. */
export function removeInvented(answer: string, invented: number[]) {
  return answer.replace(/\s*\[(\d+)\]/g, (marker, n) => (invented.includes(Number(n)) ? "" : marker));
}
