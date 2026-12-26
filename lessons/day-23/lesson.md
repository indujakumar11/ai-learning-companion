---
day: 23
title: "Interview: fundamentals"
minutes: 85
objectives:
  - Answer a technical question in four steps and in about a minute
  - Say "I don't know" in a way that helps you
  - Answer ten random questions about the basics aloud, with a timer
  - Write a small, tested function while you explain what you do
summary: You know this material. Today you learn to say it aloud, in one minute, with an example of your own and the place where it breaks.
sources:
  - { chapter: 37, pages: 953-967 }
checked: 2026-12-26
---

## Introduction

For 22 days, you've read, built and tested. Today you **talk**.

You get 30 questions about the basics, answer ten of them aloud with a timer, and compare your answers with ours. Then you solve a small coding task while you explain your thinking.

**Why learn this?** Knowing and explaining are two different skills. You notice the difference in the moment when somebody asks "What's a token?" and you hear yourself begin with "Well, it's kind of...".

## Simple explanation

### The cook and the recipe

A good cook can make a sauce without thinking. Ask how it works, and many of them say: "You just feel it."

That's no lie. Their hands know it. But the words were never practised. In an interview, only the words count. So today you don't learn new recipes. You practise describing the ones you know.

:::concept{id="say-it-aloud" title="Reading an answer isn't practising it"}
An answer that you read feels familiar, and familiar feels like "I can do that". Only when you speak do you hear the gaps.
:::

### Four steps for every answer

| Step | Example: "What is a token?" |
| --- | --- |
| 1. One sentence | "It's a piece of text, often a part of a word, that the model reads and writes." |
| 2. Why it matters | "Price, speed and the size limit are all counted in tokens." |
| 3. My example | "My chat counts the tokens of a day and stops at a limit." |
| 4. Where it breaks | "Models split text differently, so I use the number that the server reports." |

Together that's about 30 seconds. The listener can ask for more, and usually does.

Most people stop after step 1 or 2. Steps 3 and 4 show that you've **used** the thing.

### In React terms

You could explain `useEffect` from the documentation. But "I once had an endless loop, because I built a new object on every render" proves more. Step 4 is always the place where something once went wrong for you.

## How it works

### When you don't know the answer

This will happen, and it's planned. Interviewers often go one level deeper just to see where your knowledge ends. A useful answer has three parts:

```flow label="An honest \"I don't know\""
The border | "I haven't used reranking myself."
What I do know | "I know that it sorts a short list of results again, more carefully."
The next step | "I'd measure recall first, to see whether I need it."
```

Compare that with a guess that falls apart at the next question. After a wrong guess, they also doubt your right answers.

:::concept{id="honest-border" title="Show where your knowledge ends"}
"I haven't used that, but I'd start by..." is a full answer. It shows how you work when something is new.
:::

### Facts with an expiry date

Prices, model names and limits change. If you quote one, add when you looked: "In December, that model cost 10 cents per million input tokens. I'd check again." That sounds careful, not unsure.

Better still, know the **arithmetic** and leave the price open.

### Your own numbers

You've measured a lot in this course. Look these up today and write them on one page:

- the size of your chunks, and how many you store
- your recall@3 before and after a change (Day 14)
- the number of your tests, and how many mutants survived (Day 20)
- one thing that you haven't measured

:::concept{id="own-numbers" title="A small true number beats a large one"}
"Recall@3 went from 24 to 27 of 30 questions" is worth more than "much better", because you can answer every question about it.
:::

The numbers in that sentence are an example. Use yours.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The dictionary.** A person explains twelve terms perfectly. Then somebody asks: "And where did you use that?" Silence. The next person knows eight terms, each with a story from a project. The second conversation is easier for everyone.

**The deeper question.** "What does temperature do?" is followed by "So at 0, the answer is always the same?" Whoever says "yes, always" only knows the slogan. "Mostly, but it isn't guaranteed" is right.

**"It depends."** That's often true and never enough. Say what it depends **on**, and then decide for one case.

## Build it

### 1. Write the practice kit

