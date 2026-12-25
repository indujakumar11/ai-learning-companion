export function answerAsText(text: string, sources: any[]) {
  console.log("copying answer:", text);
  // Only keep the sources that are used in the text
  const used = sources.filter((s) => text.includes(`[${s.number}]`));
  if (used.length === 0) return text;

  let result = text;
  used.forEach((s, i) => {
    result = result.replaceAll(`[${s.number}]`, `[${i + 1}]`);
  });
  return `${result}\n\nSources:\n${used.map((s, i) => `[${i + 1}] ${s.where}`).join("\n")}`;
}
