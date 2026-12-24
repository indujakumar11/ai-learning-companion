---
day: 9
title: Chunking
minutes: 75
objectives:
  - Explain why documents are cut into pieces before they are embedded
  - Cut a document by its headings, and explain what overlap does
  - Recognise a bad chunk by reading it
  - Test that nothing gets lost when a document is cut
summary: Cut documents where the author changed the subject, keep each piece small and complete, and put its headings in front. Then read your chunks, because most search problems start here.
sources:
  - { chapter: 11, pages: 176-192 }
checked: 2026-12-24
---

## Introduction

Yesterday every text was one sentence. Real documents have many pages, and today you cut them into pieces that can be searched. The pieces are called **chunks**.

**Why learn this?** When an app answers badly from documents, people blame the model. Very often, the right sentence was cut in half long before the model saw anything. No model can repair that.

No AI is needed today. This is careful text work.

## Simple explanation

### Index cards for a book

You want to help a friend who has a thick handbook. You could hand over the whole book for every question. That's slow, and the answer is hard to find.

Or you could write **index cards**: one subject on each card, with a title at the top. For each question you hand over the two or three cards that matter.

Now imagine that someone made the cards with a paper cutter, every ten centimetres. One card ends with "Refunds are possible within", and the next begins with "30 days". Neither card helps anyone.

:::concept{id="one-idea" title="A good chunk makes sense on its own"}
Someone who reads only this piece should understand it. That is the whole test, and you can do it with your own eyes.
:::

### Why not embed the whole document?

One embedding is one position on the map. A document about billing, passwords and exports would get one position, somewhere in the middle of all three. It would be a weak match for every question.

A small chunk about passwords sits exactly where password questions are.

### Not too big, not too small

| Too small | Too big |
| --- | --- |
| "It takes up to three weeks." What does? | Ten subjects in one piece |
| Good match, but useless to read | Weak match, and costly to send |

### A small repeat

Sometimes a new chunk needs the last sentence of the one before. **Overlap** copies a little text from the end of one chunk to the start of the next. It's like the "Previously..." at the start of a TV episode.

### In React terms

You split a page into components where the responsibilities change, not every 50 lines. Chunking is the same decision, for text.

## How it works

### Three ways to cut

1. **By size.** Every 400 characters. Easy, and it cuts through words and ideas.
2. **By natural breaks.** Try paragraphs first. If one is too long, use sentences. If a sentence is too long, cut anywhere. This is often called **recursive** splitting.
3. **By structure.** Start a new chunk at every heading, because the author already told you where the subject changes.

We combine 3 and 2:

```flow label="How our chunker works"
Read the lines | Find the headings, but not inside code blocks
Make sections | Each heading starts a new one and remembers its parents
Fill chunks | Add whole paragraphs until 800 characters
Too long? | Cut after a sentence
Label | Save the file, the headings and a number
```

:::concept{id="structure-first" title="Cut where the author changed the subject"}
Headings are the best cutting marks you will ever get, and they are free. Two sections should never share a chunk.
:::

### Put the headings in front

Look at this chunk from our handbook:

```text title="A chunk without its headings"
Approved refunds go back to the original card. They usually appear within five to ten working days.
```

That one is clear. But a paragraph that begins "To start one, open the customer's account" is not. Start what? The heading knew.

So before embedding, we put the path in front:

```text title="What is really embedded"
Acme Cloud Handbook > Billing > Refunds
Approved refunds go back to the original card. ...
```

:::concept{id="headings-in-front" title="Headings give a chunk its context back"}
They cost a few words and help twice: the search finds the chunk, and the model understands it.
:::

### Which numbers should you use?

We use at most **800 characters** and an overlap of up to **100**. English text has roughly four characters per token, so that is about 200 tokens.

These are starting points, not rules. The right size depends on your documents and questions. On Day 14 you will measure instead of guessing.

Overlap has a price. The same text is stored twice, and two results may say the same thing. When you cut by headings, you need little of it.

### Things that should stay whole

- **Tables.** A row without its header row is only numbers.
- **Code blocks.** Half a function helps nobody.
- **Steps.** "4. Press Save" needs steps 1 to 3.
- **Questions and answers.** You'll handle these in the exercise.

Our simple chunker protects headings, paragraphs and sentences. It doesn't know about tables. If your documents are full of them, that is the first thing to add.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The missing condition.** A policy says "Refunds are possible within 30 days", and the next paragraph says "except for gift cards". They land in two chunks, and only the first one is found. The assistant promises refunds for gift cards.

**The menu on every page.** A team copies its website into a search index. Every chunk begins with "Home, Products, Contact", so all chunks look alike to the model.

**Contracts.** Lawyers number their paragraphs. A tool that cuts at "7.2" and keeps that number can say exactly where an answer came from.

## Build it

Carry on in `pdf-chat`. You need no model and no stand-in today.

### 1. Two documents

They belong to an invented company, Acme Cloud. Save both in the `data` folder.

```md title="data/handbook.md" src="code/handbook.md"
```

```md title="data/errors.md" src="code/errors.md"
```

