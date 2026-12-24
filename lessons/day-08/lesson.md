---
day: 8
title: Embeddings
minutes: 80
objectives:
  - Explain what an embedding is and what it is good for
  - Compare two embeddings with cosine similarity, and say what the number means
  - Turn texts into embeddings with a model, and find the nearest ones
  - Name three things that embeddings do badly
summary: An embedding model turns text into a long list of numbers, and texts with a similar meaning get similar lists. Compare the lists with cosine similarity to search by meaning.
sources:
  - { chapter: 10, pages: 155-175 }
checked: 2026-12-24
---

## Introduction

Welcome to Week 2. Last week you built a chat that knows only what its model learned. This week you teach an app to answer from **your documents**, and to show where each answer came from.

The whole week is one project, called `pdf-chat`:

```flow label="Week 2, one project"
Days 8 and 9 | Turn text into numbers, and cut documents into good pieces
Day 10 | Save the pieces in a database and search them
Days 11 and 12 | Answer with sources, then find better pieces
Day 13 | The finished app: upload a PDF and ask it questions
Day 14 | Measure how often it is right
```

**Why learn this?** Someone types "I want my money back". Your help page says "refund". A normal search finds nothing, because the words are different. Today you learn how a computer can see that they mean the same thing.

## Simple explanation

### A map of meanings

Think of a city map. Every place has two numbers: how far east and how far north. Places with similar numbers are near each other. You don't need to know a place's name to see that it's close to another one.

Now imagine a map for **sentences** instead of places. "I forgot my password" and "I can't log in" are close together. "Best pizza recipe" is far away.

An **embedding model** draws this map. You give it a text, and it gives you the position: a list of numbers. That list is called an **embedding**, or a **vector**.

A city map needs two numbers. Meaning is more complicated, so the model we use needs 768.

:::concept{id="embedding" title="An embedding is a position, and near means similar"}
Texts with a similar meaning get similar numbers. You never read the numbers yourself. You only compare them.
:::

### What do the 768 numbers mean?

Nobody can tell you that number 41 is "about money". The model learned the map from huge amounts of text, and the meaning is spread over all the numbers. This is normal, and you don't need to know more to use it.

### Comparing two positions

Picture two arrows that start at the same point:

- They point the **same way**: the texts are about the same thing.
- They are at a **right angle**: they have nothing in common.
- They point in **opposite** ways: this is rare with real text.

**Cosine similarity** measures this. It gives 1 for the same direction, 0 for a right angle and -1 for opposite. It ignores how long the arrows are and looks only at the direction.

### In React terms

An embedding model is like a pure function, `embed(text) => number[]`. The same text gives the same numbers, so you can save the result, just as you would with `useMemo`. It doesn't write anything and it doesn't chat. It only measures.

## How it works

### Two kinds of model

| | Chat model | Embedding model |
| --- | --- | --- |
| Input | Messages | Text |
| Output | New text | A list of numbers |
| Speed | Slow | Fast |
| Used for | Answering | Searching, grouping, finding duplicates |

Your app will use both: the embedding model finds the right text, and the chat model writes the answer.

### The maths, in two steps

First the **dot product**: multiply the numbers in pairs and add everything up.

```text title="Worked by hand"
a = [1, 2, 3]
b = [4, 5, 6]
dot = 1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32
```

Then divide by the two lengths, so that only the direction counts:

```text title="Cosine similarity"
cosine = dot(a, b) ÷ (length of a × length of b)
```

Ollama already returns vectors with length 1. For those, the dot product alone gives the same answer.

### Searching by meaning

```flow label="Semantic search"
Before | Embed every document once and keep the vectors
Question | Embed the question with the same model
Compare | Work out the cosine with every stored vector
Sort | The highest score is the nearest text
```

:::concept{id="same-model" title="Use one model for both sides"}
Every model draws its own map. A position from one map means nothing on another. If you change the model, you must embed all your documents again.
:::

This mistake is nasty, because nothing crashes if both models use the same number of numbers. The results are just nonsense.

### Documents and questions are labelled

Some models want to know what kind of text they are reading. The model we use, EmbeddingGemma, was trained with short labels in front of each text:

```text title="What is really sent"
title: none | text: You can request a refund within 30 days of purchase.
task: search result | query: Can I get my money back?
```

:::correction{title="The book left this open"}
The book says that it could not confirm whether these labels are needed with Ollama. Google's description of the model recommends them for search, so our code adds them. Other models use other labels, or none. Look at your model's page.
:::

