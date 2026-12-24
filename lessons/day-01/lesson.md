---
day: 1
title: Set up and first call
minutes: 90
objectives:
  - Explain tokens, the context window and temperature in plain words
  - Explain why a chatbot must resend the whole conversation
  - Install Ollama and call a model running on your own computer
  - Explain why a confident answer can still be wrong
summary: A language model predicts the next small piece of text. It remembers nothing between calls, so your app keeps the conversation and sends it again each time.
sources:
  - { chapter: 1, pages: 9-20 }
  - { chapter: 2, pages: 21-37 }
checked: 2026-12-24
---

## Introduction

A **large language model** (LLM) is a program that continues text. You give it some text, and it works out what is likely to come next. ChatGPT, Claude and the model you will run today all work this way.

**Why learn this first?** Beginners meet the same three surprises: the bot forgets things, it makes things up, and it gives a different answer each time. None of these is a bug in your code. They follow from how the model works, and once you see why, you can design around them.

**Where you meet it.** Support chats, coding assistants, document search and invoice readers are ordinary apps with a model call inside. The model call is one step. Most of the engineering is in what surrounds it.

:::note{title="Start this before you read on"}
Install Ollama and begin the model download now (steps 1 and 2 of **Build it**). The download is about 5 GB, so let it run while you study.
:::

## Simple explanation

Think of the suggestions above a phone keyboard. You type "See you" and it offers "tomorrow". An LLM is a far more capable version of the same idea. It picks a next piece of text, adds it, and repeats until it decides to stop.

It became good at this during **training**, when it processed a huge amount of text and adjusted its internal numbers, called **weights**. After training, the weights stay fixed. Chatting with a model does not teach it anything.

### Tokens: the pieces it reads

A model does not read letters or words. It reads **tokens**: a short word, part of a long word, or a punctuation mark. "Hello" might be one token, and "unbelievable" might be three.

If you write React, think of bytes. You don't think in bytes while writing JSX, but you do when a payload is too big. Tokens are the same: limits, speed and prices are all measured in them.

### The context window: its desk

Picture a person working at a small desk. They can use only the papers on the desk. The **context window** is the size of that desk, measured in tokens. Your instructions, the conversation, any documents and *the answer itself* must all fit.

### No memory: a new helper every time

Now imagine that a new helper sits down at that desk for every single question. They are clever, but they know nothing about the last conversation. If they need to know what was said, you must put a transcript on the desk.

:::concept{id="stateless" title="The model has no memory"}
Each call starts from nothing. A chat only *seems* to remember because the app sends the earlier messages again, every time.

In React terms, this is **lifting state up**. The model is a child with no state. Your app is the parent that keeps the messages and passes them down on every call.
:::

### Temperature: how adventurous it is

At each step, the model gives every possible next token a score. **Temperature** controls how strictly it follows those scores. A low temperature nearly always takes the favourite. A high one gives the others more chance, so answers vary more.

Use a low temperature for jobs such as pulling an invoice number out of an email. Use a higher one for brainstorming.

## How it works

### One answer, step by step

```flow label="How a model writes an answer"
Your text | "The capital of France is"
Tokenizer | Cuts the text into tokens
Model | Scores every possible next token
Pick one | "Paris" is the favourite. Temperature affects the choice
Repeat | Add the token to the text and go again, until it stops
```

The model produces one token at a time, so a longer answer takes longer.

### What fills the window

```segments label="Everything shares one limit"
System rules | 1 | in
Earlier messages | 3 | in
Documents | 2 | in
New question | 1 | in
Answer | 2 | out
```

The first four are **input tokens**, which you send. The last is **output tokens**, which the model writes. If you fill the window with input, there is no room for the answer.

:::concept{id="window" title="Input and output share one limit"}
The context window covers everything you send **and** everything the model writes. Always leave space for the answer.
:::

Because you resend the history, every turn sends more tokens than the last. Long chats get slower, and in the end they no longer fit. The simplest fix is to drop the oldest messages. You will write that code in today's exercise.

**How many tokens is my text?** A common rule of thumb for English is about four characters per token. The source book plans with 2.5, which is more cautious. Each model counts differently, so treat both as estimates. Ollama reports the real count with every reply.

### What happens in one chat message

```flow label="One turn in a chat app"
Browser | Sends the message to your server, never straight to the model
Your server | Builds the full input: rules, recent history, new message
Model | Reads it all and writes an answer, token by token
Your server | Sends the answer back
Browser | Adds the reply to its list of messages
Next turn | Starts again. Your app remembers, the model does not
```

### Why it makes things up

