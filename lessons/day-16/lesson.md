---
day: 16
title: Simple agents
minutes: 85
objectives:
  - Tell a workflow from an agent, and choose the simpler one that works
  - Build a two-step workflow in which code chooses the path
  - Give a run a hard limit on calls, tokens and time
  - Let a model propose a risky action, and let a person approve it
summary: In a workflow your code chooses the steps. In an agent the model does. Prefer the workflow, give every run a budget, and let a person approve anything that changes the world.
sources:
  - { chapter: 20, pages: 366-398 }
checked: 2026-12-25
---

## Introduction

"Agent" may be the most overused word in AI. Today you learn what it means, when you need one, and why you often don't.

You'll build a **workflow** with two steps for support messages, and give it a hard stop. In the exercise, you add the rule that makes risky actions safe: a model may propose, but a person approves.

**Why learn this?** Companies want people who can say "this doesn't need an agent" and explain why. It saves money, and the result is easier to trust.

## Simple explanation

### The train and the taxi

A **train** follows rails. Someone planned the route, and you know every stop. It can't go to your front door, but it's predictable.

A **taxi** has a driver who decides the way. It reaches almost any address. But the driver may take a detour, and you pay for it.

- In a **workflow**, your code lays the rails: step 1, then step 2. The model does the work at each stop.
- In an **agent**, the model drives. It decides which tool comes next, and when it's finished.

:::concept{id="who-decides" title="Who chooses the next step?"}
If your code does, it's a workflow. If the model does, it's an agent. Yesterday's loop was a very small agent.
:::

### Take the simplest thing that works

1. One good prompt, perhaps with search.
2. A workflow with a few fixed steps.
3. An agent with tools.

Go down this list only when the step above isn't good enough. Each step costs more, takes longer and is harder to test.

### Money for the taxi

You wouldn't give a stranger your credit card and say "drive until you get there". You'd say: "Here are 20 euros. When they're gone, stop."

That's a **budget**. When it's used up, the run ends, whatever the model thinks.

### Two signatures

In many companies, one person fills in a payment and a **different** person signs it. The first may make a mistake. The second is there to notice.

For risky actions, the model is the first person and never the second.

### In React terms

A workflow is like a form wizard: you wrote the order of the pages. An agent is like a component that chooses its own next effect while it runs. That's powerful, and it's much harder to know where it ends.

## How it works

### Workflow or agent?

| Ask yourself | If yes |
| --- | --- |
| Can I write down the steps now? | Workflow |
| Must the same input give the same path? | Workflow |
| Would a wrong step cost money or data? | Workflow, with approval |
| Does the next step depend on what was just found? | Maybe an agent |

### Common workflows

- **Chain:** the output of one step goes into the next. On Day 12 you rewrote a question, then searched, then answered.
- **Router:** first sort the message, then send it down one of several paths. You build this today.
- **Parallel:** do several independent jobs at the same time.
- **Write and review:** one call writes, another checks, and it's repeated at most a few times.

### Our router

```flow label="A support message in two steps"
Step 1 | The model gives the message a label: order, refund or other
Our code | Chooses the path and the tools for this label
Step 2 | The model answers with those tools only
Otherwise | A person gets the message
```

:::concept{id="label-not-path" title="The model picks a label, the code picks the path"}
There are only three labels, and you wrote what happens for each one. If the model invents a fourth, it goes to a person.
:::

Step 2 is yesterday's loop. So the outside is a workflow, and inside there is a small agent with **very few tools**. That's a common and sensible mix.

### Fail towards the safe side

What happens if the model's label can't be read? You could guess. But then a broken reply might send someone down the refund path.

So every doubt becomes `other`, and that means a person. You've seen this idea before: the gate refuses, the judge says "unknown", and the router asks a human.

### Three limits for one run

| Limit | What it stops |
| --- | --- |
| Calls | A model that never finishes |
| Tokens | A conversation that grows with each turn |
| Time | A customer who waits forever |

:::concept{id="one-budget" title="One run, one budget"}
All steps share it. If each step had its own, a run with five steps could spend five times as much as you planned.
:::

We check the budget **before** each call. So the last call can go a little over the limit. That's fine, but know it.

### Actions that change the world

Looking up an order is harmless. A refund isn't. So the tool doesn't refund. It writes a **proposal** in a list:

```flow label="Propose, approve, do it once"
Model | Asks for a refund. The tool only saves a proposal
Person | Reads the proposal and presses Approve
Check again | Is it still allowed now?
Do it | Exactly once
```

:::concept{id="propose-approve" title="The model proposes, a person approves"}
The code that moves money can't be reached by the model at all. A bad prompt or a clever attacker can at most create a proposal.
:::

Two details matter here:

- **Check again when it's approved.** An hour may have passed, and somebody else may have refunded the order.
- **Do it only once.** People click twice. An action that has the same effect when it's asked for twice is called **idempotent**.

### Who remembers the conversation?

A longer chat needs history. Keep it on the **server** and give the browser only an id. If the browser sent the history, a visitor could add an invented tool result such as "refund approved", and the model would believe it.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The agent that wasn't needed.** A team builds an agent to sort incoming emails into five folders. It takes 20 seconds and sometimes makes up a sixth folder. One call with a fixed list of labels does it in one second.

**The night shift.** An agent without a budget meets a page that always says "try again". It does, 4,000 times, until someone comes to work.

**The double refund.** Two employees open the same request and press Approve in the same second. The code first read the status and then waited for the bank. Both saw "waiting".

## Build it

Carry on in `support-agent`, with yesterday's exercise finished. If you skipped it, copy its three files now. The stand-in must be running.

### 1. A budget around the model

```ts title="src/lib/budget.ts" src="code/budget.ts"
```

**What each part does**