### Text that is too long

An embedding model has a limit too. EmbeddingGemma reads about 2,000 tokens.

:::correction{title="Corrected from the book"}
The book says that Ollama refuses a text that is too long. Ollama's documentation says the opposite: by default, it **cuts the end off without telling you**, and you get a vector for only part of the text. Our code sends `truncate: false`, so that you get an error instead. Tomorrow you'll cut documents into small pieces, which solves the problem properly.
:::

### What the score doesn't tell you

:::concept{id="always-returns" title="Nearest does not mean relevant"}
A search always returns something. Ask about France in a help centre, and you still get a "best" match. The score tells you the order, not whether the answer is there.
:::

There is no magic number such as "above 0.7 is a match". Scores depend on the model and on your texts. On Day 11 you will measure your own limit.

### Three things embeddings do badly

- **Exact codes.** `ERR-4012` and `ERR-4021` look almost the same to a model. You will add word search on Day 12.
- **"Not".** "I want a refund" and "I don't want a refund" share a subject, so they can be close.
- **Truth.** A wrong sentence and a right sentence about refunds are both "about refunds".

## Real-world examples

These are typical designs, not descriptions of particular companies.

**Help centre search.** A visitor types "card not working". The page called "Payment declined" appears first, although it shares no words with the question.

**Duplicate reports.** A new bug report is compared with the open ones. Before you press Submit, the form shows "This may already be reported".

**"More like this".** An online shop embeds every product description. The five nearest become the "Similar products" row. No chat model is needed.

## Build it

### 1. Create the project

This project will grow all week. Make it next to `ai-chat`, not inside it.

```powershell title="PowerShell"
npx create-next-app@latest pdf-chat --ts --app --src-dir --no-tailwind --eslint --import-alias "@/*" --use-npm --yes
cd pdf-chat
npm install zod server-only
npm install --save-dev tsx
mkdir scripts, src/lib, tests, data
```

Add four commands to the `scripts` part of `package.json`. Keep the ones that are there.

```json title="package.json (inside scripts)"
"ts": "tsx --env-file-if-exists=.env.local",
"test": "tsx --test \"tests/*.test.ts\"",
"fake": "node scripts/fake-ollama.mjs",
"smoke": "node scripts/smoke.mjs"
```

`npm run ts` runs a TypeScript file with the settings from `.env.local`. You will create the smoke test on Day 13.

Copy `src/lib/llm-error.ts` from your `ai-chat` project into this one. It doesn't change.

### 2. The maths

```ts title="src/lib/vector.ts" src="code/vector.ts"
```

**What each part does**

- `dot` refuses vectors of different lengths. That is a sign that two models were mixed.
- `cosine` returns 0 when a vector is all zeros. Without this check you would get `NaN`, and sorting with `NaN` gives a random order.
- `nearest` scores everything, sorts, and keeps the first `k`. It works for any object that has a `vector`.

### 3. Check it by hand

```ts title="scripts/vector-check.ts" src="code/vector-check.ts"
```

```powershell title="PowerShell"
npm run ts scripts/vector-check.ts
```

```text
The maths is right.
```

### 4. Choose where the vectors come from

:::concept{id="stand-in-spelling" title="The stand-in compares letters, not meaning"}
It lets you run and test everything without a model. But its scores only show whether two texts are **spelled** alike. To see a search by meaning, you need the real model.
:::

**Way 1: the stand-in.** It is a new version of last week's, so stop the old one first.

```js title="scripts/fake-ollama.mjs" src="code/fake-ollama.mjs"
```

```powershell title="PowerShell, terminal 1"
npm run fake
```

```text title=".env.local"
OLLAMA_HOST=http://localhost:4010
EMBED_MODEL=stand-in
```

**Way 2: the real model.** Download it once. It is about 620 MB and needs Ollama 0.11.10 or newer.

```powershell title="PowerShell"
ollama pull embeddinggemma
```

Then delete both lines from `.env.local`.

### 5. Ask for embeddings

```ts title="src/lib/embed.ts" src="code/embed.ts"
```

**What each part does**

- `LABELS` holds the two labels from "How it works". They are added only for EmbeddingGemma.
- `BATCH` sends 64 texts in one request, which is much faster than 64 requests.
- The two model names must match, so `EMBED_MODEL` is defined once, here.
- `embeddings.length !== input.length` checks that nothing is missing. Otherwise every later text would get its neighbour's vector.
- `toLlmError` is your own file from Day 4. "Ollama isn't running" works here too.

