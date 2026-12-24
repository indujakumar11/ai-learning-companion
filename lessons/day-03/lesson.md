---
day: 3
title: Structured output
minutes: 85
objectives:
  - Describe data once and use it for types, checking and the model
  - Ask Ollama for JSON that follows a schema
  - Handle a bad reply with a limited number of retries
  - Explain why a correct shape can still hold a wrong fact
summary: Ask for JSON with a schema, check every reply with the same schema, retry a limited number of times, and remember that a valid shape can still hold a wrong fact.
sources:
  - { chapter: 4, pages: 51-64 }
checked: 2026-12-24
---

## Introduction

Yesterday the model answered with a single word, and your code checked it against a list. Most features need more than one word. An invoice reader needs a number, a currency, a list of lines and a total.

**Structured output** means asking the model for data in a fixed shape, usually JSON, and refusing anything that doesn't fit.

**Why learn this?** Code can't use a friendly paragraph. This is the step that turns a model from something people chat with into a part of your program.

**Where you meet it.** Reading invoices and CVs, filling in forms, sorting tickets, and choosing which tool an agent should use (Day 15).

## Simple explanation

### A form, not a letter

Ask someone to "write to us about your problem" and every letter will be different. Hand them a form with boxes, and you always know where to find the email address.

A **schema** is that form. It says which boxes exist, what type of value goes in each, and which may be empty.

### Three jobs, one description

Without a schema library, you would describe the same data three times: a TypeScript type for your editor, a check for when the program runs, and an explanation for the model. Sooner or later they disagree.

**Zod** is a library that lets you write the description once and use it for all three.

:::concept{id="one-schema" title="One schema, three uses"}
From one Zod schema you get the TypeScript type, the check that runs on real data, and the JSON Schema that you send to the model.
:::

### Why TypeScript isn't enough

TypeScript checks your code while you write it. Its types are gone when the program runs. `JSON.parse(text) as Ticket` checks nothing. It only tells TypeScript to trust you.

It's like putting a "fragile" sticker on a parcel. The sticker doesn't change what is inside. Zod opens the parcel and looks.

### A tidy form can hold a wrong answer

A form can be filled in neatly with the wrong phone number. In the same way, `urgency: 4` can have the perfect shape and still be a poor judgement.

:::concept{id="shape-not-truth" title="The right shape is not the truth"}
A schema proves that the data has the right form. It can't prove that the data is right. Check important facts separately.
:::

## How it works

```flow label="From email to checked data"
Schema | You describe the data once, in Zod
Request | The schema goes to Ollama in the format field
Reply | Text that should be JSON in that shape
Parse | JSON.parse turns the text into a value
Check | safeParse accepts it, or lists what is wrong
Use it | Or send the problems back and try once more
```

### What `format` does

Ollama's `/api/chat` accepts a **JSON Schema** in the `format` field. JSON Schema is a standard way to describe the shape of data. `z.toJSONSchema` creates one from your Zod schema.

Ollama then steers the model towards that shape. Its documentation also suggests describing the shape in the prompt, which gives the model more to work with.

:::note{title="Local models only, for now"}
Ollama's [structured outputs page](https://docs.ollama.com/capabilities/structured-outputs) says that its cloud models don't support this yet. Models running on your own computer do.
:::

### Why check it again?

You asked for the right shape, so why check? Because several things can still go wrong:

- The reply reached the token limit and was cut off in the middle.
- The model, the Ollama version or the provider changed.
- Your schema has a rule that JSON Schema can't express, such as "the total equals the sum of the lines".

Treat the reply like any other data from outside your program.

### What to do with a bad reply

| What happened | What to do |
| --- | --- |
| Not valid JSON, or the wrong shape | Tell the model exactly what was wrong, and ask once more |
| Cut off at the limit | Don't repeat the same call. Raise the limit or ask for less |
| Still wrong after the last attempt | Stop, and show an error or send it to a person |

:::concept{id="bounded-retry" title="Always limit retries"}
Give the model the exact error and one more chance. Then stop. A loop without a limit can run for ever, and every attempt costs time or money.
:::

### Designing a good schema

- **Use a fixed list** (`z.enum`) when you know the possible values. "Bug", "bug" and "defect" can't all appear.
- **Prefer `nullable` to optional.** A required box that may contain `null` makes the model say "there is no email". A missing box could mean anything.
- **Describe unclear fields** with `.describe(...)`. Zod copies the description into the JSON Schema.
- **Give the model a way out**, such as `other` or `null`. Otherwise it has to invent something.
- **Keep it small.** Small models do better with few fields and little nesting.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**An invoice reader.** The model returns the lines and the total. Code adds up the lines. If they don't match, a person looks at the invoice.

**A CV form.** An applicant uploads a CV and the form fills itself in. Missing details come back as `null`, so the box stays empty and the applicant can fill it in. Nothing is guessed.

**The invented email address.** A ticket has no address, but the schema demands a string. The model has to write something, so it writes a likely-looking address. Allowing `null` fixes the design, and searching for the address in the original text catches the rest.

## Build it

Carry on in the same folder. Steps 1 to 4 need no model.

### 1. Install Zod

```powershell title="PowerShell"
npm install zod
```

### 2. Describe a ticket

```ts title="scripts/ticket.ts" src="code/ticket.ts"
```

**What each part does**

- `z.enum([...])` allows only these four words.
- `.int().min(1).max(5)` allows whole numbers from 1 to 5.
- `.nullable()` means the box must be there, but may contain `null`.
- `z.infer` creates the TypeScript type. The schema and the type can share a name, because types and values live in separate worlds.

### 3. Try good and bad data

```ts title="scripts/schema-check.ts" src="code/schema-check.ts"
```