Work in `interview-kit` from yesterday. Create a folder `questions` in it, and save the question list there:

```text title="questions/fundamentals.txt" src="code/fundamentals.txt"
```

These are the 30 questions of the book. The number in front is the day of this course where you learned it. You'll need that on Day 29.

Now the part without a screen:

```js title="kit.mjs" src="code/kit.mjs"
```

And the part that you'll use every day until the end:

```js title="practice.mjs" src="code/practice.mjs"
```

**What each part does**

- `pick` takes random questions and never the same one twice in a round.
- The clock starts when the question appears. Thinking counts too, just as in a real conversation.
- `missingParts` turns `124` into "part 3 was missing". You judge yourself, so be strict.
- Each answer is saved at once. If you close the window, nothing is lost.
- The topics `rag`, `agents`, `ai-dev`, `stories` and `design` get their questions on the next days. `again` is for Day 29.

### 2. Answer ten questions aloud

Stand up, if you can. Speak at normal volume, as if somebody were sitting there.

```powershell title="PowerShell"
node practice.mjs fundamentals 10
```

```text title="One question (a made-up answer)"
1 of 10 (fundamentals)
Where do you keep the API key?
Answer aloud, then press Enter.
48 seconds. Follow-up: And with Ollama, which has no key?
Answer aloud, then press Enter.
1 one sentence, 2 why it matters, 3 my example, 4 where it breaks
Which parts did you really say? For example 124: 124
Where did you stumble? (Enter = nowhere) forgot my example
```

Aim for **60 seconds**. The kit marks an answer as too long after two minutes.

Don't look anything up while you answer. A stumble is a good result: now you know where to look.

### 3. Compare

Read the points for the questions that you had. They're notes and not sentences, because you should find your own words.

:::solution{title="How models work"}
- **Language model:** learned from much text to continue text, token by token. It doesn't look anything up. That's why it can be fluent and wrong.
- **Token:** a piece of a word, a word or a sign. It's the unit for price, speed and limits. Other languages often need more tokens for the same meaning.
- **Context window:** everything in one request, **including** the answer. More text costs more, and details in the middle can get lost.
- **No memory:** the app sends the whole chat each time. Long chats get slower and more expensive, so you shorten them.
- **Temperature:** how much chance there is in choosing the next token. Low means more even, not more correct. Even 0 doesn't guarantee the same answer. Not every model offers this setting.
- **Hallucination:** plausible text without a fact behind it. Give it the facts, allow "I don't know", and check in code. It gets rarer and never disappears.
- **Different answers:** chance, and changes at the provider. So test each case several times.
- **What it can't do well:** the latest news, exact calculations, your private data, keeping secrets. Use tools and code for these.
:::

:::solution{title="Prompts"}
- **System and user:** fixed rules, and the text of this turn. Models give the system prompt more weight, but it's no border. Real rules are in the code.
- **A good prompt:** a clear task, enough context, the format, and what to do if something is missing. Then a test with many examples.
- **Few-shot:** a few examples with the right answer. Each one costs tokens in every request. Try it without examples first.
- **Chain-of-thought:** let it work step by step. Some models have a built-in mode for that. It costs time and tokens, so use it where a test shows a gain.
- **Reliable JSON:** a schema in the request, your own check, and a plan for failure. Valid isn't the same as true.
- **A user's document:** it's data. Mark it, tell the model so, and above all limit what the model may do.
- **Versions:** prompts are in Git, with fixed test questions. Change one thing, then run all of them.
- **Fails for real users:** the test questions were too clean. Collect real failures, without private data, and add them.
:::

:::solution{title="Calling a model from an app"}
- **The key:** only on the server, never in the browser and never in Git. Ollama has no key, so its port must never be open to the internet.
- **429 and 529:** too many requests, or overloaded. Wait longer each time, with some chance, and give up at some point. Never repeat 400, 401 or 403.
- **Streaming:** the first words appear early. You need Stop, and a plan for an error in the middle.
- **Cost:** tokens in times price, plus tokens out times price. Measure the tokens. With Ollama, you pay with time and memory.
- **Faster:** measure first. Then stream, use a smaller model, shorten the prompt, and run independent calls at the same time.
- **Which model:** the smallest one that passes your own tests. Keep the name in one setting.
- **Stop reason:** tells you whether it was finished or cut off. Cut-off JSON is broken JSON. Trying again usually ends the same way.
- **Different APIs:** the ideas are the same, and the names of the fields aren't. Hide them in one file of your own. Say honestly which ones you've used.
:::

