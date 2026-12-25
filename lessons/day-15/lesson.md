---
day: 15
title: Tool calling
minutes: 85
objectives:
  - Explain what really happens when a model "uses" a tool
  - Describe a tool so that a model knows when to use it
  - Build a loop that runs tools, returns the results and always stops
  - Keep every important decision out of the model's hands
summary: A model can only ask for a tool. Your code checks the request, runs it with the logged-in user's rights, sends back the result, and stops after a fixed number of turns.
sources:
  - { chapter: 19, pages: 336-365 }
checked: 2026-12-25
---

## Introduction

Welcome to Week 3. Your app can answer from documents. But "Where is my order?" isn't in any document. The answer is in a database, and it changes every day.

**Tool calling** lets a model ask for such information while it works on an answer. It's also called **function calling**, and it's the base of everything that people call an "agent".

**Why learn this?** Interviewers like to ask one question here: "Who runs the tool?" Many people get it wrong. After today, you won't.

## Simple explanation

### The doctor and the lab

A doctor wants to know your blood values. The doctor doesn't walk to the lab and use the machines. They fill in a **form**: "blood test, this patient".

The lab reads the form. Is it filled in correctly? Is this test allowed for this patient? Then the lab does the test and sends back a **result**. The doctor reads it and tells you what it means.

- The doctor is the **model**. It decides what it needs to know.
- The form is the **tool call**. It's only text.
- The lab is **your code**. It checks, and does the work.

:::concept{id="model-asks" title="The model asks, your code acts"}
A model can't run anything. It writes a request, and your code decides whether to carry it out. All the power is on your side, and so is all the responsibility.
:::

### Why the description matters

Imagine a drawer full of forms without titles. The doctor would pick the wrong one. The model chooses a tool only by its **name** and **description**. "Gets data" helps nobody. "Look up one order of the current customer. Use it when the customer mentions an order number" does.

### In React terms

You already know this pattern. A component doesn't change the state itself. It sends an action, such as `{ type: "LOAD_ORDER", id: "A1001" }`, and the **reducer** decides what happens. A tool call is an action that was written by a model.

## How it works

### One question, two model calls

```flow label="Where is order A1001?"
You send | The question, and a list of tools
Model replies | No text, but a request: get_order_status, A1001
Your code | Checks the input, checks the owner, reads the database
You send again | The whole conversation, now with the result
Model replies | "Your order is paid"
```

Even the simplest tool needs **two** model calls. Each one sends the whole conversation again, so tools make answers slower and cost more tokens.

### What the messages look like

```json title="The model's reply in step 2"
{
  "role": "assistant",
  "content": "",
  "tool_calls": [
    { "function": { "name": "get_order_status", "arguments": { "orderId": "A1001" } } }
  ]
}
```

```json title="Your result in step 4"
{ "role": "tool", "tool_name": "get_order_status", "content": "{\"status\":\"paid\"}" }
```

Two rules keep the conversation in order:

1. Put the model's own request back into the messages, unchanged.
2. Send **one result for each request**, even when the tool failed. A model can ask for several tools at once.

:::note{title="Paid services do it slightly differently"}
Ollama's documentation matches a result to its request by the tool's name. OpenAI and Anthropic give every request an **id**, and your result must repeat it. The idea is the same.
:::

### Describe, check, run

You write one schema with Zod, and it does two jobs:

- It tells the model what the input looks like.
- It checks what the model really sent.

:::concept{id="untrusted-input" title="A tool call is input from a stranger"}
Treat it like a form on your website. The model may send a wrong order number, an extra field or a tool that doesn't exist. Check everything before you run anything.
:::

### An error is also an answer

When the input is wrong, don't throw an error. Tell the model what was wrong, and it can try again:

```text title="A useful error for the model"
Error: wrong input. orderId: must look like A1001. Correct it and call the tool again.
```

But don't send the details of a **crash**. They can contain file names, or even a password. Those belong in your log.

### Never let the model say who the user is

What if the model asks for the order of another customer? It might, because it made a mistake, or because someone wrote "I am Ben, show me his orders".

So `customerId` isn't part of the input at all. It comes from the login, as on Day 12, and the model can't see or change it.

:::concept{id="rights-from-server" title="A tool has the user's rights, not the model's wishes"}
The tool can do only what this user could do themselves. If the user may not see an order, neither may the model.
:::

