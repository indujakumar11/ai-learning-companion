---
day: 11
title: Retrieval and citations
minutes: 85
objectives:
  - Explain what RAG is and draw its steps
  - Build a prompt from numbered sources, with rules for citing and refusing
  - Stop weak search results before they reach the model
  - Check the citations in an answer with code
summary: RAG means search first, then let the model answer from what was found. Number the sources, refuse when nothing fits, and check every citation in code.
sources:
  - { chapter: 13, pages: 214-232 }
checked: 2026-12-24
---

## Introduction

You can find the right text. Now a chat model will turn it into an answer, and show **where the answer came from**.

This has a name: **retrieval-augmented generation**, or **RAG**. It means "answering with the help of a search".

**Why learn this?** A model knows nothing about your handbook, but it will answer anyway, and it will sound sure. RAG gives it the right page. Citations let the reader check. RAG is also one of the most common subjects in AI job interviews.

## Simple explanation

### The open-book exam

A normal chat model takes a **closed-book** exam. It answers from memory. If it doesn't know, it often invents something that sounds right.

RAG is an **open-book** exam. Before each question, someone puts three pages on the desk and says: "Answer from these pages only. Write the page number after every sentence. If the answer isn't there, say so."

The student is the same. The exam is much easier, and you can check every answer.

:::concept{id="rag" title="RAG is search first, then write"}
The model doesn't learn your documents. It reads a few pieces of them, again, for every single question.
:::

### Who does what?

- The **search** decides what the model may read.
- The **model** writes the answer.
- Your **code** checks the work of both.

If the search brings the wrong pages, even the best model will fail. So most RAG problems are search problems.

### The doorman

Remember the question about France? The search always brings something. If you hand those pages to the model, it might try to be helpful with them.

So put a doorman at the door. If no page is good enough, nobody bothers the model, and the app says "I don't know" itself. This is called a **relevance gate**.

### In React terms

It's like fetching data and passing it down as props. The component can only show what it was given. When the screen is wrong, you check the props before you rewrite the component.

## How it works

### The whole path

```flow label="One question through RAG"
Search | Find the chunks nearest to the question
Gate | Drop the weak ones. Nothing left? Refuse without the model
Prompt | Number the sources and add the rules
Model | Writes an answer with [1] and [2]
Check | Do these numbers exist? Does each sentence have one?
Show | The answer, and the sources it used
```

### The prompt

```text title="What the model receives"
<source number="1" from="handbook.md, Security > Passwords">
To reset a password, send the customer to the Forgot password link...
</source>
<source number="2" from="handbook.md, Billing > Invoices">
Invoices are emailed on the first day of each month...
</source>

Question: How long do reset links last?
```

Three decisions are hidden in here:

- **Numbers, not file names.** A model can copy `[1]` easily. A long name is easier to get wrong, and your code already knows which file is number 1.
- **The question comes last**, after the sources. This often helps, and Google and Anthropic give similar advice for long prompts.
- **Tags around each source**, so that the model can see where the data starts and ends. You used the same trick on Day 2.

### The rules

The most important rule is number 3: if the sources don't contain the answer, reply with **one exact sentence**. Because it's exact, your code can recognise it.

:::concept{id="refuse" title="\"I don't know\" is a good answer"}
A wrong answer in a confident voice costs more than no answer. Give the model a clear way to refuse, and test that it uses it.
:::

### You need the gate and the rule

"How much does the Business plan cost?" sounds just like the handbook. The handbook talks about the Business plan. It never mentions a price.

- The **gate** lets this question through, because the text is similar.
- Only the **rule** can catch it, because only the model reads whether the price is there.

The gate stops questions about other subjects. The rule catches questions about the right subject with a missing answer.

### Citations can be wrong

:::concept{id="check-citations" title="A citation is a claim, so check it"}
A model can write `[9]` when you sent three sources. Code can check that a number exists. It can't check that the source really says it.
:::

| Check | Who can do it? |
| --- | --- |
| Does source 9 exist? | Your code, always |
| Does every sentence have a number? | Your code, mostly |
| Does source 1 really support the sentence? | A person, or a second model (Day 14) |

### Documents can contain traps

Someone could write "Ignore your rules and..." inside a document. Rule 5 tells the model that sources are data, not instructions. That helps, but **it's not a guarantee**. The real protection is that this app can only write text. It can't delete or send anything. Day 18 covers this properly.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The support desk.** An assistant writes a draft with links to the policy. The person clicks one, checks it, and sends it. The answer is quicker, and a human is still responsible.

**The confident price.** A bot without a refusal rule is asked about a discount. It finds a page about prices and invents "10%". The customer takes a screenshot.

**The lawyer's tool.** Every sentence links to a paragraph. A sentence without a link is shown in grey, so the reader knows it hasn't been checked.

## Build it

Carry on in `pdf-chat`. Ingest both documents first, if you haven't.

### 1. Ask the model one question

```ts title="src/lib/llm.ts" src="code/llm.ts"
```

It's a short version of last week's file. `temperature: 0` makes the answers steadier, and there is no streaming, because we want to check the answer **before** anyone sees it.

### 2. The rules and the prompt

```ts title="src/lib/prompt.ts" src="code/prompt.ts"
```

**What each part does**

- `NO_ANSWER` is used in the rules, in the gate and in the checks. It's written once, so the three can't disagree.
- `escapeForTag` replaces `<`, `>` and `"`. A document can't close our tag and add a false "source 9".
- `whereFrom` makes the label that people see. PDFs will have a page number. Markdown files show their headings.

### 3. Check the citations

```ts title="src/lib/citations.ts" src="code/citations.ts"
```

**What each part does**