A **hallucination** is an answer that sounds right but is false: a function that doesn't exist, or a quote nobody said. The model aims for *likely* text, and likely is not the same as true. When it lacks a fact, it can still produce a sentence that looks like one.

:::concept{id="hallucination" title="Fluent does not mean correct"}
A model's confident tone tells you nothing about whether it is right. Treat its output like unchecked user input.
:::

Writing "do not make things up" in a prompt helps a little. Good app design helps more:

- Put the real source text in the prompt (Days 8 to 14).
- Ask for answers in a fixed shape that code can check (Day 3).
- Let the model say "I don't know", and test that it does.
- Show sources, so a person can check.

### Where Ollama fits

**Ollama** is a free program that runs models on your own computer. It offers them through a small web server at `http://localhost:11434`, so you call it with `fetch`, just like any other API. It needs no account and no API key for local models.

| | Ollama on your computer | Paid service |
| --- | --- | --- |
| Cost | Your computer's power | Pay per token |
| API key | None | Required, and must stay secret |
| Your text | Stays on your computer | Sent to the provider |
| Quality | Good for learning and small apps | Usually stronger |

:::correction{title="Updated since the book: the default window"}
The book says Ollama's window is always 4,096 tokens by default. Ollama's [context length page](https://docs.ollama.com/context-length) now says it depends on your graphics memory: 4k tokens below 24 GB, 32k from 24 to 48 GB, and 256k at 48 GB or more. Most laptops are in the first group, so plan for about 4,000.
:::

## Real-world examples

These are typical designs, not descriptions of particular companies.

**A support chat that "forgets".** A customer gives their order number and then asks "when will it arrive?" The bot asks for the number again. The likely cause: the app sent only the newest message. The fix is in the app, not the model.

**An invoice reader.** The same invoice should give the same total every time, so the developer uses a low temperature and checks the numbers in code. You will build one as an option on Day 21.

**A coding assistant.** It suggests a library function that does not exist. The name looked likely, so the model wrote it. Running the code and its tests catches the mistake.

**Private notes.** A team wants to summarise notes that must not leave the building. A model running on their own machine makes that possible, usually with slower or weaker answers than a large paid model.

## Build it

You will run two small programs that need no model, then make your first real call.

### 1. Install Ollama

On Windows 10 (22H2) or later:

1. Download the installer from [ollama.com/download](https://ollama.com/download) and run it. You don't need to be an administrator.
2. Close every open terminal, then open a new PowerShell window. Old windows don't know the new command yet.
3. Check that it works:

```powershell title="PowerShell"
ollama --version
curl.exe http://localhost:11434
```

The second command should reply that Ollama is running. Type `curl.exe`, not `curl`, because in Windows PowerShell `curl` is a different command.

On a Mac, use the app from the same page.

### 2. Download a model

```powershell title="PowerShell"
ollama pull qwen3:8b
```

This is about 5 GB, and the book suggests 16 GB of RAM for it. On a smaller computer, use `llama3.2:3b` instead.

### 3. Make a project

You need [Node.js](https://nodejs.org). Choose the version marked LTS. The book used Node 22, and a newer LTS is fine.

```powershell title="PowerShell"
mkdir ai-day-1
cd ai-day-1
npm init -y
npm install --save-dev tsx
mkdir scripts
```

`tsx` runs a TypeScript file directly. The Next.js project comes on Day 4, when you need a web page.

### 4. Prove that the model has no memory

Save this as `scripts/stateless.ts`:

```ts title="scripts/stateless.ts" src="code/stateless.ts"
```

```powershell title="PowerShell"
npx tsx scripts/stateless.ts
```

```text
Call 1: Nice to meet you.
Call 2, only the new question: I don't know your name.
Call 3, with the history: Your name is Priya.
```

**What each part does**

- `type Message` is the shape nearly every chat API uses: who spoke, and what they said.
- `fakeModel` reads only its argument. Nothing outside the function stores anything, just like a real model.
- **Call 2** fails because the name was in call 1, and call 2 did not include it.
- **Call 3** works because `history` holds the first message, the reply and the new question, in order.

### 5. Watch temperature change the odds

```ts title="scripts/temperature.ts" src="code/temperature.ts"
```

```text
temperature 0.2: Paris 100%, Lyon 0%, Rome 0%, banana 0%
temperature 1: Paris 87%, Lyon 7%, Rome 4%, banana 1%
temperature 2: Paris 62%, Lyon 18%, Rome 14%, banana 7%
```

**What each part does**

- `scores` are invented. A real model scores many thousands of tokens.
- `v / temperature` is the whole trick. Dividing by a small number stretches the gaps between scores, and dividing by a large one shrinks them.
- `Math.exp` makes every value positive, and dividing by `sum` turns them into shares of 100%. This step is called **softmax**.

Percentages are rounded, so a line may not add up to exactly 100.

### 6. Call the real model

Keep everything about Ollama in one file. If you change model or provider later, only this file changes.

```ts title="scripts/llm.ts" src="code/llm.ts"
```

```ts title="scripts/hello.ts" src="code/hello.ts"
```

```powershell title="PowerShell"
npx tsx scripts/hello.ts
```

You should see one sentence about React hooks, then why it stopped and the token counts. The wording will differ on your computer.

:::note{title="Not run on a real model"}
These two files were checked against Ollama's documentation and tested with a small stand-in server. They were not run with a real model while writing this lesson.
:::

**What goes in**

- `messages` is the conversation so far. The role `system` is for rules, `user` is the person, and `assistant` is the model.
- `stream: false` asks for one complete reply. By default Ollama sends many small pieces, which you will use on Day 4.
- `think: false` asks the model to skip its written reasoning. That saves time and output tokens.
- `num_predict` is the most tokens the model may write.

**What comes back**

- `message.content` is the answer.
- `done_reason` says why it stopped. `stop` means it finished. `length` means it reached the limit and was **cut off**.
- `prompt_eval_count` and `eval_count` are the tokens in and out.

:::concept{id="server-only-calls" title="The browser never calls the model"}
In a real app, the browser calls **your server**, and your server calls the model.

A local Ollama server asks for no password, so don't open it to the internet. With a paid provider, calling from the browser would show your secret key to every visitor.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `ollama` is not recognized | Open a new terminal |
| Could not reach Ollama | Start the Ollama app |
| Model not found | Run the `ollama pull` command from the message |
| The first answer is very slow | Normal. The model is loading into memory |
| An empty answer that stopped because of `length` | Raise `num_predict` |

## Exercise

**The problem.** A long chat must be shortened to fit the window. Dropping the oldest messages also drops the very first one, which often holds the goal: "Help me plan a trip to Goa".

Here is the simple version. Save it as `scripts/trim.ts`:

```ts title="scripts/trim.ts" src="code/trim-start.ts"
```

**Your task.** Write `fitToWindowKeepingStart(messages, maxTokens)`:

1. Always keep the first message.
2. Fill the space that is left with the newest messages.
3. If the first message alone is too big, throw an error with a clear message.

**Expected result.** With ten messages of about 20 tokens each and a budget of 100, you keep message 1 and messages 7 to 10.

**A way to start.** Handle the first message on its own. Then ask which problem is left, and whether you already have a function that solves it.

:::hint{title="Hint 1: splitting the list"}
`const [first, ...rest] = messages` separates the first message from the others.
:::

:::hint{title="Hint 2: the budget"}
Work out what the first message costs and subtract it from `maxTokens`. What does a negative number tell you?
:::

:::solution{title="Show the solution"}
```ts title="scripts/trim-solution.ts" src="code/trim-solution.ts"
```

The first message is paid for up front. The rest is the original problem with a smaller budget, so `fitToWindow` does the work.

To check it:

```ts title="scripts/trim-check.ts" src="code/trim-check.ts"
```

```text
Message 1. | Message 7. | Message 8. | Message 9. | Message 10.
```

This still loses the middle of the chat. A real app might summarise the dropped messages into one short message.
:::

**Want more?** Write `scripts/check-setup.ts`. It should call `GET http://localhost:11434/api/tags`, which lists your downloaded models, and print "Ready" or the exact `ollama pull` command you need.

## Revision

**Remember these five things**

1. An LLM predicts the next token. It does not look facts up.
2. Limits, speed and price are measured in tokens.
3. The context window holds your input and the answer together.
4. The model has no memory. Your app keeps the conversation and sends it again.
5. Making things up is normal model behaviour. Design your app to reduce it and to catch it.

**Key words**

| Word | Meaning |
| --- | --- |
| Token | A small piece of text the model reads or writes |
| Weights | The model's internal numbers, fixed after training |
| Context window | The most tokens one call can hold, input and output together |
| Temperature | How strictly the model follows its favourite choices |
| Stateless | Remembers nothing between calls |
| Hallucination | A likely-sounding answer that is false |

**Before Day 2, make sure you can**

- explain to a friend why call 2 failed and call 3 worked
- say what `done_reason: "length"` means
- run `hello.ts` and read its token counts

**Do this now:** write three lines in a log. What worked, what broke, and what you don't understand yet. You will use these real stories in interviews on Day 26.