### 2. The chunker

```ts title="src/lib/chunk.ts" src="code/chunk.ts"
```

**What each part does**

- `Chunk` is used all week. `page` stays `null` until Day 13, when PDFs arrive.
- `pieces` cuts the text into the smallest useful parts: paragraphs, then sentences, then a hard cut.
- `(?<=\n\n)` means "just after an empty line". The text is cut there and nothing is removed.
- `splitText` fills a chunk with whole pieces until the next one doesn't fit.
- `last.length <= overlap` repeats the last piece, but only if it's short. So the overlap is always a whole sentence, never half a word.
- `path` works like breadcrumbs. A `##` heading removes everything at its own level or deeper, then adds itself.
- `insideCode` makes sure that a `# comment` in a code block isn't treated as a heading.
- `id` is the same every time you cut the same document. You need that tomorrow.

### 3. Read your chunks

```ts title="scripts/show-chunks.ts" src="code/show-chunks.ts"
```

```powershell title="PowerShell"
npm run ts scripts/show-chunks.ts
```

First you see how the simple method ends its pieces:

```text title="Output, first part"
CUT EVERY 400 CHARACTERS
  ...### Refunds|
  ...Never promise a refund yourself, because fin|
  ...Two charges on the same day are oft|
```

A heading without its text, half a word, and half a warning. Now the better method makes **9** chunks. One of them is:

```text title="Output, one chunk"
handbook.md#2  Acme Cloud Handbook > Billing > Refunds  (646 characters)
```

:::concept{id="read-them" title="Read ten chunks before you change any setting"}
It takes five minutes. No score will show you a menu on every page or a sentence without its ending as quickly as your eyes will.
:::

**Do this now.** Read all nine. For each one, ask: would I understand this without the others?

### 4. Tests

```ts title="tests/chunk.test.ts" src="code/chunk.test.ts"
```

```powershell title="PowerShell"
npm test
```

You should see `pass 5` and `fail 0`. The first test is the most valuable: at three different sizes, **every word** of the handbook must still be somewhere.

:::note{title="How this was tested"}
Everything on this page was run as shown. It needs no model.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `ENOENT ... handbook.md` | Save it in `data`, and run the command from the project's main folder |
| Only one chunk | Your headings need a space: `## Billing`, not `##Billing` |
| Chunks that contain only a title | Skip sections without text, as `filter(Boolean)` does |
| Strange cuts in code | The code block isn't closed with three backticks |

## Exercise

**The problem.** Your support team has a list of questions and answers in a plain text file. There are no headings, and one answer has two paragraphs. The normal chunker may put two answers in one chunk, or cut one answer in half.

```text title="faq.txt"
Frequently asked questions

Q: Can I pay by invoice?
A: Yes, on the Business plan.

You get 30 days to pay.

Q: Do you have a phone number?
A: No. Our Q: and A: pages and email cover everything.
```

**Your task.** Write `chunkFaq(text, source)` in `src/lib/split-faq.ts`:

1. One question and its **whole** answer make one chunk.
2. The question is saved as the heading.
3. A title before the first question is left out.
4. A `Q:` in the middle of a sentence doesn't start a new chunk.

Write a test for each rule.

**Expected result.** Two chunks. The first contains "30 days to pay".

**A way to start.** Split the text just before every line that begins with `Q: `.

:::hint{title="Hint 1: splitting without losing the mark"}
`(?=...)` finds a position **before** something and removes nothing.
:::

:::hint{title="Hint 2: only at the start of a line"}
With the `m` flag, `^` means the start of any line: `/^(?=Q: )/m`.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/split-faq.ts" src="code/split-faq.ts"
```

```ts title="tests/split-faq.test.ts" src="code/split-faq.test.ts"
```

It returns the same `Chunk` type as `chunkMarkdown`, so the rest of the project doesn't care which one made the chunks. The best chunker is usually a small one that knows your documents.

One weakness: a very long answer makes a very long chunk. You could pass such an answer through `splitText` and give every part the same question as its heading.
:::

**Want more?** Take a README from one of your own projects and run `show-chunks.ts` on it. Find the worst chunk, and decide whether to fix the chunker or the document.

## Revision

**Remember these five things**

1. One embedding for a whole document is a weak match for everything.
2. Cut at headings first, then paragraphs, then sentences.
3. Put the headings in front of the text before you embed it.
4. Overlap is a small repeat. It helps at cuts, but it stores text twice.
5. Read your chunks. Then test that no word was lost.

**Key words**

| Word | Meaning |
| --- | --- |
| Chunk | A piece of a document that is stored and searched |
| Overlap | Text repeated from the end of the previous chunk |
| Recursive splitting | Try big natural breaks first, then smaller ones |
| Structural splitting | Cut where headings or sections begin |
| Metadata | Facts about a chunk: file, headings, page |

**Before Day 10, make sure you can**

- say what is wrong with cutting every 400 characters
- explain why headings go in front of the text
- name two things that should never be cut in half

**Do this now:** change `MAX_CHARS` to 200, run `show-chunks.ts`, and find one chunk that has become useless. Then change it back.
