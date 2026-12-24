// prompt-kit.ts - build a prompt from labelled parts.
export function escapeForTag(text: string) {
  return text.replaceAll("<", "‹").replaceAll(">", "›");
}

export function tag(name: string, content: string) {
  return `<${name}>\n${content}\n</${name}>`;
}

type Example = { input: string; output: string };
type Parts = { task: string; rules?: string[]; examples?: Example[]; userInput: string };

export function buildPrompt({ task, rules = [], examples = [], userInput }: Parts) {
  const parts = [tag("task", task)];
  if (rules.length > 0) {
    parts.push(tag("rules", rules.map((rule) => `- ${rule}`).join("\n")));
  }
  if (examples.length > 0) {
    const list = examples.map((e) => tag("example", `${tag("input", e.input)}\n${tag("output", e.output)}`));
    parts.push(tag("examples", list.join("\n")));
  }
  parts.push(tag("user_input", escapeForTag(userInput)));
  return parts.join("\n\n");
}
