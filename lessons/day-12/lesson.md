---
day: 12
title: Better search
minutes: 90
objectives:
  - Explain why search by meaning and search by words fail on different questions
  - Merge two result lists with rank fusion
  - Filter by owner inside the database, so nobody sees another person's documents
  - Describe reranking and question rewriting, and what each one costs
summary: Meaning finds other words for the same idea, and keyword search finds exact codes. Merge both by position. Filter by owner in the query itself, never afterwards.
sources:
  - { chapter: 14, pages: 233-256 }
  - { chapter: 15, pages: 257-277 }
checked: 2026-12-24
---

## Introduction

Your app can find text by meaning. That's good for "I want my money back" and bad for `ERR-4012`. Today you add search by **words**, and combine the two.

You also add something that isn't about quality at all: an **owner** for every document. When two people use the app, each must see only their own files. A mistake here is not a worse answer. It's a data leak.

**Why learn this?** Many teams stop at simple RAG and then try bigger models when it disappoints. Better search is often cheaper and helps more.

## Simple explanation

### Two librarians

A library has two people at the desk.

- **Mira** understands what you mean. Ask for "something sad about the sea", and she knows a book. Ask for number 4012, and she shrugs. All numbers look alike to her.
- **Kofi** knows every word in every book. Ask for 4012, and he finds it at once. Ask for "something sad", and he looks for a book with the word "sad" in it.

Ask both. A book on **both** lists is probably the right one.

:::concept{id="two-searches" title="They fail on different questions"}
Search by meaning is weak at codes, names and numbers. Search by words is weak when people use other words. Together they cover each other's gaps. This is called **hybrid search**.
:::

### How do you combine two lists?

You can't add up their scores. Mira says "0.4" and Kofi says "7.2", and these numbers mean different things. It's like adding degrees to kilometres.

So forget the scores and use the **positions**. First place gets the most points, second place a little less. Add up the points from both lists.

### Your own locker

A gym has one room with many lockers. You don't get everybody's bags and a request to take only yours. Your key opens your locker, and you never see the others.

A search must work in the same way. The database hands over **only your rows**, before anything else happens.

:::concept{id="filter-in-query" title="Filter in the query, not afterwards"}
If other people's text never leaves the database, no later mistake can show it. A prompt that says "use only Asha's documents" is not protection.
:::

## How it works

### Keyword search with BM25

The usual formula for keyword search is **BM25**. You don't need to remember it. Remember its three ideas:

1. **Rare words count more.** "ERR-4012" is in one chunk, so it says a lot. "customer" is everywhere, so it says little.
2. **Repeating helps less and less.** Ten times "refund" isn't ten times better than once.
3. **Long texts are held back.** They contain more words, so they match by chance more often.

Small words such as "the" and "how" are ignored. Codes are kept whole and also split: `err-4021`, `err`, `4021`.

:::note{title="Postgres can do this too"}
Postgres has its own full-text search, and it's a good choice for large tables. We write BM25 in TypeScript, because it's short and shows how it works. We also found that the usual Postgres query for typed text wants **every** word to match, so natural questions often find nothing.
:::

### Merging with rank fusion

**Reciprocal Rank Fusion**, or **RRF**, is the rule with the points:

```text title="Points for one list"
points = 1 ÷ (60 + position)
```

| Chunk | By meaning | By words | Points |
| --- | --- | --- | --- |
| A | 1st | not found | 0.0164 |
| B | 2nd | 2nd | 0.0161 + 0.0161 = **0.0323** |
| C | not found | 1st | 0.0164 |

B wins, although it was never first, because both searches agree on it.

:::concept{id="rank-not-score" title="Merge positions, not scores"}
Positions mean the same in every list. Scores from different searches don't. The 60 stops first place from winning too easily, and it's the usual value.
:::

The merged points say nothing about quality. The best chunk for a silly question also gets good points. So the gate from Day 11 still needs its own numbers: the meaning score, or the share of the question's words that a chunk contains. We call that share **coverage**.

### The owner filter

```sql title="Every query starts with the owner"
WHERE owner_id = $2 AND model = $3 AND ($4::text IS NULL OR source = $4)
```

- `owner_id` comes from the login on your server. **Never** take it from the request, and never let a model choose it.
- `source` is an optional extra: search in one document only. This is a **metadata filter**. It's for convenience, while the owner filter is for safety.

### Reranking: a second, slower look

