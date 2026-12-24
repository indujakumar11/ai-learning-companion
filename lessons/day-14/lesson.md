---
day: 14
title: Evaluate your search
minutes: 70
objectives:
  - Write test questions that measure search without a model
  - Work out recall@3 and reciprocal rank by hand
  - Find the exact stage where a bad answer went wrong
  - Explain how a second model can judge answers, and why you must check the judge
summary: Keep a set of real questions with the text that must be found. Measure recall@3, find the stage that lost each failure, change one thing, and measure again.
sources:
  - { chapter: 17, pages: 292-314 }
  - { chapter: 18, pages: 315-335 }
checked: 2026-12-24
---

## Introduction

On Day 7 you wrote tests that say pass or fail. They work for code that always does the same. But "is the answer good?" isn't like that. An app can be right for 24 questions and wrong for 6. Today you learn the **different kind of test** for that, and it's called an **evaluation**, or **eval**.

This is the second 4-hour day. The lesson explains the numbers and gives you the tools. In the **project build**, you write 30 questions, find real failures and fix one.

**Why learn this?** Without numbers, you change a prompt, try two questions, feel good, and break five others without noticing. Being able to say "it was 72%, now it's 78%, and this is what got worse" sets an engineer apart from someone who only tries things.

## Simple explanation

### The driving test

Nobody becomes a driver because one trip went well. The examiner has a **list**: parking, a roundabout, a sudden stop. Everyone drives the same list, so results can be compared.

Your list is a set of questions. For each one, you decide **before the test** what a good result looks like.

:::concept{id="eval-set" title="A fixed list beats a good feeling"}
Use the same questions before and after every change. If you choose new questions each time, you can't tell whether the app has changed or only the questions.
:::

### Test the waiter and the cook separately

The soup is wrong. Did the waiter bring the wrong order, or did the cook make a mistake? If you only taste the soup, you can't know.

RAG has the same two parts:

- **Search:** did the right text reach the model?
- **Answer:** did the model use it well?

Test the search first. It's quick, free and gives the same result every time. And when the search fails, there's no point in blaming the model.

### In React terms

An answer passes through several stages, as data passes through components: database, hook, parent, child. When the screen is wrong, you look at the props at each level until you find where the value was lost. Today you do this with a chunk.

## How it works

### What a test question contains

```json title="One test question"
{
  "id": "q01",
  "kind": "direct",
  "question": "How long do reset links last?",
  "needs": ["expire after 30 minutes"]
}
```

`needs` holds a few words **copied from the document**. The right chunk is the one that contains them. We don't write down chunk ids, because these change whenever you cut the document in a new way. The words stay.

:::concept{id="label-by-text" title="Say which words must be found, not which chunk"}
Then the same questions work after you change the chunker, and even when the handbook is a PDF instead of a Markdown file.
:::

### Which questions?

| Kind | Example | What it tests |
| --- | --- | --- |
| Direct | "When are invoices emailed?" | The simple case |
| Other words | "The bank said no to my card" | Search by meaning |
| Exact code | "ERR-4012" | Search by words |
| Two parts | "How long are export links and reset links valid?" | More than one chunk |
| Missing | "How much does the Business plan cost?" | Right subject, no answer |
| Off topic | "What is the capital of France?" | The gate |

The last two have an empty `needs`. People often forget them, and then an app that **always** answers looks perfect.

The best questions come from real users. The second best come from someone who hasn't read the document. If you write them while looking at the text, you'll use its words, and the test becomes too easy.

### Two numbers to know

**Recall@3** asks: what share of the needed texts is in the first three results?

```text title="Recall@3 by hand"
Needed: A and B
Results: C, A, D, B
First three: C, A, D  →  A was found, B wasn't
recall@3 = 1 ÷ 2 = 0.5
```

**Reciprocal rank** asks: how high is the first right one? First place gives 1, second gives 1/2, third gives 1/3. The average over all questions is called **MRR**.

Two other names come up often. **Precision@3** is the share of the three results that are useful. **Hit rate@3** is the share of questions with at least one right result in the first three.

:::concept{id="recall-at-k" title="Recall@3 sets the limit for the answer"}
We send three chunks to the model. If the right text isn't among them, the model can't give a supported answer, however good it is.
:::

### The search can be right and the app still wrong

Between the search and the model stands the gate. A chunk can be in first place and still be stopped. So we measure one more thing: did the text **reach the prompt**?

```flow label="Where can a text get lost?"
Not in the index | It was never saved, or it was cut in half
Ranked too low | Found, but behind three others
Stopped by the gate | Good place, but its score was under the limit
In the prompt | The search did its job. Now look at the model
```

:::concept{id="first-loss" title="Fix the first stage that lost it"}
Each stage has its own repair. A new prompt can't bring back a text that was lost two stages earlier.
:::

### Failures you'll meet

| What you see | Common cause |
| --- | --- |
| "I don't know", but the text is there | The gate is too strict |
| Old answers | The document changed and nobody ingested it again |
| Two different answers to one question | An old and a new version are both saved |
| Nonsense results after a change | Questions and documents use different models |
| Half an answer | A fact was cut into two chunks |
| A sure answer to a missing fact | The model ignored the refusal rule |

### Small numbers wobble

With 30 questions, one question is worth about 3 points out of 100. Going from 72% to 75% may be a single lucky question. So look at **which** questions changed, not only at the percentage.

### Judging the answer itself

To check whether an answer is supported by its sources, someone has to read both. You can ask a second model to do it. That is called an **LLM judge**.

It's useful, and it makes mistakes too. Before you trust one, judge 20 answers yourself and compare. If the judge disagrees with you often, its numbers mean little.

