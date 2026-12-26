---
day: 27
title: System design
minutes: 80
objectives:
  - Use the same eight steps for every design question
  - Ask good questions before you draw anything
  - Work out cost and load from assumptions that you say aloud
  - Name the main risk of ten typical AI systems
summary: Nobody expects the perfect drawing. They want to hear how you think, so ask first, put numbers on it, and say what happens when it goes wrong.
sources:
  - { chapter: 41, pages: 1015-1035 }
checked: 2026-12-26
---

## Introduction

"Design an assistant for our customers." That's the whole question. You have a white board and half an hour.

Today you learn eight steps that fit every such question. You see one design completely, work out what it costs, and meet nine others. In the project build, you then draw three designs from memory.

**Why learn this?** Many interviews for AI roles contain a question like this. There's no single right answer. That's frightening at first, and then it's a relief, because you can practise the **way** there.

## Simple explanation

### The architect and the house

Somebody says: "Build me a house." A bad architect starts drawing at once. A good one asks: for how many people? Where? What may it cost? Does anybody use a wheelchair?

Then they draw something simple and say: "I assume four people. If it's eight, we need a second bathroom."

An AI system is the same. The questions decide more than the drawing.

:::concept{id="ask-first" title="Ask first, draw second"}
The most important question is almost always: what happens when an answer is wrong? A joke in a chat and a payment need completely different systems.
:::

### Say your assumptions aloud

Nobody gives you all the numbers. So you choose some and say so: "I assume 20,000 questions a day, five times as many at the busiest moment." The interviewer can correct you. That's not a mistake, it's the conversation.

### In React terms

You wouldn't choose a state library before you know what the app does. First the user's way through it, then the data, then the tools. "I'd take tool X" as a first sentence is just as early here.

## How it works

### The eight steps

| Step | What you do |
| --- | --- |
| 1. Questions | Four to six: who, what for, how bad is a mistake? |
| 2. Numbers | Requests per day, busiest moment, waiting time |
| 3. Drawing | Input, search or tools, model, checks, person, log |
| 4. Data | What do we store, where, and who may see it? |
| 5. Model | How large? What may it **not** decide? |
| 6. Tests | Which test questions, which measurement, who reads samples? |
| 7. Cost and load | The arithmetic |
| 8. Risks and launch | What goes wrong, and how do we begin carefully? |

Write these eight words at the edge of the board. Then you can't forget one, and the listener sees where you are.

:::concept{id="simplest-first" title="Start simple and justify each extra"}
One call. Then a search, if facts are missing. Then an agent, if the way really can't be known. For each extra box, say which problem it solves.
:::

### The arithmetic

Four questions are enough:

- **What does one request cost?** Tokens in times price, plus tokens out times price.
- **What does a day cost?** That times the number of requests.
- **How many per second?** A day has 86,400 seconds. Then multiply by the busiest moment.
- **How many at once?** Requests per second times seconds per call.

An example that you can do in your head: 86,400 requests a day are one per second. At the busiest moment, perhaps five. If a call takes three seconds, 15 are running at the same time.

:::concept{id="load-not-bill" title="Often the crowd is the problem, not the bill"}
A small model for a million short requests can be cheap and still run into the provider's limits. Always work out both.
:::

With **Ollama**, there's no price per token. Then the question is: how many requests can my computer finish in a second, and what do the others do in the meantime? One laptop is fine for learning and not for hundreds of users.

### One design, complete: customers of an online shop

**1. Questions.** Chat or mail? Only answer, or also refund? Which languages? Is there a team of people behind it?

**2. Numbers.** I assume 20,000 conversations a day, five times as many at the busiest moment, and two calls for each: first sort, then answer.

**3. Drawing.**

```flow label="An assistant for shop customers"
Message | Hide card numbers and other private parts
Sort | A small model chooses a label: what is it about, how urgent?
Decide | Plain code, by fixed rules
Answer, draft or person | Three ways out
Log | Without private data, plus the numbers for quality
```

**4. Data.** Help pages with a date. Orders through a tool that only reads, and only for this customer.

**5. Model.** Small. It chooses a label and writes. It doesn't decide about money, and it doesn't decide who gets a person.

**6. Tests.** Real old messages with the right way out. The most important number: how many urgent cases did **not** reach a person? It should be zero.

**7. Cost and load.** Follows in the next part.

**8. Risks and launch.** Invented rules, hidden orders in the text, angry customers without a way to a person. Launch in three stages: only watch, then drafts for the team, then automatic answers for one harmless topic.

In two minutes: "I sort first and answer second. Code decides who handles a message. Money goes to people. I'd start by only watching, and measure the missed urgent cases before anything runs automatically."

## Real-world examples

These are typical designs, not descriptions of particular companies. Together with the shop, they're the ten designs of the book. Read them slowly: the third column is what most people forget.

| Design | Core idea | Main risk |
| --- | --- | --- |
| Chat with PDFs | Every search filters by owner | One customer sees another's file |
| Company documents | Rights are copied to each chunk and kept up to date | Forbidden text in a summary |
| Code assistant | Search in a loop, suggest changes on a branch | It may push or delete |
| 100,000 invoices a day | The model copies, code calculates, people check doubts | Wrong and unnoticed |
| Sales emails | Draft only, a person approves the exact text | Invented facts, unwanted mail |
| Meeting notes | Each task has a quote that code checks | A task for the wrong person |
| Writing button | Small and fast, limits for each user | Load, and abuse by scripts |
| Checking comments | Rules, then a small model, then people | Unfair to some groups, no appeal |
| Research agent | Only reading tools, fixed budget | Orders hidden in web pages |

