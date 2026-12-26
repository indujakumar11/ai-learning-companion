// kit.mjs - the parts without a screen, so they can be tested
import { existsSync, readFileSync } from "node:fs";

export const TOPICS = ["fundamentals", "rag", "agents", "ai-dev", "stories"];
export const MAX_SECONDS = 120;

const FOUR = ["one sentence", "why it matters", "my example", "where it breaks"];
const STAR = ["situation", "task", "action", "result"];
const EIGHT = ["questions", "numbers", "drawing", "data", "model", "tests", "cost and load", "risks and launch"];
export const partsOf = (topic) => (topic === "design" ? EIGHT : topic === "stories" ? STAR : FOUR);

/** One line is: course day | question | follow-up. Day 29 adds the topic it came from. */
export function parseQuestions(text, topic) {
  return text.split(/\r?\n/).filter((line) => line.trim()).map((line, i) => {
    const [day, question, followUp, from = topic] = line.split("|").map((part) => part.trim());
    if (!/^\d+$/.test(day) || !question || !followUp) throw new Error(`${topic}.txt, line ${i + 1}: use "day | question | follow-up"`);
    return { topic: from, day: Number(day), question, followUp };
  });
}

export function load(topic, folder = "questions") {
  const topics = topic === "all" ? TOPICS : [topic];
  return topics.flatMap((name) => parseQuestions(readFileSync(`${folder}/${name}.txt`, "utf8"), name));
}

/** Takes `count` different items, each one with the same chance. */
export function pick(list, count, random = Math.random) {
  const rest = [...list];
  const chosen = [];
  while (chosen.length < count && rest.length > 0) chosen.push(...rest.splice(Math.floor(random() * rest.length), 1));
  return chosen;
}

/** "124" with four parts means: part 3 was missing. */
export const missingParts = (typed, parts) => parts.filter((_, i) => !typed.includes(String(i + 1)));

export const isStumble = (entry) =>
  entry.missing.length > 0 || entry.note !== "" || (entry.topic !== "design" && entry.seconds > MAX_SECONDS);

export const readLog = (file = "log.json") => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : []);
