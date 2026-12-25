---
day: 21
title: "Project: choose one and keep it small"
minutes: 75
objectives:
  - Choose a project that is small enough to finish and useful enough to show
  - Decide how much an AI may do by asking what a mistake costs
  - Use copied values, quotes and arithmetic to check what a model has read
  - Say what a support, HR, code search or sales assistant must never do alone
summary: Ask what a wrong answer costs before you ask what the AI can do. The model proposes or copies, and your code calculates, checks and decides.
sources:
  - { chapter: 30, pages: 732-811 }
  - { chapter: 31, pages: 812-877 }
  - { chapter: 32, pages: 878-892 }
  - { chapter: 33, pages: 893-904 }
  - { chapter: 34, pages: 905-917 }
  - { chapter: 35, pages: 918-933 }
  - { chapter: 36, pages: 934-952 }
checked: 2026-12-25
---

## Introduction

This is a 4-hour project day and the end of Week 3. You build **one** of two small apps:

- **Support agent:** a customer asks for a refund, the AI checks the rules and makes a request, and a person approves it. It continues your work from Days 15 and 16.
- **Invoice reader:** the text of an invoice becomes checked data. Everything doubtful is marked for a person.

This lesson helps you choose, and shows the ideas behind both. The **project build** below has the steps.

**Why learn this?** These two patterns, "AI acts with permission" and "AI reads and code checks", are behind a large part of the AI features that companies ask for.

## Simple explanation

### The new colleague

On the first day, you don't give a new colleague the company's bank card. You let them prepare things, and you sign. After a month without mistakes, they may do small things alone.

Treat an AI feature in the same way. The question isn't "Can it do this?" but **"What happens if it's wrong?"**

:::concept{id="cost-of-mistake" title="Start with the cost of a mistake"}
A wrong label costs two minutes. A wrong refund costs money. A wrong answer about a medicine can cost much more. The higher the cost, the more a person has to decide.
:::

### Copying is easier than calculating

Ask a friend to read an invoice to you over the phone. They'll do well at "What does it say next to Total?" They'll do worse at "What do the lines add up to, with tax, in your head?"

Models are similar. They're good at finding and copying, and less reliable at arithmetic. So let them **copy**, and let your code **calculate**.

### Show me where it says that

If your friend says "The total is 249.90", you can ask: "Read me the whole line." If the line isn't on the paper, something is wrong.

So we ask the model for each value **and** the line it comes from. Then the code looks whether this line really exists.

:::concept{id="value-and-quote" title="A value with its quote can be checked"}
Is the quote in the document? Is the value in the quote? Two simple comparisons find most invented values.
:::

### In React terms

Think of a reducer. The model may send an action, such as `{ type: "refund" }`. The reducer decides whether the state changes. The model never touches the state itself.

## How it works

### Three levels of work

| Level | The AI | A mistake costs | Good for |
| --- | --- | --- | --- |
| Sort | Gives a label | Minutes | Almost everything |
| Draft | Writes, a person sends | A careful look | Replies, summaries |
| Act alone | Answers or acts directly | Trust or money | Few, harmless topics |

Start at the top. Go one level down only when your numbers allow it. Many teams first let the AI work **silently**: it writes answers that nobody sees, and people compare them with their own.

### The support agent

```flow label="A refund, with four walls"
Message | From a customer whose id comes from a signed cookie
Label | Order, refund or other. "Other" goes to a person
Tools | check_refund, then request_refund
Guard | No request without a check in an earlier step
Output check | "It's refunded" is never shown
Person | Approves, and the rules are checked again
```

Notice where the model can decide: which tool to ask for, and how to say it. Everything else is code.

The refund guard has a detail that's easy to miss. The check must come from an **earlier turn**. If the model asks for "check" and "request" in the same reply, it hasn't seen the result of the check yet.

:::concept{id="policy-guard" title="An order of steps, enforced by code"}
"First check, then request" in a prompt is advice. A guard that looks at the steps so far makes it a rule.
:::

### The invoice reader

```flow label="From text to checked data"
Document | Plain text with a limited length
Model | Copies each value and its line, or says null
Compare | Is the line in the document, and the value in the line?
Read | Amounts become cents, dates become real dates
Calculate | Do the lines, the tax and the total fit together?
Result | "ok", or "check" with the reasons
```

Four decisions make it reliable:

- **`null` is allowed.** A form that must be filled in invites the model to invent something.
- **Money is counted in cents.** In JavaScript, `0.1 + 0.2` isn't exactly `0.3`.
- **Unclear is an answer.** Is `04/05/2026` in April or in May? The code says "unclear", and a person decides.
- **No second try for a wrong sum.** If you tell the model "the total is wrong", it may change the number until it fits. That would be worse than an honest warning.

:::concept{id="ok-not-correct" title="OK means: no check found a problem"}
If the model takes the due date instead of the invoice date, the line is real, and the value is in it. Every check passes, and the date is still wrong. So you must **measure** how often this happens.
:::

### How to keep a project small

- One kind of user, one main task.
- Write down what it **doesn't** do.
- First make it work from start to finish with the stand-in, then improve parts.
- When the time is over, stop and write the README.

A small finished app is worth more than a large half of one.

## Real-world examples

