// temperature.ts - how temperature changes which word gets picked.
const words = ["Paris", "Lyon", "Rome", "banana"];
const scores = [5.0, 2.5, 2.0, 0.5]; // invented: higher means more likely

function toChances(values: number[], temperature: number): number[] {
  const powers = values.map((v) => Math.exp(v / temperature));
  const sum = powers.reduce((a, b) => a + b, 0);
  return powers.map((p) => p / sum);
}

for (const t of [0.2, 1, 2]) {
  const chances = toChances(scores, t);
  const line = words.map((w, i) => `${w} ${(chances[i] * 100).toFixed(0)}%`);
  console.log(`temperature ${t}: ${line.join(", ")}`);
}

export {};
