// src/lib/answer.ts - question in, checked answer out.
import { checkCitations, removeInvented } from "./citations";
import { buildPrompt, NO_ANSWER, RULES, type Source } from "./prompt";
import type { SearchHit } from "./store";

type Tools<Hit extends SearchHit> = {
  search: (question: string) => Promise<Hit[]>;
  isRelevant: (hit: Hit) => boolean;
  ask: (system: string, user: string) => Promise<string>;
};

export type Answer = {
  text: string;
  sources: (Source & { cited: boolean })[];
  askedModel: boolean;
  warnings: string[]; // for your logs, not for the reader
};

const MAX_SOURCES = 3;

export async function answerQuestion<Hit extends SearchHit>(question: string, tools: Tools<Hit>): Promise<Answer> {
  const hits = (await tools.search(question)).filter(tools.isRelevant).slice(0, MAX_SOURCES);

  // The gate: nothing useful was found, so don't give the model a chance to guess.
  if (hits.length === 0) return { text: NO_ANSWER, sources: [], askedModel: false, warnings: [] };

  const sources = hits.map(({ source, headings, page, text }, i) => ({ number: i + 1, source, headings, page, text }));
  const reply = await tools.ask(RULES, buildPrompt(question, sources));

  const { cited, invented, uncited } = checkCitations(reply, sources.length);
  const warnings: string[] = [];
  if (invented.length > 0) warnings.push(`invented sources: ${invented.join(", ")}`);
  if (uncited.length > 0) warnings.push(`sentences without a source: ${uncited.length}`);

  return {
    text: removeInvented(reply, invented),
    sources: sources.map((source) => ({ ...source, cited: cited.includes(source.number) })),
    askedModel: true,
    warnings,
  };
}