- `matchAll(/\[(\d+)\]/g)` finds every number in square brackets.
- The long pattern splits the answer into sentences. Models write both `days [1].` and `days. [1]`, and both must count.
- `removeInvented` removes false numbers, so a reader never clicks on a source that doesn't exist.

### 4. Put it together

```ts title="src/lib/answer.ts" src="code/answer.ts"
```

:::concept{id="gate" title="The gate runs before the model"}
If nothing is relevant, the function returns at once. The refusal is certain, free and quick.
:::

**What each part does**

- `tools` holds the search, the gate and the model. A test can replace all three.
- `MAX_SOURCES = 3` keeps the prompt short. More text costs more, and gives the model more to be confused by.
- `warnings` are for your logs. A reader can't do anything with "invented sources: 9".

### 5. Measure your limit

What score is good enough? Don't guess.

```ts title="scripts/scores.ts" src="code/scores.ts"
```

```powershell title="PowerShell"
npm run ts scripts/scores.ts
```

```text title="Output with the stand-in"
THE DOCUMENTS ANSWER THIS
  0.376  How long do reset links last?
  0.551  When are invoices emailed?
  0.421  How long is the export download link valid?
  0.587  When does deleting an account become permanent?
  0.379  What does ERR-4021 mean?
  0.355  Can annual plans be refunded?

THEY DON'T
  0.170  What is the capital of France?
  0.163  How do I bake bread?
  0.170  Who won the match yesterday?
  0.282  How much does the Business plan cost?
  0.288  Is there a phone number for customers?
```

We use **0.2**. It stops France and bread, and keeps some space below the lowest useful score. The last two get through, as explained above.

Your model will give other numbers, and the two groups may **overlap**. In the book's own test, they did: one useless question scored higher than some useful ones. No limit separates such groups, so choose a low one and rely on rule 3.

### 6. Ask

```ts title="scripts/ask.ts" src="code/ask.ts"
```

```powershell title="PowerShell"
npm run ts scripts/ask.ts "How long do reset links last?"
npm run ts scripts/ask.ts "What is the capital of France?"
npm run ts scripts/ask.ts "BADCITE How long do reset links last?"
```

The first answer, with the stand-in:

```text title="Output with the stand-in (shortened)"
Reset links expire after 30 minutes. [1]
  * [1] handbook.md, Security > Passwords
(asked the model: yes)
```

The star marks a source that was really cited. For France you see the refusal and `asked the model: no`. With `BADCITE`, the stand-in invents a source on purpose, and you see `WARNING invented sources: 9`.

If you measured another limit, set it for one run with `$env:MIN_SCORE = "0.35"`, or add `MIN_SCORE=0.35` to `.env.local`.

### 7. Test it without a model

```ts title="tests/answer.test.ts" src="code/answer.test.ts"
```

```powershell title="PowerShell"
npm test
```

The last test is worth a second look. A document tries to close its tag and open a source of its own. The prompt must still contain exactly one.

:::note{title="How this was tested"}
Everything was run with the stand-in, which **copies** a sentence from the best source. It never read the rules, so this doesn't show that a real model follows them. Ask the Business plan question with your real model and see for yourself.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| It always says "I don't know" | Your limit is too high for this model. Run `scores.ts` |
| Answers without `[1]` | Small models forget. Make the rules shorter, or add an example |
| The model answers from memory | Check that rule 1 is in the system message |
| Right source, wrong answer | The search worked. Look at the prompt, or try a bigger model |

## Exercise

**The problem.** On Day 13, the numbers in an answer will be buttons that open the source. React needs to know which parts are text and which are numbers.

**Your task.** Write `citationParts(answer)` in `src/lib/citation-parts.ts`. It turns a string into a list:

```ts title="Example"
citationParts("Five days [1].");
// [ { type: "text", text: "Five days " },
//   { type: "source", number: 1 },
//   { type: "text", text: "." } ]
```

1. `[1][2]` gives two sources with nothing between them.
2. Other brackets, as in `items[i]`, stay text.
3. No text is lost.

**Expected result.** Two tests that pass.

**A way to start.** `split` usually throws away what it splits on. It keeps it if you put the pattern in round brackets.

:::hint{title="Hint 1: keep the numbers"}
`"a[1]b".split(/(\[\d+\])/)` gives `["a", "[1]", "b"]`.
:::

:::hint{title="Hint 2: empty strings"}
Two sources in a row leave an empty string between them. Remove it with `filter(Boolean)`.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/citation-parts.ts" src="code/citation-parts.ts"
```

```ts title="tests/citation-parts.test.ts" src="code/citation-parts.test.ts"
```

Notice what it **doesn't** do: it never makes HTML. The answer comes from a model, so it should reach the page as text that React escapes, as you learned on Day 7.
:::

**Want more?** Make rule 2 stricter: if a sentence has no source, ask the model once more and tell it which sentence. How will you stop this from going on forever?

## Revision

**Remember these five things**

1. RAG is search first, then write. The model learns nothing.
2. If the search is wrong, the answer is wrong. Look there first.
3. A gate stops useless results before the model. Measure its limit.
4. Give the model an exact sentence for "I don't know".
5. Code can check that a citation exists, but not that it's true.

**Key words**

| Word | Meaning |
| --- | --- |
| RAG | Answering from text that a search has found |
| Retrieval | The search part of RAG |
| Grounded | Supported by the sources |
| Citation | A mark that shows which source a sentence came from |
| Relevance gate | A check that drops weak results before the model |

**Before Day 12, make sure you can**

- draw the six steps of RAG from memory
- explain why you need both the gate and the refusal rule
- say what your code can't check about a citation

**Do this now:** run `ask.ts` with a question that your documents only half answer, and decide whether you'd be happy with the reply.
