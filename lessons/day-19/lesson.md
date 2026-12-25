---
day: 19
title: AI coding tools
minutes: 85
objectives:
  - Explain how a coding agent works, using your own tool loop
  - Give a tool lasting instructions, and know which rules it can't break
  - Write a short spec with examples, and tests before the code
  - Review an AI-written change line by line and find its mistakes
summary: Tell the tool exactly what "finished" means before it starts, keep one test hidden, and read every line of the change as if a stranger had sent it.
sources:
  - { chapter: 23, pages: 452-472 }
  - { chapter: 24, pages: 473-495 }
checked: 2026-12-25
---

## Introduction

AI tools can write a feature in a minute. The work that remains is yours: saying what you want, and deciding whether you got it.

Today you write a **spec** for a small feature, let a tool write the code, and **review** the result line by line. If you don't have such a tool, you use a draft that we prepared, with mistakes in it.

**Why learn this?** Writing code gets cheaper. Judging code doesn't. "How do you use AI tools?" is now a normal interview question, and "I accept what looks good" is a bad answer.

## Simple explanation

### The very fast trainee

Imagine a trainee who types faster than anyone you know. They've read every programming book. But each morning they've forgotten everything about your project. And they never say "I'm not sure".

How would you work with them?

- You'd write down the house rules, because tomorrow they'll need them again.
- You'd describe the task exactly, with examples.
- You'd look at the result **before** it goes to customers.

That's the whole lesson.

:::concept{id="fluent-not-right" title="Fluent is not the same as right"}
Good and bad code from an AI tool look equally tidy. The tone tells you nothing. You need something you can check.
:::

### Three kinds of help

- **Completion:** suggests the next lines while you type.
- **Chat:** answers questions, and you copy what you like.
- **Agent:** reads your files, changes them and runs commands by itself.

The more a tool does alone, the more exact your task must be.

### In React terms

A spec is like the props of a component. They say what goes in and what comes out. With clear props, you can swap the inside at any time, whoever wrote it.

## How it works

### You already know how an agent works

It's your loop from Day 15, with other tools:

```flow label="A coding agent"
Your task | Goes to the model with the project's rules
Model | Asks for a tool: read a file, search, edit, run a command
The program | Asks you if needed, runs it, returns the result
Repeat | Until the model answers without a tool
You | Review the change
```

So everything you know still counts. It can choose wrongly, it needs a limit, and text that it reads can fool it. A README from a strange repository is **untrusted content**.

### House rules in a file

Most tools read a file with instructions at the start:

| Tool | Reads |
| --- | --- |
| Claude Code | `CLAUDE.md`, or `AGENTS.md` if there is no `CLAUDE.md` |
| Cursor | `AGENTS.md`, and rules in `.cursor/rules/` |
| GitHub Copilot | `.github/copilot-instructions.md`, and agents also read `AGENTS.md` |

`AGENTS.md` is the common one. Next.js has already put one into your project. Keep it short, because it's sent along with every task. The Claude Code documentation suggests fewer than 200 lines for `CLAUDE.md`.

These details change often. They were checked in December 2026. Look at your tool's documentation when something doesn't work.

:::concept{id="request-or-control" title="A rule in a file is a request"}
"Never read `.env.local`" in `AGENTS.md` usually works. A real control is a **permission** in the tool's settings, which the program enforces and not the model.
:::

In Claude Code, for example, a "deny" rule in the settings blocks in every mode. Its modes range from "ask me first" to "ask me nothing". For this course, let the tool ask you before it changes files or runs commands.

### A spec that works

| Part | Question it answers |
| --- | --- |
| Goal | What can a person do afterwards? |
| Requirements | What exactly must be true? Numbered |
| Examples | This input gives exactly this output, also for a sad case |
| Not part of this | What must stay as it is? |
| Files | Which files may be changed? |
| Done means | Which command proves it? |

The examples matter most. "Show the sources nicely" can mean anything. `[1] handbook.pdf, page 2` can't.