:::solution{title="Search and safety"}
- **Embedding:** a list of numbers for the meaning. Similar texts are close together. Documents once, questions each time.
- **Comparing:** the angle between two lists, called cosine similarity. 0.82 is **not** "82 percent right". Find your limit with your own data.
- **RAG:** search first, then write, with sources. For facts that change. Fine-tuning is more for style and form.
- **Prompt injection:** foreign text that wants to give orders. You can't prevent it completely, so you limit the damage.
- **User data:** send little, hide private parts, read the provider's rules, and don't write whole prompts into logs.
- **One week for a feature:** first 20 real examples, then the simplest version, then look at failures, then limits, then a small group of users. If time runs out, cut extras and never the tests.
:::

### 4. Do three of them again

Take your three weakest answers and say them again straight away. That second try is where you learn most.

:::note{title="How this was tested"}
The kit has six tests of its own, and all pass. We ran it with typed answers to see that the log is right. The points about models describe general behaviour from the book and the providers' documentation. No model was asked.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `use "day \| question \| follow-up"` | A line in the question file has no `\|`. The message names the line |
| `Cannot find module` | You're in the wrong folder. Go to `interview-kit` |
| You feel silly while speaking | Everyone does, for about three questions. It passes |
| You always need more than two minutes | Say step 1 and stop. Then add one sentence for each step |

## Exercise

**The problem.** Many interviews contain a small coding task that you solve while you talk. This one fits the question about 429: write `withRetry` **without looking at Day 6**.

It gets a function `call` and tries it again when waiting can help. These tests decide:

```js title="retry.test.mjs" src="code/retry.test.mjs"
```

**Your task.** Set a timer for 15 minutes. Write `retry.mjs` and say aloud what you're thinking the whole time.

```powershell title="PowerShell"
node --test retry.test.mjs
```

**Expected result.** Five tests pass.

**A way to start.** Don't write code yet. Say aloud which errors can pass by waiting, and when you give up. Then write only the first test's case.

:::hint{title="Hint 1: the order"}
In the `catch` block, first decide whether to give up. Only then wait.
:::

:::hint{title="Hint 2: the numbers"}
500, 1000, 2000. That's `baseMs * 2 ** attempt`, if the first attempt has the number 0.
:::

:::hint{title="Hint 3: the chance"}
With `random()` = 1, the wait is whole. With 0, it's half. Which formula does that?
:::

:::solution{title="Show the solution"}
```js title="retry.mjs" src="code/retry.mjs"
```

A good sentence to say while you write: "I pass the clock in from outside, so that the test doesn't really have to wait."

Did you get stuck after ten minutes? In a real conversation, you'd now say: "The next step would be the chance in the waiting time. May I first show that the rest works?" That's a good answer.
:::

**Want more?** Some servers send `Retry-After` with the number of seconds to wait. How would you use it, and what would you do if it says one hour?

## Revision

**Remember these five things**

1. One sentence, why it matters, my example, where it breaks.
2. Speak aloud. Reading only feels like knowing.
3. If you don't know: name the border, say what you do know, name the next step.
4. Add a date to prices and model names.
5. Your own small numbers are your best arguments.

**Key words**

| Word | Meaning |
| --- | --- |
| Follow-up question | The second question, one level deeper |
| Live coding | Solving a task while somebody watches and listens |
| Jitter | The bit of chance in a waiting time |
| Stop reason | The field that says why the model stopped |

**Before Day 24, make sure you can**

- explain tokens to somebody who isn't a developer
- say what you'd do with 429, and what with 401
- tell one true story for each of three topics

**Do this now:** explain one of today's questions to somebody at home. Where did they ask "What do you mean?"
