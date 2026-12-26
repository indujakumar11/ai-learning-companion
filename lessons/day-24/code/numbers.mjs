// numbers.mjs - work it out on paper first, then run it
const cases = [
  { question: "refund window", right: ["c1"], found: ["c1", "c4", "c2"] },
  { question: "receipt needed", right: ["c2"], found: ["c4", "c2", "c1"] },
  { question: "shipping fee", right: ["c3", "c5"], found: ["c3", "c9", "c8"] },
  { question: "gift cards", right: ["c7"], found: ["c1", "c2", "c3"] },
];
const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;

const recall = ({ right, found }, k) => right.filter((id) => found.slice(0, k).includes(id)).length / right.length;
const firstHit = ({ right, found }) => {
  const place = found.findIndex((id) => right.includes(id));
  return place === -1 ? 0 : 1 / (place + 1);
};
console.log("recall@1:", average(cases.map((c) => recall(c, 1))));
console.log("recall@3:", average(cases.map((c) => recall(c, 3))));
console.log("MRR:     ", average(cases.map(firstHit)));

function fuse(lists, k = 60) {
  const points = {};
  for (const list of lists) list.forEach((id, i) => { points[id] = (points[id] ?? 0) + 1 / (k + i + 1); });
  return Object.entries(points).sort((a, b) => b[1] - a[1]);
}
const byWords = ["error-codes", "refunds", "faq"];
const byMeaning = ["refunds", "policy", "error-codes"];
for (const [id, score] of fuse([byWords, byMeaning])) console.log(id.padEnd(12), score.toFixed(5));