### Tests first, and one kept secret

Write the tests **before** the code, and watch them fail. A test that has never failed may not test anything.

But there's a trap: the tool sees your tests, and may write code that fits exactly these examples and nothing else. So keep a second test file that it doesn't get. This is called a **hold-out test**.

:::concept{id="hold-out" title="Keep one test hidden"}
A pupil who knows the exam questions can learn the answers by heart. New questions show whether they've understood.
:::

### Read the change in this order

1. **Size and files.** Is there a file that nobody asked for?
2. **Tests.** Did an old test change? Why?
3. **Requirements.** Go through your list. Find the line for each number.
4. **Danger.** Logins, databases, secrets, deleting.
5. **Smells.** `any`, switched-off checks, `console.log`, new packages, empty `catch`.
6. **Run it yourself.**

If you can't explain a line, don't accept it. Ask, or have it written more simply.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The green lie.** A tool should repair a failing test. It changes the expected value to what the code returns. All tests are green, and the invoice is still wrong.

**The big bang.** Somebody writes "improve the dashboard" and gets a change of 1,400 lines. Nobody can review that, so nobody does. Four small tasks would have been finished sooner.

**The invisible extra.** A small feature brings along a "cleanup" in the login code. It's one line, in a file that no one expected, and it removes a check.

## Build it

The feature: copy an answer as plain text, with a list of its sources, for an email. Work in `pdf-chat`, and save everything with Git first, so that you can undo any change.

### 1. Write the house rules

Next.js keeps its own block in `AGENTS.md`. Leave it there and add yours **below** it:

```md title="AGENTS.md (below the Next.js block)" src="code/AGENTS.md"
```

Everything here is something you'd have to repeat otherwise. "Write clean code" isn't in it, because nobody can check that.

If you use Claude Code and already have a `CLAUDE.md`, put the line `@AGENTS.md` into it.

### 2. Write the spec

```md title="specs/copy-answer.md" src="code/copy-answer.md"
```

Look at requirement 3. "Number them again" alone would be unclear. "In the order in which they first appear in the text" decides it.

### 3. Write the tests, and see them fail

```ts title="tests/copy-answer.test.ts" src="code/copy-answer.test.ts"
```

```powershell title="PowerShell"
npx tsx --test tests/copy-answer.test.ts
```

It fails, because the file doesn't exist. That's right for now.

Now write a second file and **don't** show it to the tool. Keep it outside the project until step 5, because an agent can read every file in the folder:

```ts title="copy-answer.hidden.test.ts (keep it outside)" src="code/copy-answer.hidden.test.ts"
```

### 4. Get a draft

**With a tool:** give it this task.

```text title="Your task for the tool"
Read specs/copy-answer.md and write the code. Change only the file it names.
Tell me your plan first. When you are finished, run the commands under
"Done means" and show me their output.
```

**Without a tool:** use this draft.

```ts title="src/lib/copy-answer.ts (practice draft)" src="code/copy-answer.draft.ts"
```

We wrote this draft ourselves, with mistakes that are easy to miss. It isn't the output of a particular tool. Even if you have a tool, use the draft once. Its mistakes are worth seeing.

### 5. Test it twice

```powershell title="PowerShell"
npx tsx --test tests/copy-answer.test.ts
```

```text title="The practice draft, visible tests"
✔ only the used source is listed, and it becomes number 1
✔ two sources
✔ a refusal stays as it is
```

Three out of three. Now move the hidden file into `tests/` and run it:

```text title="The practice draft, hidden tests"
✖ requirement 3: the order in the text counts
✖ requirement 4: a number without a source goes away
✖ requirement 5: nothing left to list
```

**None** out of three. The visible tests happened to have the sources in the right order, and none of them had a wrong number. Both gaps were in **our** tests, although the spec was clear.

### 6. Repair it

Give the tool the failing requirement in words, not the test file. For the practice draft, do it by hand. This version passes all six tests:

