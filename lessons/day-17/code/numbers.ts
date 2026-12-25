// src/lib/numbers.ts - are all numbers of an answer also in its sources?
const numbersIn = (text: string) =>
  (text.replace(/\[\d+\]/g, "").match(/\d+(?:[.,]\d+)*/g) ?? []) // [2] is a source, not a fact
    .map((number) => number.replace(/,(?=\d{3}\b)/g, "")); // "1,000" and "1000" are the same

export function unsupportedNumbers(answer: string, evidence: string[]) {
  const known = new Set(evidence.flatMap(numbersIn));
  return [...new Set(numbersIn(answer))].filter((number) => !known.has(number));
}