```powershell title="PowerShell"
npx tsx scripts/schema-check.ts
```

```text
Good reply: bug 4
Bad reply:
✖ Invalid option: expected one of "billing"|"bug"|"feature_request"|"other"
  → at category
✖ Invalid input: expected number, received string
  → at urgency
✖ Invalid input: expected string, received undefined
  → at customer_email
Sent to the model: {"type":"integer","minimum":1,"maximum":5,"description":"1 = can wait, 5 = customer cannot work"}
```

**What each part does**

- `safeParse` never throws. It returns either `success: true` with `data`, or `success: false` with `error`.
- `z.prettifyError` turns the problems into plain text. A person can read it, and so can the model.
- `const { $schema, ...jsonSchema }` removes a line that names the JSON Schema version. The model doesn't need it.

### 4. Ask, check, and try once more

First add `format` to the wrapper. Two lines change from yesterday: the `Options` type and the request body.

```ts title="scripts/llm.ts" src="code/llm.ts"
```

Now the helper that does the real work:

```ts title="scripts/ask-json.ts" src="code/ask-json.ts"
```

**What each part does**

- `ask` is passed in as an argument. The real program passes `chat`, and the test passes a pretend model.
- `<S extends z.ZodType>` lets it work with any schema, and `z.infer<S>` gives the result the right type.
- `doneReason === "length"` is checked first, because half a JSON document can't be repaired by asking again in the same way.
- On failure, `history` gets the bad reply **and** the exact problem. The model remembers nothing, so both must be sent.
- After the loop, it throws. It never returns data that failed the check.

Here is the test, with a pretend model that reads its answers from a list:

```ts title="scripts/ask-check.ts" src="code/ask-check.ts"
```

```powershell title="PowerShell"
npx tsx scripts/ask-check.ts
```

```text
Second request ended with:
That did not match the required format:
✖ Too big: expected number to be <=5
  → at urgency
Send the corrected JSON only.

All retry checks passed.
```

This is the most useful idea in today's code. You tested the difficult part, a model that misbehaves, without a model and without luck.

### 5. Read a real email

```ts title="scripts/read-ticket.ts" src="code/read-ticket.ts"
```

```powershell title="PowerShell"
npx tsx scripts/read-ticket.ts
```

You should get an object with four fields. The category, urgency and summary depend on your model.

The last `if` is a **truth check**. A schema can tell you that `customer_email` is a string or `null`. Only a search of the original email can tell you that nobody made it up.

:::note{title="Not run on a real model"}
Steps 3 and 4 were run as shown. Step 5 was tested with a small stand-in server and checked against Ollama's documentation. It was not run with a real model.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| "The reply was cut off" | Raise `maxTokens`, or make the schema smaller |
| "No valid reply after 2 attempts" | Read the last problem. Simplify the field it names, or describe it better |
| Values have the right shape but are wrong | Improve the prompt, add a truth check, or try a larger model |
| The model invents missing values | Use `.nullable()`, and say "never guess" in the rules |

## Exercise

**The problem.** Describe an invoice so that a wrong total is refused, even when its shape is perfect.

**Your task.** In `scripts/invoice.ts`, write a schema called `Invoice`:

1. `invoice_number`: text that is not empty.
2. `currency`: one of `INR`, `USD`, `EUR` or `GBP`.
3. `lines`: at least one line, each with a `description` and an `amount`.
4. `total`: a number that equals the sum of the lines, give or take 0.01.

Then check it with one correct invoice, one with a wrong total and one with no lines.

**Expected result.** Only the correct invoice is accepted. The wrong total gives a message that names `total`.

**A way to start.** Get rules 1 to 3 working first. Rule 4 compares two fields, so it can't belong to either one alone.

:::hint{title="Hint 1: a rule about the whole object"}
Zod objects have `.refine(check, { path, message })`. The check receives the whole invoice and returns true or false.
:::

:::hint{title="Hint 2: why not use ==="}
Try `0.1 + 0.2 === 0.3` in your browser console. Compare the *difference* with a small number instead.
:::

:::solution{title="Show the solution"}
```ts title="scripts/invoice.ts" src="code/invoice.ts"
```

```ts title="scripts/invoice-check.ts" src="code/invoice-check.ts"
```

```text
Correct total: true
✖ The total does not equal the sum of the lines
  → at total
No lines accepted: false
```

`refine` runs only in your code. JSON Schema has no way to say "the total equals the sum", so the model is never told about this rule. That is one more reason to check every reply, and to explain the rule in the prompt.

The numbers in the example are 0.1 and 0.2 on purpose. With `===`, the correct invoice would be refused.
:::

**Want more?** Pass `Invoice` to `askForJson` with the text of an invoice you write yourself. Then leave the total out of the text, and see what the model does.

## Revision

**Remember these five things**

1. Write one schema. Use it for the type, the check and the model.
2. TypeScript types don't exist when the program runs. `as Ticket` checks nothing.
3. Send the schema in `format`, then check the reply anyway.
4. Retry with the exact error, a limited number of times. Don't retry a cut-off reply unchanged.
5. A valid shape can still hold a wrong fact. Check facts separately.

**Key words**

| Word | Meaning |
| --- | --- |
| Schema | A description of the shape of some data |
| Zod | A library that checks data while the program runs |
| JSON Schema | A standard format for describing JSON |
| `safeParse` | Checks data and reports problems without throwing |
| Nullable | Must be present, but may be `null` |
| Bounded retry | Trying again, up to a fixed limit |

**Before Day 4, make sure you can**

- explain why `JSON.parse(text) as Ticket` is not a check
- say what `askForJson` does after a bad reply, and when it gives up
- give one example of data with the right shape and the wrong meaning

**Do this now:** add three lines to your log. Include one bad reply you saw, or one that worried you.