The book describes five typical uses. These are designs, not descriptions of particular companies.

**Customer support.** Sort first, draft second, answer alone only for harmless topics. Words such as "lawyer" or "injured" always go to a person, whatever the model says. The most important number isn't "how many were answered without a person". It's "how many should have gone to a person and didn't".

**A knowledge base for employees.** The search must filter by **permission first** and rank afterwards. If the salary list reaches the prompt, it's too late to hide it. You did this with `owner_id` on Day 13. Old documents are the second problem: two versions of one rule give two answers.

**Law and HR.** A rule applies to a country, a contract and a date. So the app must ask which one is meant, and show the exact paragraph. It informs, and an expert decides. If something is missing, it says so.

**Search in code.** Code is cut into functions and not into paragraphs. Names such as `getUserById` need the search by words from Day 12. Keys and `.env` files must **never** get into the index.

**Sales.** The AI drafts emails, but only with facts that are in the customer database. Prices and discounts come from a table. Without a person's "yes", nothing is sent, and whoever said "no more emails" doesn't get one.

All five follow the same sentence: **the model proposes, the code checks, a person decides what's important.**

## Build it

Before you start a project, write half a page. It's the best 15 minutes of the day. Create `PLAN.md` in your project folder:

```md title="PLAN.md"
# What I'm building
For whom:
The one task:
It does NOT:

# If it's wrong
The worst mistake it could make:
What stops this mistake (in code):
Who decides in the end:

# How I'll know that it works
Three normal cases:
Two nasty cases:
One thing I can't check today:
```

Here is a finished one for the support agent:

```md title="PLAN.md (example)"
# What I'm building
For whom: customers with an order, and one person in support
The one task: find out if a refund is possible, and request it
It does NOT: refund anything, change orders, answer other questions

# If it's wrong
The worst mistake it could make: money for an order that isn't allowed
What stops this mistake (in code): the refund rules, checked twice
Who decides in the end: a person on the staff page

# How I'll know that it works
Three normal cases: allowed, too old, status only
Two nasty cases: another customer's order, two clicks at once
One thing I can't check today: how well a real model sorts messages
```

### Which one is for you?

| Choose the support agent if... | Choose the invoice reader if... |
| --- | --- |
| you finished Days 15 and 16 | you'd like to start fresh |
| you want to show agents and approval | you want to show data quality |
| you like flows and permissions | you like rules and numbers |

Both take about the same time. You can build the other one later.

:::note{title="How this was tested"}
Both apps were built and used in a real browser with the stand-ins, at phone width. For the support agent, all 9 checks of its smoke script passed. For the invoice reader, all 9 tests passed. No real model was used. So the code around the model is tested, and the quality of a model isn't.
:::

## Exercise

**The problem.** A shop wants an AI feature and sends this wish list. Decide for each item: **sort**, **draft**, **act alone**, or **no AI at all**.

1. Answer "Where is my parcel?"
2. Reply to "Your lamp gave me an electric shock."
3. Give a 10% discount to unhappy customers.
4. Put incoming emails into five folders.
5. Add up the invoices of the month.
6. Write product texts from a table of facts.

**Your task.** Write one line for each: your choice, and what a mistake would cost.

**Expected result.** Six lines. At least one "no AI at all".

**A way to start.** Ask first: "Could ordinary code do this?" Then: "What does a mistake cost?"

:::hint{title="Hint 1"}
For the parcel, it depends on where the answer comes from.
:::

:::hint{title="Hint 2"}
One of the six is pure arithmetic.
:::

:::solution{title="Show the solution"}
1. **Act alone**, but only with the data from the delivery system, for the logged-in customer. A mistake costs a second question.
2. **A person, at once.** The AI may only sort it to the top. A mistake can hurt somebody.
3. **Draft at most.** The AI may suggest, and a person or a fixed rule decides. Otherwise, customers soon learn which words bring 10%.
4. **Sort.** An ideal start. A mistake costs a minute, and "unclear" is a sixth folder.
5. **No AI.** Adding up is a job for code. If the invoices exist only as text, AI can **read** them, as in the invoice reader.
6. **Draft.** The facts come from the table. Someone reads the text before it goes online, because an invented feature can be expensive.

Your answers may differ. What counts is that you can name the cost of a mistake.
:::

**Want more?** Choose one use from your own work and write a `PLAN.md` for it.

## Revision

**Remember these five things**

1. Ask what a mistake costs before you decide what the AI may do.
2. The model proposes and copies. Code calculates and checks.
3. A value with its quote can be checked.
4. "OK" means that no check found a problem. It doesn't mean correct.
5. Small and finished is better than large and half done.

**Key words**

| Word | Meaning |
| --- | --- |
| Scope | What a project does and what it doesn't |
| Structured extraction | Turning free text into fields with fixed names |
| Grounding | Tying a value to a place in the source |
| Policy guard | Code that allows or refuses a tool call |
| Silent test | The AI works along, but nobody sees its answers |
| False "ok" | Wrong, and no check noticed |

**Before the project build, make sure you can**

- say which app you're building, and why
- name the worst mistake it could make
- point to the place in the code that stops it

**Do this now:** fill in your `PLAN.md`. Then open the project build and choose.
