---
day: 20
title: Tests and trust
minutes: 80
objectives:
  - Tell a strong test from one that can't fail
  - Measure your tests by breaking the code on purpose
  - Find the cause of a bug with evidence, and use an AI tool without guessing
  - Check invented packages, functions and claims before you rely on them
summary: A test is only worth something if it fails when the code is wrong. Break the code to find out. And treat every claim of an AI tool as unproven until you've checked it.
sources:
  - { chapter: 25, pages: 496-522 }
  - { chapter: 26, pages: 523-542 }
checked: 2026-12-25
---

## Introduction

This is a 4-hour project day. This lesson shows how to judge tests, and what not to believe. In the **project build** below, you use both on your PDF app, and you find at least one thing that an AI tool got wrong.

**Why learn this?** AI tools write tests in seconds, and they look perfect. If you can show that a test proves nothing, you're ahead of most people who use these tools.

## Simple explanation

### The smoke alarm

You buy a smoke alarm and hang it on the ceiling. It never makes a sound. Is that good news?

You don't know. Perhaps there's no smoke. Perhaps there's no battery. So you press the **test button**, or hold a blown-out candle under it. Only when it has rung once do you trust the silence.

A green test is a silent alarm. To trust it, you must see it ring: **break the code on purpose, and see whether the test fails**.

:::concept{id="can-it-fail" title="Can this test fail?"}
Ask this for every test. If no mistake in the code can make it red, it's decoration.
:::

### The friend with the calm voice

You know two people. One says "I think it's the second street, but I'm not sure." The other always says "second street" in the same calm voice, right or wrong.

An AI tool is the second one. So the voice doesn't help you. You need to look at the street sign.

### In React terms

`expect(screen.getByText("Total")).toBeInTheDocument()` passes even if the total is wrong. `expect(screen.getByText("Total: €249.90"))` doesn't. The first checks that something is there, and the second checks that it's **right**.

## How it works

### Weak and strong

| Weak | Why | Stronger |
| --- | --- | --- |
| `typeof result === "number"` | True for every number | `assert.equal(result, 200)` |
| `assert.ok(result)` | True for almost everything | Compare the exact value |
| Only the normal case | Bugs live at the edges | Exactly at the limit, and one step next to it |
| Repeats the formula of the code | Both are wrong in the same way | A value that you worked out by hand |
| Everything is replaced by mocks | Tests the setup | Replace only the network and the clock |

Tools often write tests **from the code**. Then the test says "the code does what the code does". So give them the spec, ask for a table of cases first, and check the expected values yourself.

### Breaking code on purpose

```flow label="Mutation testing"
Copy the code | Your own files stay untouched
Make one small mistake | For example, >= becomes >
Run the tests | Do they notice?
Red | Good. This mistake was caught
Green | A gap! This mistake would have reached your users
```

A broken copy is called a **mutant**. If the tests notice it, it's caught. If they stay green, it **survived**, and it shows you the exact line that nobody checks.

:::concept{id="survivor" title="A survivor is a gap in your tests"}
Coverage tells you which lines **ran**. A survivor tells you which mistakes nobody would **notice**. A test without any check can reach 100% coverage.
:::

Some survivors are harmless, because the change makes no real difference. So don't aim for 100%. Read each survivor and decide.

### Finding a bug with evidence

1. **Repeat it.** Write a failing test, or the exact steps.
2. **Make it small.** Which input? Since which change?
3. **Guess, and say why.** "I think it's X, because Y."
4. **Check the guess** with a value that you can see.
5. **Repair the cause**, with the smallest change.
6. **Keep the test.**

When you ask an AI tool, give it the error text, what you expected, what you got, and how to repeat it. Then write: "Find the cause first, and show me the line and the value. Don't change anything yet." Leave out keys and customer data.

Be careful when the answer wraps the code in `try/catch`, adds a waiting time, or changes the test. That usually hides a bug and doesn't repair it.

### A ladder of trust

| Level | Proof |
| --- | --- |
| 1, best | You ran it, with inputs of your own |
| 2 | A test failed before and passes now. The type check is happy |
| 3 | The official documentation for **your** version says so |
| 4 | An experienced person has read it |
| 5, weakest | The AI tool says so |

:::concept{id="trust-ladder" title="Move every claim up the ladder"}
Start at level 5 with everything an AI tells you. Before you rely on it, bring it at least two steps higher.
:::

### Invented packages

AI tools sometimes import a package that doesn't exist. In a study from 2025, researchers made 16 models write 576,000 pieces of code. Of the packages in them, at least 5% (commercial models) and about 22% (open models) were invented. Newer models may do better, but the problem is real.

It's also dangerous. Someone can register an invented name and fill it with harmful code. This is called **slopsquatting**. So "it exists on npm" doesn't mean "it's safe". Look at who publishes it, since when, and how many people use it.

### What no tool finds

A scanner finds `eval` or a key in the code. It doesn't find what is **missing**. "This page never asks who you are" isn't a pattern in a line. For this, a person must read.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**A hundred green tests.** A team asks a tool for tests and gets a hundred. Later, the discount is wrong for exactly ten items. Many tests used five or fifty items, and none used ten.

**The repair that hid the bug.** Sometimes a page shows no data. A tool adds a waiting time of 500 ms, and the problem disappears. On a slow phone, it comes back.

**The function from last year.** A tool uses an option that was removed two versions ago. The code looks right, and older articles confirm it. Only the type check says no.

## Build it

Your PDF app has a rate limiter from Week 1, and in this project it has no test of its own. Work in `pdf-chat`.

### 1. A test that looks good

```ts title="tests/weak.test.ts" src="code/weak.test.ts"
```

```powershell title="PowerShell"
npx tsx --test tests/weak.test.ts
```