- `withBudget` returns a function that looks exactly like `chat`. So yesterday's loop has a budget now, and you didn't change a line of it.
- The three checks come first, and the model is called last.
- `now` can be replaced, so a test doesn't have to wait.
- `BudgetError` has its own class. Later, we want to treat "budget used up" differently from "Ollama isn't running".

React has a similar idea: a higher-order component adds something without touching what's inside.

### 2. Step 1: sort the message

```ts title="src/lib/classify.ts" src="code/classify.ts"
```

**What each part does**

- `z.enum` allows three labels, and nothing else.
- `format` asks Ollama for JSON in this shape, as on Day 3. The code checks it anyway.
- `catch` turns every unreadable reply into `other`.

### 3. The workflow

```ts title="src/lib/workflow.ts" src="code/workflow.ts"
```

**What each part does**

- `limited` is used by both steps, so they share one budget.
- `ALLOWED` is the whole routing table. TypeScript complains if you add a label and forget its path.
- For `order`, the model doesn't even know that `check_refund` exists.
- `toPerson` is the exit for everything unusual. It keeps the reason for your logs.
- A real failure, such as "Ollama isn't running", is passed on. That's a problem for you and not a ticket for support.

### 4. Try it

```ts title="scripts/ticket.ts" src="code/ticket.ts"
```

```powershell title="PowerShell"
npm run ts scripts/ticket.ts asha "Can I get my money back for A1002?"
npm run ts scripts/ticket.ts asha "Do you like pizza?"
npm run ts scripts/ticket.ts asha "BADJSON refund A1001"
npm run ts scripts/ticket.ts asha "LOOP order A1001"
```

```text title="Output with the stand-in (the last three)"
kind: other
Handed to a person (not about an order or a refund)

kind: other
Handed to a person (not about an order or a refund)

kind: order
Handed to a person (too_many_turns)
```

For A1002, you see that a refund isn't allowed, with the reason "charged 33 days ago, the limit is 7". That decision came from your code, not from the model.

Look at `BADJSON` again. The message was about a refund, but the label couldn't be read. A person gets it. That's slower for this customer, and never dangerous.

### 5. Test it

```ts title="tests/workflow.test.ts" src="code/workflow.test.ts"
```

```powershell title="PowerShell"
npm test
```

The third test is the hard stop. With three calls allowed, step 1 uses one and step 2 gets two. Then it's over.

:::note{title="How this was tested"}
Everything was run with the stand-in, which sorts messages by looking for words like "refund". How well a real model sorts them isn't known. To find out, use Day 14's method: write 30 messages with the right label, and count.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| Everything becomes `other` | Print the model's reply. Is it JSON? Is `format` sent? |
| `more than 6 model calls` for easy questions | Look at the steps. Is the model repeating a tool? |
| "took longer than" on a slow computer | Measure a normal run first, then raise `maxMs` |
| A type error in `ALLOWED` | You added a label. Decide on its path |

## Exercise

**The problem.** When a refund is allowed, the model should be able to **ask** for it. A person must approve. And two people who click at the same moment must not cause two refunds.

**Your task.** Write a class `Approvals` in `src/lib/approvals.ts`:

1. `propose(customerId, orderId)` saves a proposal and refunds nothing. Asking twice gives the same proposal.
2. `approve(id, staffName)` checks the rules **again**, then refunds.
3. Two approvals at the same moment cause exactly **one** refund.
4. If the refund fails, the person gets a clear message without private details, and the proposal can't be approved again by accident.

The real refund is passed in as a function, so a test can count how often it runs.

**Expected result.** Four tests that pass. One of them approves twice at the same time with `Promise.all`.

**A way to start.** Write down every status that a proposal can have. Then write which steps between them are allowed.

:::hint{title="Hint 1: the statuses"}
Waiting, working, done, refused, failed.
:::

:::hint{title="Hint 2: two clicks"}
JavaScript runs one piece of code at a time, until it reaches an `await`. So change the status to "working" **before** the first `await`.
:::

:::hint{title="Hint 3: after a failure"}
Did the money move or not? You can't know. So don't go back to "waiting".
:::

:::solution{title="Show the solution"}
```ts title="src/lib/approvals.ts" src="code/approvals.ts"
```

```ts title="tests/approvals.test.ts" src="code/approvals.test.ts"
```

Delete the line `proposal.status = "working"` and run the tests. The one with two people fails, because both approvals pass the check before the first one is finished. Put it back.

This works for **one** server that keeps its list in memory. With a database, the same idea is one SQL command: `UPDATE ... SET status = 'working' WHERE id = $1 AND status = 'waiting'`. Only one of two clicks changes a row. Real payment services also accept an **idempotency key**, so that a repeated request isn't paid twice.
:::

**Want more?** Add a tool `request_refund` that calls `propose`. What should its description say, so that the model tells the customer "requested" and never "done"? You'll need this on Day 21.

## Revision

**Remember these five things**

1. In a workflow the code chooses the steps. In an agent the model does.
2. Take the simplest thing that works.
3. The model gives a label, and your code decides what it means. Every doubt goes to a person.
4. One run has one budget: calls, tokens and time.
5. For risky actions, the model proposes, a person approves, and the code does it once.

**Key words**

| Word | Meaning |
| --- | --- |
| Workflow | Steps in an order that your code decides |
| Agent | A model that chooses its next step, usually with tools |
| Router | A step that sorts the input and picks a path |
| Budget | The hard limit for one run |
| Human in the loop | A person must approve before something happens |
| Idempotent | Doing it twice has the same effect as doing it once |

**Before Day 17, make sure you can**

- say for three apps that you know whether they need an agent
- explain why both steps share one budget
- explain why the rules are checked again at approval

**Do this now:** draw one task from your own work as a workflow with at most three steps. Mark the step where a person must decide.
