---
minutes: 170
goal: Thirty test questions, a saved baseline, three explained failures, and one fix that you can prove.
---

## Start with ten questions

Save these ten questions:

```json title="data/eval-set.json" src="code/eval-set.json"
```

Then the script that runs them:

```ts title="scripts/eval.ts" src="code/eval.ts"
```

It works in four parts:

- **Check the questions.** If the words in `needs` are in no chunk, it says so. A wrong label gives a wrong number.
- **Search in three ways:** by meaning, by words, and both.
- **Look behind the gate.** Did the text reach the prompt? Were questions without an answer refused?
- **Compare** with the saved numbers.

The database lives in memory, so your real data isn't touched and each run starts clean.

```powershell title="PowerShell"
npm run ts scripts/eval.ts
```

```text title="Output with the stand-in (the first part)"
5 chunks, 10 questions, 7 of them with an answer

search    recall@1  recall@3  average 1/place
meaning        64%       86%             0.80
words          79%       86%             0.86
both           64%      100%             0.83
```

**Check:** do you see a table without any line that starts with `CHECK`?

Look closely at the columns. In first place, words alone were better than both together. Among the first three, both together won. Since you send three chunks, recall@3 is the number that matters here.

:::note{title="An easy test"}
This PDF has only 5 chunks, so three results are more than half of it. High recall means little on such a small document. Your own files will be harder.
:::

## Write twenty more questions

Now write your own, until you have 30. This is the most important hour of the day.

1. Open the PDF, read a page, and **close it**. Then write questions as a customer would.
2. Copy a few words from the document into `needs`. Choose words that appear in only one place.
3. Aim for about: 9 direct, 8 in other words, 4 with codes, 2 with two parts, 5 missing and 2 off topic.
4. Run the script after every five questions, and fix each `CHECK` line.

Give two of your questions a typing mistake. People make them.

:::solution{title="Stuck? Show twenty examples"}
Try your own first. Your questions test your app better than mine.

```json title="Twenty more questions" src="code/more-cases.json"
```
:::

## Save the baseline

```powershell title="PowerShell"
npm run ts scripts/eval.ts save
```

With the ten starters and the twenty examples above, and with the stand-in, we got this:

```text title="Our 30 questions with the stand-in"
search    recall@1  recall@3  average 1/place
meaning        70%       87%             0.83
words          74%       91%             0.83
both           74%       96%             0.87

kind of question      result
direct          9    89% reached the prompt
other words     8    38% reached the prompt
exact code      4   100% reached the prompt
two parts       2    75% reached the prompt
missing         5    20% refused by the gate
off topic       2   100% refused by the gate

recallAt3 0.96   reachedPrompt 0.72   refused 0.43
```

Your numbers will be different, and that's fine. Read ours like a story:

- The search finds almost everything: **0.96**.
- But only **0.72** reaches the prompt. The gate stops the rest.
- The weak group is "other words", as you'd expect from a stand-in that compares letters.
- Of the "missing" questions, the gate refuses 20%. That isn't a disaster, because the refusal rule in the prompt is a second chance. This script can't see whether the model follows it.

The script saved three numbers in `data/eval-baseline.json`. Save this file and your questions with Git.

## Explain three failures

The script lists its failures with the stage that lost the text:

```text title="Three of ours"
q04 I want my money back for a yearly subscription
    STOPPED BY THE GATE (place 3, score 0.083, coverage 0.00)
q15 Who decides about refunds?
    STOPPED BY THE GATE (place 2, score 0.160, coverage 0.25)
q26 Where do I turn on two-factor and where do I change my plan?
    STOPPED BY THE GATE (place 2, score 0.180, coverage 0.43)
```

Choose three of **yours**. For each one, run `trace.ts` with the question and write four lines in `data/failures.md`:

```md title="data/failures.md"
## q26 Two questions in one
- Expected: "change plan at any time", on page 1
- What happened: the chunk was in place 2 but stopped by the gate, with 0.180
- Why: with two questions in one, each chunk matches only half of the words
- Idea: split the question in two, or lower the limit
```

**Check:** does each failure have a reason, and not only a description?

## Try the obvious fix

All our failures were stopped by the gate. So why not lower its limit? Try it, without changing any code:

```powershell title="PowerShell"
$env:MIN_SCORE = "0.1"
npm run ts scripts/eval.ts
Remove-Item Env:MIN_SCORE
```