This file has no `import "server-only"`, because your scripts use it as well. Never import it in a component.

### 6. Search 20 texts

```ts title="scripts/help-texts.ts" src="code/help-texts.ts"
```

```ts title="scripts/nearest.ts" src="code/nearest.ts"
```

```powershell title="PowerShell, terminal 2"
npm run ts scripts/nearest.ts
```

With the stand-in, the result includes these lines (shortened here):

```text title="Output with the stand-in"
How do I reset my password?
  0.763  To reset your password, use the Forgot password link on the sign-in page.

Can I get a refund?
  0.373  You can request a refund within 30 days of purchase.

I want my money back
  0.105  Invoices are emailed on the first day of each month.

What is the capital of France?
  0.137  Export your projects from Settings as a CSV file.
```

Look at the last two. "I want my money back" finds the **wrong** text, because no letters match "refund". And France still gets a "best" answer.

Now try the real model if you can. The refund text should come first for "money back". France will still return something.

:::note{title="How this was tested"}
All code on this page was run with the stand-in, and the output above is from that run. It was not run with a real model. The requests were checked against Ollama's documentation.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `Could not connect to Ollama` | Start `npm run fake`, or Ollama itself |
| `model "embeddinggemma" not found` | Run `ollama pull embeddinggemma` |
| `Different lengths: 768 and 1024` | Two models were mixed. Embed everything again with one |
| Every score is almost the same | The texts are very similar, or very short. Look at the order, not the size |

## Exercise

**The problem.** Your support inbox has many messages about the same bug. Find the pairs that may be duplicates.

```text title="The six messages"
The export button does nothing when I click it
Please add a dark mode
Export button does nothing on Firefox
I was charged twice in March
Is there a dark mode?
Clicking the export button does nothing
```

**Your task.** Write `scripts/duplicates.ts`:

1. Embed the six messages with one request.
2. Compare every pair **once**. Don't compare a message with itself.
3. Show the pairs that score at least 0.6, with the highest first.
4. Let the limit be changed from the command line.

**Expected result.** The three export messages form three pairs. With the stand-in and 0.6, the dark-mode pair is missed.

**A way to start.** Use two loops. The second one starts after the first one's position.

:::hint{title="Hint 1: every pair once"}
`for (let b = a + 1; ...)`. Six messages make 15 pairs.
:::

:::hint{title="Hint 2: which label?"}
Nobody is asking a question here. All six are texts of the same kind, so use `"document"` for all of them.
:::

:::solution{title="Show the solution"}
```ts title="scripts/duplicates.ts" src="code/duplicates.ts"
```

```text title="Output with the stand-in"
0.866  "The export button does nothing when I click it"  <->  "Clicking the export button does nothing"
0.768  "Export button does nothing on Firefox"  <->  "Clicking the export button does nothing"
0.756  "The export button does nothing when I click it"  <->  "Export button does nothing on Firefox"
```

Run it again with `0.5` at the end, and the dark-mode pair appears with 0.557.

This is the hard part of every limit. Too high misses real pairs, and too low shows false ones. "Please add" and "Is there" are also not quite the same request. So show possible duplicates to a person, and never delete them automatically.
:::

**Want more?** Comparing every pair is fine for six messages. How many pairs do 10,000 messages make? Work it out, and you'll see why the next days need a database.

## Revision

**Remember these five things**

1. An embedding is a list of numbers that says where a text sits on a map of meanings.
2. Cosine similarity compares directions: 1 is the same, 0 is unrelated.
3. Use the same model for documents and questions. A new model means embedding everything again.
4. A search always returns something. The nearest text may still be useless.
5. Embeddings are weak at exact codes, at "not", and at knowing what is true.

**Key words**

| Word | Meaning |
| --- | --- |
| Embedding, vector | The list of numbers for a text |
| Dimensions | How many numbers are in the list, such as 768 |
| Dot product | Multiply in pairs, then add |
| Cosine similarity | How closely two vectors point the same way |
| Semantic search | Searching by meaning |

**Before Day 9, make sure you can**

- explain an embedding to a friend with the map
- work out the dot product of `[1, 2]` and `[3, 4]`
- say why "I want my money back" failed with the stand-in

**Do this now:** add two sentences of your own to `help-texts.ts`, and guess the scores before you run it.