:::concept{id="unknown-not-pass" title="A broken judge must never look like a pass"}
The judge may time out or reply with something strange. Count that as "unknown", and show how many there are. If it counted as "supported", a broken judge would give you a perfect score.
:::

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The two demo questions.** A team shows the same two questions in every meeting. They always work. Real users ask other things, and a third of the answers are wrong. Nobody had counted.

**The gate in the pipeline.** Each change to the search runs 200 questions automatically. If recall falls by more than two points, the change can't be merged until someone has looked at it.

**The kind judge.** A team lets a model judge its own answers. 98% are "good". A person checks 30 and finds six mistakes. After that, they give the judge stricter rules and check it every month.

## Build it

Carry on in `pdf-chat`. Here you make the measuring tools. You'll use them in the project build.

### 1. The numbers

```ts title="src/lib/measure.ts" src="code/measure.ts"
```

**What each part does**

- `squash` ignores line breaks and capital letters, because a PDF puts line breaks in odd places.
- `recall` counts needed texts, not chunks. If two chunks contain the same text, it still counts once.
- `diagnose` looks at **all** chunks and names the first stage that lost the text. It counts only relevant chunks in front of it, because only those take a place in the prompt.
- `gotWorse` compares each number separately. If you mixed them into one average, a better number could hide a worse one.
- `!(now >= before)` looks strange, but it's on purpose: a missing number also counts as worse.

### 2. Test the measuring tape

```ts title="tests/measure.test.ts" src="code/measure.test.ts"
```

```powershell title="PowerShell"
npm test
```

You worked out these numbers by hand in "How it works", or can do so now. If a ruler is wrong, everything you measure with it is wrong as well.

### 3. Read Markdown and PDF files

```ts title="src/lib/load-file.ts" src="code/load-file.ts"
```

### 4. Follow one question

```ts title="scripts/trace.ts" src="code/trace.ts"
```

With the stand-in or your real model running:

```powershell title="PowerShell"
npm run ts scripts/trace.ts "I forgot my login details"
```

```text title="Output with the stand-in (first lines, shortened)"
I forgot my login details
  meaning 0.106  words 0.33  stopped by the gate  acme-handbook.pdf#2 (page 2)
      Acme Cloud Handbook, invented for practice. Page 2 Security Passwords To reset a password,
  meaning 0.084  words 0.00  stopped by the gate  acme-handbook.pdf#4 (page 4)
```

Now you can see what happened. The right chunk is in **first place**, but its score is under 0.2 and it contains only a third of the question's words. The search worked. The gate stopped it.

There's something else in this output. Each page begins with the same line, "Acme Cloud Handbook, invented for practice". Remember it for the build.

:::note{title="How this was tested"}
Everything was run with the stand-in, which compares spelling. With a real model, the scores will be different and other questions will fail. The method stays the same.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `ENOENT ... acme-handbook.pdf` | Save the PDF from Day 13 in `data` |
| Everything is `NOT IN THE INDEX` | The words in `needs` don't match the document. Copy them again |
| The numbers change between runs | They shouldn't with the same model. Check that nobody changed the questions |

## Exercise

**The problem.** Your search is measured, but nobody checks whether the answers are supported by their sources. Build a judge, and make sure that it can't lie to you when it breaks.

**Your task.** Write `judge(answer, sources, ask)` in `src/lib/judge.ts`:

1. It asks a model whether the sources support the answer, and wants JSON back.
2. It returns `supported`, `unsupported` or `unknown`, and a list of unsupported claims.
3. Bad JSON, a failed call or a reply that contradicts itself is `unknown`.
4. An answer that contains `</answer>` can't escape from its tag.

**Expected result.** Tests with pretend replies, including at least four strange ones that must **not** count as supported.

**A way to start.** Write the tests for the strange replies first. You used Zod for model output on Day 3, and it helps here too.

:::hint{title="Hint 1: text around the JSON"}
Models like to say "Sure! Here is the result:". Take the part from the first `{` to the last `}`.
:::

:::hint{title="Hint 2: contradictions"}
What if the reply says `supported: true` and lists an unsupported claim? You don't know which one is right.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/judge.ts" src="code/judge.ts"
```

```ts title="tests/judge.test.ts" src="code/judge.test.ts"
```

`catch` returns `unknown` for every kind of failure. This is the same idea as the gate and the rewrite: decide in advance what happens when a step breaks, and choose the safe side.

The tests show that the **code** is right. They don't show that a model judges well. For that, compare it with your own verdicts.
:::

**Want more?** Write a judge without a model: every number in the answer must also appear in a source. Which mistakes does it catch, and which does it miss?

## Revision

**Remember these five things**

1. Use the same questions before and after each change, and include some that have no answer.
2. Test the search separately. It needs no judge, and it limits everything after it.
3. Recall@3 is the share of needed texts in the first three results.
4. Find the first stage that lost the text, and fix that one.
5. A judge that fails is "unknown". Check the judge against a person.

**Key words**

| Word | Meaning |
| --- | --- |
| Eval | A test that measures quality with many examples |
| Recall@k | The share of needed texts found in the first k results |
| Precision@k | The share of the first k results that are useful |
| MRR | The average of 1 ÷ position of the first right result |
| Baseline | Saved numbers that you compare with |
| Regression | Something that worked before and doesn't now |
| LLM judge | A model that checks another model's answer |

**Before Day 15, make sure you can**

- work out recall@3 for a question that needs two texts
- name the four places where a text can end up
- explain why "98% good" from a judge may mean nothing

**Do this now:** open the **Project build** below and start with step 1.