We did this for six values:

| Limit | Reached the prompt | Refused when it should |
| --- | --- | --- |
| 0.05 | 0.96 | 0.00 |
| 0.10 | 0.87 | 0.00 |
| 0.15 | 0.78 | 0.00 |
| **0.20** | **0.72** | **0.43** |
| 0.25 | 0.57 | 0.86 |
| 0.30 | 0.43 | 1.00 |

There's no perfect line. Every step that saves a good question also lets a useless one through. At 0.15, not even France is stopped.

This is why you must measure **both** sides. With only the first column, 0.05 would look like a great success.

Make this table for your own setup. With a real model, there may be a better gap between the two groups.

## Fix the cause

In the trace, each page began with the same words. They come from the page's **footer**. The PDF stores it first, so it became the beginning of each page's first chunk. It says nothing about the page, but it makes the chunks look more alike.

A line that repeats on most pages isn't content. So remove it:

```ts title="src/lib/repeated-lines.ts" src="code/repeated-lines.ts"
```

- `shape` replaces all numbers with `#`, so "Page 2" and "Page 3" count as the same line.
- A document with fewer than three pages is left alone. There is too little to compare.

```ts title="tests/repeated-lines.test.ts" src="code/repeated-lines.test.ts"
```

Now use it in `src/lib/pdf.ts`. Add the import, and change the first line of `chunkPages`:

```ts title="src/lib/pdf.ts (two changes)"
import { dropRepeatedLines } from "./repeated-lines";

export function chunkPages(pages: string[], source: string): Chunk[] {
  return dropRepeatedLines(pages)
    .flatMap((text, i) => splitText(tidy(text)).map((part) => ({ page: i + 1, text: part })))
    .map((part, i) => ({ id: `${source}#${i}`, source, headings: [], ...part }));
}
```

```powershell title="PowerShell"
npm test
npm run ts scripts/eval.ts
```

```text title="Our result"
recallAt3 0.96   reachedPrompt 0.72   refused 0.57
Not worse than the baseline.
```

**What did it help?** Refusals went from 0.43 to 0.57, and nothing got worse. Be honest about the size: that's **one** question out of seven. It's a small win. We keep it because the reason is clear, and because readers no longer see the footer in every passage.

Your fix may be another one. Follow the same four steps: name the cause, change **one** thing, run all the questions, and look at what got worse.

When you're happy, run `eval.ts save` to store the new baseline.

:::note{title="Your app still has the old chunks"}
Documents that were uploaded before the fix were cut in the old way. Upload them again. `saveDocument` embeds only what has changed.
:::

## Let a change fail

Check that your alarm works. In `src/lib/chunk.ts`, change `MAX_CHARS` to 200 and run the script.

We got this:

```text title="Our result with chunks of 200 characters"
recallAt3 0.78   reachedPrompt 0.67   refused 0.57
WORSE THAN THE BASELINE: recallAt3, reachedPrompt
```

The script also ends with an error code, so an automatic check could stop such a change. If your numbers don't get worse, make a bigger mistake, such as a limit of 0.4 for the gate, until you've seen the alarm once. Then change everything back.

## Measure a real model

If you have Ollama, delete the two lines in `.env.local` and run the script again. Don't compare with the stand-in's baseline, because it's another system. Save a new one.

Then write down:

1. Which kind of question improved most?
2. What limit fits this model? Make the table again.
3. Ask your five "missing" questions in the app. How often does the model refuse, as rule 3 tells it to?

Question 3 is the one that nobody can answer for you. It needs your model and your documents.

## Write down what you know

Add a section to your README:

```md title="README.md (add this)"
## How good is it?

Measured on 30 questions about one 4-page PDF, with the stand-in embedder:

- recall@3: 0.96
- needed text reached the prompt: 0.72
- refused by the gate when there is no answer: 0.57

Known problem: questions in other words are often stopped by the gate.
Not measured: the quality of the written answers.
```

Use your own numbers and your model's name. A small honest table like this is rare, and it's worth more in an interview than "it works great".

**You've finished Week 2.** You can turn documents into chunks, store and search them, answer with sources, keep people's files apart, and prove how well it works.

:::note{title="How this was tested"}
All numbers on this page come from runs with the stand-in embedder and this PDF. The step "Measure a real model" was not run while writing the lesson, so there are no results for it here.
:::