A search compares positions on a map, which is quick but rough. A **reranker** is a model that reads the question and one chunk **together** and gives a score. It's slower and usually better.

```flow label="Search wide, then read closely"
Search | Quickly find 20 or 50 candidates
Rerank | Read each one together with the question
Keep | Send only the best three to the chat model
```

It can only reorder what the search found. If the right chunk isn't among the 20, no reranker can bring it back. We don't build one, because Ollama has no reranking endpoint in its documentation. It's also an extra model to run, so first measure whether you need it.

### Rewriting follow-up questions

Look at this chat:

```text title="A follow-up question"
You: How long do I have to refund a monthly plan?
App: Within 7 days of a charge [1].
You: And for annual plans?
```

Searching for "And for annual plans?" misses the most important word: refund. A model can first **rewrite** it into a complete question. That costs one more model call for each follow-up, and a bad rewrite can make things worse.

:::concept{id="rewrite" title="Rewrite only when it's needed"}
Rewrite short follow-ups, not every question. If the rewrite looks odd, use the original. An extra step must never be able to break the chat.
:::

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The spare part.** A mechanic searches for "BX-1140". Search by meaning offers a similar part. With keyword search added, the exact one comes first.

**The shared folder.** A company filters documents **after** the search: it fetches the best ten and then hides those that the user may not see. Some people get no results, although they have good documents. Then one forgotten filter shows a salary list.

**The slow improvement.** A team adds rewriting and reranking on the same day. Answers are slower, and nobody can say which step helped. They remove both and add them one at a time, measuring each.

## Build it

Carry on in `pdf-chat`. Some of your files change today, because everything gets an owner.

### 1. Search by words

```ts title="src/lib/keyword.ts" src="code/keyword.ts"
```

**What each part does**

- `words` cuts a text into words. The last `replace` removes a final "s", so "refunds" finds "refund".
- `coverage` is the share of the question's words that a text contains, from 0 to 1.
- `rarity` is idea 1, `times` with `K1` is idea 2, and `averageLength` with `B` is idea 3.

### 2. Merge the lists

```ts title="src/lib/fuse.ts" src="code/fuse.ts"
```

Eight lines, and they work for three lists too. `localeCompare` decides ties, so the same question always gives the same order.

### 3. Give every chunk an owner

Replace these three files:

```ts title="src/lib/db.ts" src="code/db.ts"
```

```ts title="src/lib/store.ts" src="code/store.ts"
```

```ts title="src/lib/documents.ts" src="code/documents.ts"
```

**What's new**

- `PRIMARY KEY (owner_id, id)`: Asha and Ben can both have a file called `handbook.md`.
- `Scope` has a **required** `ownerId`. If you forget it, TypeScript stops you before the code ever runs.
- Every query has `owner_id = $...`, including the delete.

The old scripts and the old test no longer fit. Delete the old table's folder and three files:

```powershell title="PowerShell"
Remove-Item -Recurse data/db
Remove-Item scripts/search.ts, scripts/scores.ts, tests/store.test.ts
```

You lose nothing important: the database can be made again from your documents.

### 4. Hybrid search

```ts title="src/lib/hybrid.ts" src="code/hybrid.ts"
```

**What each part does**

- One query fetches everything that this person may read, already sorted by meaning. The keyword search uses the same rows, so **the owner filter protects both searches**.
- `CANDIDATES = 20` is how many places from each list take part.
- `isRelevant` is the gate. A chunk passes if it's close in meaning **or** contains most of the question's words. Without the second part, an exact code could be stopped by a low meaning score.

Loading up to 2,000 chunks is fine for a few long documents per person. For more, let the database do the keyword search.

### 5. The new scripts

```ts title="scripts/ingest.ts" src="code/ingest.ts"
```

```ts title="scripts/ask.ts" src="code/ask.ts"
```

Give Asha both documents and Ben only one:

```powershell title="PowerShell"
npm run ts scripts/ingest.ts asha data/handbook.md data/errors.md
npm run ts scripts/ingest.ts ben data/errors.md
npm run ts scripts/ask.ts asha "How long do reset links last?"
npm run ts scripts/ask.ts ben "How long do reset links last?"
```

Asha gets the answer. Ben gets "I don't know based on the provided documents", because for him that text doesn't exist.

Now search in one document only:

```powershell title="PowerShell"
npm run ts scripts/ask.ts asha "What does ERR-4012 mean?" errors.md
```

