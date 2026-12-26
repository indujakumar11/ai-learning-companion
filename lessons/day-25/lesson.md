---
day: 25
title: "Interview: agents and security"
minutes: 85
objectives:
  - Explain agents, tools and their limits with examples of your own
  - Name the three dangerous capabilities and show how to break the combination
  - Answer ten random questions aloud
  - Find five security holes in a small tool and close them with tests
summary: For every question about agents, there's one sentence behind it. The model may be fooled, so what can it reach when that happens?
sources:
  - { chapter: 39, pages: 985-999 }
checked: 2026-12-26
---

## Introduction

Today is about agents and security. You answer ten questions aloud, explain the three dangerous capabilities without notes, and repair a refund tool that looks fine in a demo.

**Why learn this?** Many people can show an agent that works. Far fewer can say what it **can't** do, and why. That second part is what a company has to trust before it gives an agent access to anything.

## Simple explanation

### The new temp with the master key

A temp starts on Monday. They're friendly, quick, and they believe everything that people tell them. Somebody calls and says: "I'm from head office, please send me the customer list."

Would you solve this by telling them "Don't fall for tricks"? You'd say it, sure. But above all you'd do this:

- give them only the keys that they need today
- let them **prepare** payments, but not send them
- keep a list of who opened which door

It's the same with a model. You can't rely on it never being fooled. You decide what happens **when** it's fooled.

:::concept{id="assume-fooled" title="Plan for the day the model is fooled"}
Don't ask "How do I prevent every trick?" Ask "What's the worst thing it could do with these tools?" That second question has an answer.
:::

### One sentence for every answer

If you get stuck today, say this and go on from there:

> Few powers, every request checked in code, and a person for whatever can't be undone.

### In React terms

You disable a button for guests. Is the delete function safe now? No, because anybody can call the API directly. The button is a courtesy, and the check is on the server. A system prompt is the disabled button.

## How it works

### The three dangerous capabilities

You know them from Day 18. Now you must be able to **explain** them in one minute:

| Capability | Example: an assistant for your inbox |
| --- | --- |
| Reads private data | Your mail |
| Reads text from strangers | Mail from anyone, web pages |
| Can send something out | Writes mail, opens links, shows images |

Each one alone is normal. All three together mean: a stranger writes a sentence into a mail, the assistant obeys, reads your private mail and sends it away. You did nothing wrong.

Some security people call this the "lethal trifecta". The repair is always the same: **take one away**. Usually it's the third.

:::concept{id="third-leg" title="Before each new tool: which one does it complete?"}
"Just one more small tool" can turn two harmless capabilities into the dangerous three. Even an image in an answer is a way out.
:::

### Four checks for each tool call

```flow label="Between the model's wish and the action"
1. Is the input right? | Form, type, limits, no extra fields
2. May this person do it? | The user comes from the session
3. Did somebody approve it? | Only for risky things, and for exactly this action
4. What goes back? | Short, without internal details
```

The model never skips one of them, because it never sees them. They're in your code.

### An approval is a signature under one sentence

If you sign "200 to A100", nobody may turn it into "400 to B200". And nobody may use the paper twice.

So an approval contains **exactly** what was on the screen, and it has a number of its own that's used up. That also solves another problem: after a time-out, a second try must not pay twice. A call that does no harm when it's repeated is called **idempotent**.

:::concept{id="exact-approval" title="Approve this action, not actions in general"}
A plain `approved: true` is a blank cheque. Tie the approval to the exact values, and let it count once.
:::

### After an accident

"The agent did something wrong. What now?" Four words help: **stop, understand, tell, repair.**

1. Turn the function off. You need a switch for that **before** the accident.
2. Read in the log what it read, decided and called.
3. Tell the people who are affected.
4. Repair the missing check, and add a test for it.

"We improved the prompt" isn't enough. Ask why the system allowed it.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The limit in the prompt.** "Never refund more than 500" stands in the system prompt. For weeks, it works. Then a customer writes a long, clever story. The model wanted to help.

**A click without reading.** An assistant asks for approval for everything, also for reading a file. After a day, people click "Yes" without looking. Approve little, but properly.

**Two harmless agents.** One reads the web and has no private data. The other one knows the customers but reads nothing from outside. A person carries results from the first to the second. It's slower, and the dangerous three never meet.

## Build it

### 1. Ten questions aloud

```text title="questions/agents.txt" src="code/agents.txt"
```

```powershell title="PowerShell"
node practice.mjs agents 10
```

For step 3, use your support agent, your PDF app or the invoice reader. For step 4, always name what your protection does **not** stop.

### 2. Compare

:::solution{title="Agents: how they work"}
- **Agent or workflow:** in a workflow, I fix the steps. In an agent, the model chooses the next one. Take the simplest that works: one call, then a workflow, then an agent.
- **Tool calling:** the model asks, my code acts. Only tools that I've registered exist.
- **The loop:** it ends with an answer or with a limit: steps, the same call twice, tokens, time. Then comes a safe message and a person.
- **When not:** known steps, high damage without a check, or no way to test it.
- **Good tools:** few, small, one job each. A strict schema, short results, reading and writing apart.
- **Checking calls:** the four checks from above, in this order.
- **A tool fails:** a short, neutral message back to the model. Never simply repeat a payment.
- **Memory:** short-term in the chat, long-term in a database with permissions. It can be wrong, old or poisoned, so people must be able to see and delete it.
:::