Do you see the pattern? In all of them, the model **suggests**. Code checks, and a person has the last word where it hurts.

## Build it

### 1. The estimator

Save it in your kit:

```js title="estimate.mjs" src="code/estimate.mjs"
```

**What each part does**

- `calls` is the number of model calls for one request. An agent has many of them.
- `peak` compares the busiest second with an average one. `5` is an assumption.
- `atOnce` tells you how many calls are open at the same time.
- `batch` is for work that can wait until later. Half the price is the provider's list discount for that.
- `DESIGNS` contains the book's assumptions. None of them was measured.

```powershell title="PowerShell"
node estimate.mjs
```

```text title="Output"
design               each      day      at once  tokens/min
1 shop support       $0.00080   $16.00     6.9     388,889
2 chat with PDFs     $0.01300   $65.00     0.9      78,125
3 company documents  $0.00055    $1.65     0.5      40,625
4 code assistant     $0.05700  $456.00     4.2     558,333
5 invoices, batch    $0.00015   $15.00    17.4     486,111
6 sales emails       $0.00710   $14.20     0.3      14,931
7 meeting notes      $0.03300   $49.50     0.3      67,188
8 writing button     $0.00014   $27.00    27.8     833,333
9 comment check      $0.00006   $55.00    69.4   1,791,667
10 research agent    $0.19200   $96.00     1.4     122,222
```

### 2. Read the table

- Number 4 is by far the most expensive one: a large model, long texts and three calls.
- Number 9 costs little for each comment and has the largest crowd: 69 calls at once.
- In number 5, the last two columns don't count. Work in a batch is spread by the provider.

The bill is often the small part. What does a person cost who checks invoices for one hour? The table also leaves out text recognition, servers and the database.

### 3. Change one assumption

Double the input of design 1 from 2,500 to 5,000 tokens. Guess first: does the price double?

:::solution{title="Show the result"}
It rises from $16 to $26 a day and doesn't double, because the output stays the same. The tokens per minute rise from about 389,000 to 736,000. Check that against your provider's limit.
:::

:::note{title="How this was tested"}
The estimator was run, and the table is its real output. The two prices are list prices of Claude Haiku 5.5 and Claude Sonnet 5.5, checked on 26 December 2026. For Haiku, prompts with more than 100,000 tokens cost more. No design was built as a whole, and no model was called.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| You draw after ten seconds | Put the pen down. Ask "Who uses it, and what if it's wrong?" |
| You don't dare to say a number | Say "I assume", and round it |
| Your design is an agent for everything | Which step can't be known in advance? If there's none, it's a workflow |
| Someone asks "What if it's wrong?" and you freeze | Go from box to box: who notices, and who takes over? |

## Exercise

**The problem.** Your code assistant (design 4) costs $456 a day. The boss says: "Too much. What do you do?"

**Your task.** Find at least four ways to save. For each one, say what you'd have to **prove** before you do it. Then calculate one of them with the estimator.

**Expected result.** Four ways, four proofs, one new number.

**A way to start.** Where do the tokens go? 6,000 in, 700 out, three calls. Which part is the largest?

:::hint{title="Hint 1: the price"}
What does the same work cost with `price: SMALL`? And what might get worse?
:::

:::hint{title="Hint 2: the number of calls"}
Does each question need three calls?
:::

:::solution{title="Show the solution"}
1. **A smaller model.** With `SMALL`, it's $22.80 instead of $456. Proof: it finds the right files for the same 30 questions just as often.
2. **Small for searching, large for the last answer.** It saves less and risks less. Same proof.
3. **Shorter input.** Only the functions that matter, not whole files. Proof: the answers don't get worse.
4. **Fewer calls.** Simple questions such as "Where is X?" need only a search. Proof: a list of real questions, sorted by kind.
5. **Remember repeated work.** Files that were just read don't have to be read again. Careful: what's remembered must respect the rights of each user.

A strong last sentence: "First I'd measure where the tokens really go. And I'd count the cost for each **useful** answer, because a cheap wrong one is expensive."
:::

**Want more?** Add an eleventh design: an AI feature for an app that you use every day. Can you defend each number?

## Revision

**Remember these five things**

1. Ask first. The cost of a mistake decides most of it.
2. Eight steps, always the same.
3. "I assume" plus a number is better than no number.
4. Work out the money and the crowd.
5. The model suggests, code checks, people decide where it hurts.

**Key words**

| Word | Meaning |
| --- | --- |
| Assumption | A number that you choose and say aloud |
| Peak | The busiest moment |
| Concurrency | How many calls run at the same time |
| Batch | Work that can wait, often cheaper |
| Shadow mode | The system works along, but nobody sees its answers |
| Tenant | One customer in a system for many |

**Before the project build, make sure you can**

- write down the eight steps from memory
- say how many requests per second 86,400 a day are
- name the main risk of five designs

**Do this now:** go on to the project build. Put your notes away, and take paper and a pen.