### 6. Compare the searches

This script shows the **place** of the right chunk: 1 is best, and `-` means not found.

```ts title="scripts/compare.ts" src="code/compare.ts"
```

```powershell title="PowerShell"
npm run ts scripts/compare.ts
```

```text title="Output with the stand-in (four of eight lines)"
meaning  words  both   question
   1        1     1   ERR-4012
  13        -    13   Can I get my files out as a spreadsheet?
   6        1     1   I want my money back
  12        -    12   My phone was stolen and I can't sign in
```

Be careful with this table. The stand-in's "meaning" is really a spelling search, so both columns look for letters. "I want my money back" was even found by luck: the refund text says "**back** to the original card".

With the real model, expect the first column to be good at the spreadsheet and the stolen phone, and weaker at codes. That's when hybrid search earns its place. Run it and compare.

### 7. The test that matters most

```ts title="tests/search.test.ts" src="code/search.test.ts"
```

```powershell title="PowerShell"
npm test
```

**Now prove that it can fail.** In `store.ts`, change `WHERE owner_id = $2 AND model` to `WHERE ($2::text IS NOT NULL) AND model`. The last test must fail, because Ben can suddenly read Asha's plan. We tried this, and it does. **Change it back**, and run the tests again.

:::note{title="How this was tested"}
Everything was run with a real Postgres (PGlite) and the stand-in. The tests need no model. How much hybrid search helps with a real embedding model was not measured.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `column "owner_id" does not exist` | Your database is from Day 10. Delete `data/db` and ingest again |
| A person sees nothing | They have no documents, or the name is spelled differently |
| `Cannot read properties of undefined` in `compare.ts` | Ingest both documents for `asha` first |
| Codes are found but refused | Check that `isRelevant` also looks at the coverage |

## Exercise

**The problem.** "And for annual plans?" can't be searched. Build the rewriting step so that it helps, and can never hurt.

**Your task.** Write `src/lib/rewrite.ts` with two functions:

1. `needsRewrite(history, question)` is false when there is no history, and false for a long, clear question.
2. `rewriteQuestion(history, question, ask)` asks the model for a complete question.
3. If the model fails or returns something odd, use the **original** question.
4. If the question contains a code such as `ERR-4021`, the rewrite must still contain it.

**Expected result.** Tests with a pretend model for the good case, the case without a model call, and at least three bad rewrites.

**A way to start.** Write the list of things that could be wrong with a rewrite. Each one becomes a small check.

:::hint{title="Hint 1: which questions need it?"}
Short ones, ones that begin with "and" or "what about", and ones with words like "it" or "that".
:::

:::hint{title="Hint 2: what is odd?"}
Empty, very long, more than one line, or a missing code.
:::

:::hint{title="Hint 3: proving that the model wasn't asked"}
Pass in an `ask` that makes the test fail when it's called.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/rewrite.ts" src="code/rewrite.ts"
```

```ts title="tests/rewrite.test.ts" src="code/rewrite.test.ts"
```

These rules are simple and will be wrong sometimes. "What about pricing in general terms for a school?" is clear enough, but it's rewritten anyway. That costs a call and does no harm. The other mistake, leaving out a needed rewrite, gives a poor search. So when in doubt, rewrite.

Notice that the checks can't see whether the rewrite **means** the same. Only a test set can tell you.
:::

**Want more?** Change the gate to `score` only, run `ask.ts` with `ERR-4012`, and then try a question in other words. Write down which questions need which half of the gate.

## Revision

**Remember these five things**

1. Meaning and words fail on different questions. Use both.
2. Merge by position, because the scores can't be compared.
3. The owner filter belongs in the SQL, and the owner comes from the login.
4. A reranker can only reorder what the search has found.
5. Add one improvement at a time, and measure it.

**Key words**

| Word | Meaning |
| --- | --- |
| Hybrid search | Search by meaning and by words together |
| BM25 | The usual formula for scoring keyword matches |
| RRF | Merging ranked lists by position |
| Metadata filter | Limiting a search by facts such as owner or file |
| Reranking | A slower model puts the candidates in a better order |
| Query rewriting | Turning a follow-up into a complete question |

**Before Day 13, make sure you can**

- name a question for each search that the other one misses
- explain why filtering after the search is dangerous
- say what a reranker can't do

**Do this now:** check that you changed `store.ts` back after breaking it, and that every test passes. Tomorrow's app depends on that filter.