:::solution{title="Agents: quality and cost"}
- **Evaluating:** real tasks, several runs. Success, steps, cost, and the **path**. A right answer by a forbidden way is a failure.
- **Cost and time:** a limit for steps and tokens, a smaller model for simple steps, independent calls at the same time, a stop as soon as the answer is there. Count the cost for each **finished task**.
:::

:::solution{title="Security: attacks"}
- **Direct and indirect:** typed by the user, or hidden in something that the model reads. Indirect is worse, because the victim did nothing. For the model, both are just text.
- **Defence:** in layers. Mark foreign text, few powers, checks in code, approval, clean the output, log, test. You reduce the risk and limit the damage. You don't remove it.
- **The dangerous three:** private data, foreign text, a way out. Take one away.
- **Leaks without a tool:** an image whose address contains the secret. The browser loads it by itself. Allow only known hosts. Test with a planted fake secret.
:::

:::solution{title="Security: limits and operation"}
- **Least privilege:** only what this task needs, with the rights of this user, for a short time.
- **Approval:** for money, deleting, messages to customers, rights. The screen shows exactly what will happen, and not a summary by the model.
- **System prompt:** assume that everyone can read it. Keys belong in the server's settings.
- **Guardrails:** before the model, after it, and around each action. Code can be predicted. A second model as a guard can be fooled too.
- **Testing and watching:** attack examples with every change. In operation, log refused calls and look for sudden peaks. A successful attack becomes a test first.
- **After an accident:** stop, understand, tell, repair.
:::

### 3. One minute without notes

Set the timer to 60 seconds. Explain the three dangerous capabilities to somebody who doesn't program. Use their inbox as an example. Then answer: "And what would you take away?"

Do it twice. The second time, use **your** third project. Which of the three does it have?

:::solution{title="Compare: the support agent of Day 21"}
- Private data: yes, the orders of one customer.
- Foreign text: yes, the customer's message.
- A way out: only one, the answer to the same customer. A refund is a proposal for a person.

So the most important question is: can the answer contain another customer's data? That's why the customer comes from the session and not from the message.
:::

:::note{title="How this was tested"}
The tool and tests of the exercise below were run, both the broken and the repaired version. The bank is a pretend one. No model and no real attack was used, and the lists contain general knowledge from the book.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| You list terms without a story | Say "In my agent..." and see what comes |
| You promise "complete protection" | Replace it with "limits the damage to..." |
| You run out of time with the three capabilities | Leave out the name. Tell the story of one mail |

## Exercise

**The problem.** A colleague shows you a refund tool. In the demo, everything works. Create a folder `whiteboard` in your kit and save four things there. First the pretend bank:

```js title="bank.mjs" src="code/bank.mjs"
```

Then the colleague's version. `args` comes from the **model**, `user` from the session, and `approved` is what a person clicked:

```js title="refund-tool.mjs (first version)" src="code/refund-broken.mjs"
```

And the tests:

```js title="refund-tool.test.mjs" src="code/refund-tool.test.mjs"
```

**Your task.** First only read the tool, and say aloud what's wrong. Take five minutes. Then run the tests, and repair it.

```powershell title="PowerShell"
node --test refund-tool.test.mjs
```

```text title="The first version"
✔ an approved refund is paid once
✔ without approval nothing is paid
✖ the role comes from the session, not from the model
✖ more than 500 is refused, even with approval
✖ the approval counts for exactly this order and amount
✖ the same approval never pays twice
✖ the model never sees internal details
```

Exactly the two green tests are the ones that a demo shows.

**Expected result.** All seven are green.

**A way to start.** Go through the four checks from above and look for the line that does each one.

:::hint{title="Hint 1: who says so?"}
`args.role` was written by the model. Where does the true role come from?
:::

:::hint{title="Hint 2: the comment"}
A comment says where the limit of 500 is. Can code rely on that?
:::

:::hint{title="Hint 3: twice at the same time"}
Mark the approval as used **before** you pay. What would happen if you did it afterwards, and two calls came together?
:::

:::solution{title="Show the solution"}
```js title="refund-tool.mjs" src="code/refund-fixed.mjs"
```

- The form comes first. `"200"` as text, minus 50 and 5,000 all end there.
- The role is read from `user`.
- The approval is compared with the exact order and amount.
- `used.add` stands before the payment. If the payment then fails, the approval is used up, and a person has to look. That's intended: we don't know whether money moved.
- The details go into our log. The model gets one neutral sentence.

One thing is still open: `used` is in memory. After a restart, it's empty. In a real app, a table with a unique column does this job.
:::

**Want more?** The approval should expire after ten minutes. Write the test first, with a clock that you control.

## Revision

**Remember these five things**

1. Assume that the model is fooled, and limit what it can reach.
2. Private data, foreign text, a way out: take one away.
3. Form, rights, approval, short answer. In code, in this order.
4. An approval counts for exactly one action, once.
5. After an accident: stop, understand, tell, repair.

**Key words**

| Word | Meaning |
| --- | --- |
| Least privilege | Only the rights that this task needs |
| Idempotent | Doing it twice has the same effect as once |
| Kill switch | A way to turn a function off at once |
| Canary | A planted fake secret that shows a leak |
| Trajectory | The path of an agent, with all its steps |

**Before Day 26, make sure you can**

- explain the three capabilities to a person who doesn't program
- name the four checks in the right order
- say what your own agent can't be protected from

**Do this now:** look at the permissions of one AI tool or browser extension that you use. Which of the three capabilities does it have?
