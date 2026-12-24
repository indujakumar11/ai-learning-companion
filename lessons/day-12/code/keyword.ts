// src/lib/keyword.ts - search by words, with the BM25 formula.
const SMALL_WORDS = new Set("a an and are as at be by can do does for how i if in is it my of on or that the this to was what when with you your".split(" "));

/** "ERR-4021 refunds" becomes err-4021, err, 4021, refund. */
export function words(text: string): string[] {
  const found: string[] = [];
  for (const whole of text.toLowerCase().match(/[a-z0-9]+(?:[-_.][a-z0-9]+)*/g) ?? []) {
    const parts = whole.split(/[-_.]/);
    if (parts.length > 1) found.push(whole); // keep the exact code as well as its parts
    for (const part of parts) if (!SMALL_WORDS.has(part)) found.push(part.replace(/(?<=[a-z]{3})(?<!s)s$/, ""));
  }
  return found;
}

/** What share of the question's words does this text contain? 1 = all of them. */
export function coverage(question: string, text: string) {
  const asked = [...new Set(words(question))];
  const present = new Set(words(text));
  return asked.length === 0 ? 0 : asked.filter((word) => present.has(word)).length / asked.length;
}

export function keywordSearch(question: string, documents: { id: string; text: string }[]) {
  const K1 = 1.2; // how quickly repeating a word stops helping
  const B = 0.75; // how much long texts are held back
  const prepared = documents.map(({ id, text }) => ({ id, words: words(text) }));
  const averageLength = prepared.reduce((sum, doc) => sum + doc.words.length, 0) / prepared.length;

  const scored = prepared.map((doc) => {
    let score = 0;
    for (const word of new Set(words(question))) {
      const times = doc.words.filter((other) => other === word).length;
      if (times === 0) continue;
      const containing = prepared.filter((other) => other.words.includes(word)).length;
      const rarity = Math.log(1 + (prepared.length - containing + 0.5) / (containing + 0.5));
      score += (rarity * times * (K1 + 1)) / (times + K1 * (1 - B + (B * doc.words.length) / averageLength));
    }
    return { id: doc.id, score };
  });
  return scored.filter((hit) => hit.score > 0).sort((a, b) => b.score - a.score);
}