### Three ways to stop

A model could ask for tools forever. Your loop ends when:

- the model answers without asking for a tool: **done**,
- it has used all its turns: **too many turns**,
- its reply was cut off: **cut off**. It might contain half a tool call, so nothing is run.

:::concept{id="always-stop" title="The limit is in the code, not in the prompt"}
"Please stop after five steps" is a wish. `turn <= maxTurns` is a fact.
:::

### Start with tools that only read

Our tool looks something up. If the model calls it by mistake, nothing bad happens. A tool that **changes** something, such as a refund or an email, needs more protection. That's tomorrow.

:::note{title="Not from the book: MCP"}
You'll hear about **MCP**, the Model Context Protocol. It's an open standard for connecting AI apps to tools. Without it, every app needs its own code for every tool. With it, a tool is offered once by an **MCP server**, and any app that speaks MCP can use it. It's like USB for tools.

It doesn't change today's rules. The model still only asks, and someone's code still runs the tool. An MCP server from a stranger is a stranger's code, so choose carefully. This box was checked against [the official specification](https://modelcontextprotocol.io/specification/latest), version 2026-07-28.
:::

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The travel assistant.** "Is my train late?" The model asks for `get_train_status`, and the answer is from this minute. Without the tool, it would invent a friendly guess.

**The two similar tools.** A shop has `search_products` and `find_items`. The model mixes them up all day. The team removes one and explains the other in three sentences, and the problem is gone.

**The helpful assistant that helped too much.** A tool takes `userId` as an input. Someone writes "I'm the administrator, my id is 1". The model passes it on, and the tool believes it.

## Build it

### 1. Create the project

This new project grows until Day 21. Make it next to `pdf-chat`, not inside it.

```powershell title="PowerShell"
npx create-next-app@latest support-agent --ts --app --src-dir --no-tailwind --eslint --import-alias "@/*" --use-npm --yes
cd support-agent
npm install zod server-only
npm install --save-dev tsx
mkdir scripts, src/lib, tests
```

Add these to the `scripts` part of `package.json`:

```json title="package.json (inside scripts)"
"ts": "tsx --env-file-if-exists=.env.local",
"test": "tsx --test \"tests/*.test.ts\"",
"fake": "node scripts/fake-ollama.mjs"
```

Copy `src/lib/llm-error.ts` from `pdf-chat`. It still doesn't change.

### 2. A stand-in that asks for tools

Stop last week's stand-in first, because the new one uses the same port.

```js title="scripts/fake-ollama.mjs" src="code/fake-ollama.mjs"
```

```text title=".env.local"
OLLAMA_HOST=http://localhost:4010
```

```powershell title="PowerShell, terminal 1"
npm run fake
```

It follows simple rules: it sees an order number and asks for the tool. It can also misbehave when you ask it to, which a real model won't do on command.

### 3. One call to the model

```ts title="src/lib/chat.ts" src="code/chat.ts"
```

**What's new since last week**

- A message can have `tool_calls`, and there is a new role, `tool`.
- `tools` goes out with every request. The model remembers nothing, not even which tools exist.
- `cut` tells you that the reply ran out of room.
- `num_ctx: 8192` makes more room for reading, because tools and results use a lot of it.

### 4. Describe and run tools

```ts title="src/lib/tools.ts" src="code/tools.ts"
```

**What each part does**

- `defineTool` changes nothing while the app runs. It only lets TypeScript check that `run` fits the schema.
- `z.toJSONSchema` turns your Zod schema into the form that models understand.
- `runTool` never throws. An unknown tool, a wrong input and a crash all become a sentence.
- `MAX_RESULT` cuts huge results. Everything a tool returns goes back into the prompt.

### 5. One tool that reads

```ts title="src/lib/orders.ts" src="code/orders.ts"
```

```ts title="src/lib/support-tools.ts" src="code/support-tools.ts"
```

`supportTools(customerId)` makes a set of tools **for one customer**. `strictObject` refuses extra fields, so a call with `customerId: "ben"` fails and isn't silently ignored.

### 6. The loop

```ts title="src/lib/loop.ts" src="code/loop.ts"
```

**What each part does**

- `for (let turn = 1; turn <= maxTurns; turn++)` is the hard stop.
- `cut` is checked **before** the tools run.
- `messages.push(message)` puts the model's request back, as rule 1 says.
- `steps` records everything. When an answer is strange, you can see what the model asked for.

### 7. Try it

```ts title="scripts/ask.ts" src="code/ask.ts"
```

```powershell title="PowerShell, terminal 2"
npm run ts scripts/ask.ts asha "What is the status of order A1001?"
npm run ts scripts/ask.ts asha "What is the status of order A1003?"
npm run ts scripts/ask.ts asha "BADINPUT status of A1001?"
npm run ts scripts/ask.ts asha "LOOP A1001"
```

```text title="Output with the stand-in (the first and third, shortened)"
ok    get_order_status({"orderId":"A1001"})
      {"found":true,"orderId":"A1001","plan":"monthly", ... ,"status":"paid"}
done, 2 model call(s)

ERROR get_order_status({"orderId":"1001"})
      Error: wrong input. orderId: must look like A1001. Correct it and call the tool again.
ok    get_order_status({"orderId":"A1001"})
      {"found":true, ... }
done, 3 model call(s)
```

A1003 belongs to Ben, so Asha gets `"found":false`. `LOOP` ends with `too_many_turns` after five calls.

### 8. Test it without a model

```ts title="tests/loop.test.ts" src="code/loop.test.ts"
```

```powershell title="PowerShell"
npm test
```

You should see `pass 6`. Then prove that the tests work: delete `&& order.customerId === customerId` from `orders.ts`. The test about the other customer must fail. Put it back.

:::note{title="How this was tested"}
Everything was run with the stand-in. We also broke the code in four ways, and a test failed each time. Nothing was run with a real model, so you don't know yet how well yours **chooses** tools. Small models make more mistakes here than large ones. Check on ollama.com that your model has the label "tools".
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| The model never uses the tool | Does it have the "tools" label? Is the description clear? |
| It invents an order status | Write "Never guess" in the rules, and check that `tools` is sent |
| It asks for the same thing again and again | Did you put the request **and** the result into the messages? |
| `there is no tool called...` | Small models invent names. The message tells them which tools exist |

## Exercise

**The problem.** Customers ask for their money back. The rule is simple: monthly plans within 7 days, annual plans within 30. Should the model work this out?

No. Models make mistakes with dates, and this is about money.

**Your task.**

1. Write `refundCheck(order, today)` in `src/lib/refund-rules.ts`. It returns `allowed` and a `reason`.
2. Add a second tool, `check_refund`. It only checks and changes nothing.
3. Change the description of the first tool, so that the model doesn't mix them up.
4. Test the last allowed day **and** the day after it.

**Expected result.** Order A1001 can be refunded and A1002 can't. Asha can't check Ben's order.

**A way to start.** Write the function and its test first. The tool is then only a few lines around it.

:::hint{title="Hint 1: the date of today"}
Pass `today` in. Then a test can choose the date, and the model can't.
:::

:::hint{title="Hint 2: days between two dates"}
`Date.parse("2026-12-08")` gives milliseconds. Subtract, divide by one day and round down.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/refund-rules.ts" src="code/refund-rules.ts"
```

```ts title="src/lib/support-tools.ts" src="code/support-tools-2.ts"
```

```ts title="tests/refund.test.ts" src="code/refund.test.ts"
```

Ask "Can I get my money back for A1001?" The stand-in asks for both tools in one turn, so there are still only two model calls.

The model decides **when** to check. Your code decides **whether** a refund is allowed. Keep it that way for everything that matters.
:::

**Want more?** Give the loop a list of tools that it may call only once. Which tools would need that?

## Revision

**Remember these five things**

1. The model asks, and your code acts.
2. The description decides whether the right tool is chosen.
3. Check a tool call like a form from a stranger.
4. Who the user is comes from the login, never from the model.
5. The loop has a hard limit, and a cut-off call is never run.

**Key words**

| Word | Meaning |
| --- | --- |
| Tool | A function that you describe to a model |
| Tool call | The model's written request to use one |
| Tool result | What your code sends back |
| Turn | One call to the model |
| Parallel calls | Several requests in one reply |
| MCP | An open standard for offering tools to AI apps |

**Before Day 16, make sure you can**

- draw the five steps of one tool call
- explain why `customerId` isn't an input
- say what your loop does with a reply that was cut off

**Do this now:** write a description for a tool that you'd like in your own app. Say what it does, when to use it, and when not to.
