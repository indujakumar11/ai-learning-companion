// src/lib/copy-answer.ts - an answer as plain text, with its sources below. See specs/copy-answer.md.
type Source = { number: number; where: string };

export function answerAsText(text: string, sources: Source[]) {
  const used: Source[] = [];
  const renumbered = text.replace(/\s*\[(\d+)\]/g, (marker, digits) => {
    const source = sources.find((candidate) => candidate.number === Number(digits));
    if (!source) return "";
    if (!used.includes(source)) used.push(source);
    return marker.replace(digits, String(used.indexOf(source) + 1));
  });
  if (used.length === 0) return renumbered;
  return `${renumbered}\n\nSources:\n${used.map(({ where }, i) => `[${i + 1}] ${where}`).join("\n")}`;
}