```ts title="src/lib/copy-answer.ts" src="code/copy-answer.ts"
```

**What each part does**

- One pass over the text, from left to right. So the first number found becomes 1.
- `used` remembers the order. Its position gives the new number.
- A number without a source returns an empty text, together with the space before it.

### 7. Use it

In `src/components/CitedAnswer.tsx`, import `answerAsText` and add a button below the list of sources:

```tsx title="src/components/CitedAnswer.tsx (add this)"
      <button className="plain" onClick={() => navigator.clipboard.writeText(answerAsText(text, sources))}>
        Copy
      </button>
```

`ShownSource` has more fields than the function needs. TypeScript accepts that.

:::note{title="How this was tested"}
Both versions were run with all six tests, with the results above. The button passed the type check but wasn't clicked in a browser. No AI coding tool was tested or compared for this lesson.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| The tool changes many files | Stop it, undo with Git, and make the task smaller |
| It ignores a rule in `AGENTS.md` | Is the file short and the rule exact? If it matters, use a permission |
| It says "all tests pass", and they don't | Trust the output and not the sentence. Run them yourself |
| Your hidden tests pass at once | Good. Add an odd case that you'd find in real life |

## Exercise

**The problem.** The practice draft came with a larger change. This is the complete diff. Lines with `+` are new, and lines with `-` were removed.

```diff title="The change to review" src="code/draft.diff"
```

**Your task.** Review it line by line, in the order from above. For each problem, write one line: the file, what's wrong, and what could happen.

**Expected result.** At least six problems. There are eight in our list.

**A way to start.** Compare the list of changed files with the "Files you may change" part of the spec. This takes ten seconds and finds a lot.

:::hint{title="Hint 1: the smallest change"}
The most dangerous line is a **removed** condition. Which source number would now count as real?
:::

:::hint{title="Hint 2: the test"}
Would the changed test notice if `[9]` stayed in the answer?
:::

:::hint{title="Hint 3: the house rules"}
Compare the first line of the new function with your `AGENTS.md`.
:::

:::solution{title="Show the solution"}
**Outside the task**

1. `package.json`: a new package, `lodash`. Nobody uses it, and the spec forbids new packages.
2. `citations.ts`: `n >= 1` is gone. The source `[0]` now counts as real, although it doesn't exist. No test notices this.
3. `answer.test.ts`: an exact comparison became "contains the word Refunds". The test would pass with `[9]` in the text.

**In the new file**

4. `console.log` writes private answers to the browser's console, against the house rules.
5. `sources: any[]` switches off the type check. A typing mistake such as `s.were` wouldn't be found.
6. Requirement 3 is missing: the order comes from the list and not from the text.
7. Requirement 4 is missing: `[9]` stays in the text.
8. Requirement 5 is only half right: without a source, the text comes back with the wrong number still in it.

A good answer to the author is short: "Please change only `copy-answer.ts`, and look at requirements 3 to 5 again. Why was `n >= 1` removed?"
:::

**Want more?** Ask your tool to review the same diff. Which of the eight does it find? Does it also report problems that aren't any?

## Revision

**Remember these five things**

1. A coding agent is a tool loop. It can be wrong, and it can be fooled.
2. Rules in a file are requests. Permissions are controls.
3. A spec needs exact examples and a list of what must not change.
4. See the test fail first, and keep one test hidden.
5. Review files and tests first. Don't accept what you can't explain.

**Key words**

| Word | Meaning |
| --- | --- |
| Coding agent | A tool that reads, changes and runs code in a loop |
| Spec | A short description of what must be true at the end |
| Acceptance criteria | Exact examples that decide whether it's finished |
| Hold-out test | A test that the author of the code hasn't seen |
| Diff | The list of added and removed lines |
| Code smell | A sign that something may be wrong |

**Before Day 20, make sure you can**

- write a spec for a small function in ten minutes
- say why visible tests alone aren't enough
- name five smells in a diff

**Do this now:** take the last code that an AI wrote for you. Can you explain every line?