All three pass. Would you accept them in a review?

### 2. A tool that breaks code

```ts title="scripts/mutate.ts" src="code/mutate.ts"
```

**What each part does**

- `CHANGES` is the list of small mistakes. Each one is a pattern and what replaces it.
- `makeMutants` applies one change at a time. It leaves out comments and imports.
- `testsPass` copies the project into a folder `.mutants/...`, breaks the file **there**, and runs the tests. Your own files are never changed.
- First it runs the original. If the tests fail already, the result would mean nothing.
- Three copies run at the same time, to save time.

Add `/.mutants/` to `.gitignore`. Then run it:

```powershell title="PowerShell"
npm run ts scripts/mutate.ts src/lib/rate-limit.ts tests/weak.test.ts
```

```text title="Output (shortened)"
SURVIVED line 17
  - bucket.tokens = Math.min(this.burst, bucket.tokens + ((time - bucket.last) / 1000) * ...
  + bucket.tokens = Math.min(this.burst, bucket.tokens - ((time - bucket.last) / 1000) * ...
...
6 mutants, 0 caught, 6 survived
```

**Zero out of six.** With these tests, waiting could make things worse instead of better, and everything would be green.

### 3. Tests that can fail

```ts title="tests/rate-limit.test.ts" src="code/rate-limit.test.ts"
```

**What each part does**

- We control the clock. So the test doesn't wait, and the result is always the same.
- Every check has an exact number, worked out by hand: with 0.5 per second, one call comes back every 2 seconds.
- The second test looks just **before** the limit and exactly **at** it.

```powershell title="PowerShell"
npm run ts scripts/mutate.ts src/lib/rate-limit.ts tests/rate-limit.test.ts
```

```text title="Output"
SURVIVED line 22
  - if (this.buckets.size >= 1000) this.buckets.delete(this.buckets.keys().next().value!);
  + if (this.buckets.size > 1000) this.buckets.delete(this.buckets.keys().next().value!);
6 mutants, 5 caught, 1 survived
```

The one that's left would remember 1,001 visitors instead of 1,000. Nobody would notice, and it does no harm. So we leave it, on purpose.

Delete `tests/weak.test.ts`. It only pretended to help.

:::note{title="A small tool, not a complete one"}
Ours knows 13 kinds of mistakes and searches for them as text. Real projects often use StrykerJS, which knows many more. We didn't test it for this lesson. Tests that need files from `data/` can't run in the copies, because only `src` and `tests` are copied.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `The tests must pass before you start` | Run the test file alone first. Does it need `data/`? |
| `0 mutants` | The file has none of the known patterns. Read it yourself |
| Everything is caught, even harmless changes | Do the tests fail for another reason, such as a wrong path? |

## Exercise

**The problem.** An AI tool wrote this route and called it "secure and efficient". We made it up, with typical mistakes. Don't run it, and don't install anything from it.

```ts title="src/app/api/history/route.ts (don't use this)" src="code/ai-draft.ts"
```

**Your task.**

1. Find at least five problems by reading.
2. **Prove** two of them with a command: does `zodResponseFormat` exist in `zod`? Is the second package on npm?
3. Which of the problems could a scanner find, and which only a person?

**Expected result.** A list with one line for each problem, and two outputs as proof.

**A way to start.** Go from top to bottom and ask at each line: where does this come from, and who may see it?

:::hint{title="Hint 1: looking up a package"}
`npm view NAME` only reads information. It installs nothing.
:::

:::hint{title="Hint 2: looking into a package"}
`node -e "console.log('NAME' in require('zod'))"` prints `true` or `false`.
:::

:::hint{title="Hint 3: what's missing?"}
Compare it with `ask/route.ts`. What does that one do in its first three lines?
:::

:::solution{title="Show the solution"}
```powershell title="PowerShell"
node -e "console.log('zodResponseFormat' in require('zod'))"
npm view pdf-smart-search-helper name
```

```text title="Output on 25 December 2026"
false
npm error code E404
npm error 404 Not Found - GET https://registry.npmjs.org/pdf-smart-search-helper
```

1. **`zodResponseFormat` isn't in zod.** It belongs to another company's package.
2. **The package doesn't exist.** We invented the name. Tomorrow somebody could register it, so never install a name just to try.
3. **`NEXT_PUBLIC_`** puts the key into the code that every browser downloads.
4. **SQL made from text.** A visitor can write their own commands into `word`. Use `$1`.
5. **No login and no owner.** Everybody can read everybody's questions. This is the worst one, and there's no wrong line to see. Something is simply missing.
6. **`String(error)`** shows internal details to strangers.
7. **`SELECT *`** also returns columns that nobody asked for.

A type check finds 1 and 2. A scanner finds 3, 4 and perhaps 6. Number 5 is found by a person who asks: "Who may see this?"
:::

**Want more?** Ask an AI tool for the same review. Does it find number 5? Does it invent problems?

## Revision

**Remember these five things**

1. A test that can't fail proves nothing.
2. Break the code to test your tests, and read the survivors.
3. Use exact values, limits and a clock that you control.
4. Find the cause with evidence before you change anything.
5. Move every claim of an AI tool up the ladder of trust.

**Key words**

| Word | Meaning |
| --- | --- |
| Mutation testing | Breaking code on purpose to see if tests notice |
| Mutant | A copy of the code with one small mistake |
| Survivor | A mutant that no test noticed |
| Coverage | Which lines ran during the tests |
| Regression test | A test that keeps an old bug from coming back |
| Slopsquatting | Registering package names that AI tools invent |

**Before the project build, make sure you can**

- explain why six mutants survived the first test file
- say which survivor you'd leave, and why
- name one kind of mistake that no scanner finds

**Do this now:** go on to the project build. You'll break your own app, and that's the plan.
