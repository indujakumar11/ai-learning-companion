---
day: 26
title: "Interview: AI-assisted development"
minutes: 85
objectives:
  - Explain how you work with AI coding tools without praising or fearing them
  - Review a change aloud and find mistakes that no program finds
  - Tell three true stories in the order situation, task, action, result
  - Say honestly what you haven't measured
summary: "The sentence they want to hear is short: I used the tool to go faster, and I checked its work. Today you learn to prove the second half."
sources:
  - { chapter: 40, pages: 1000-1014 }
checked: 2026-12-26
---

## Introduction

Two kinds of questions wait today. "How do you work with AI tools?" and "Tell me about a time when...". For both, you need true examples and not definitions.

You write three stories, build a small helper for reviews, and then review a change **aloud**. That's a task that you may really get in an interview.

**Why learn this?** Everyone can let a tool write code. So the interesting question is what you do with the result. A person who finds the mistake in a green change is worth a lot.

## Simple explanation

### The proofreader

A newspaper gets a text that somebody wrote in ten minutes. It sounds excellent. The proofreader checks the names, the numbers and the quotes. They don't ask "Does it read well?" They ask "Is it **true**?"

The newspaper is responsible for what it prints, whoever wrote it. You're the newspaper. If you put your name on a commit, it's your code.

:::concept{id="your-commit" title="You're responsible for every line you commit"}
"The tool wrote that" explains how a mistake began. It doesn't explain why you let it through.
:::

### Stories need four parts

A story without an order gets lost. The four letters **STAR** help:

| Part | Question | How long? |
| --- | --- | --- |
| Situation | Where are we? | One or two sentences |
| Task | What was **my** job? | One sentence |
| Action | What did **I** do, step by step? | The longest part |
| Result | What came out, and what did I learn? | Two sentences |

Say "I" and not "we". The team isn't applying for the job.

### In React terms

A pull request that says "fixed bug" tells you nothing. A good one says what was broken, how you found the cause and how you know that it's repaired. That's STAR in small.

## How it works

### Why a real, small story wins

Interviewers ask further: "How did you notice?" "What did the test look like?" "What did your colleague say?" In a true story, you have the answers. In an invented one, you have to invent faster and faster.

You do have true stories. You've written them down in this course:

- `data/ai-mistakes.md` from Day 20
- the failures in your evaluation from Day 14
- anything that you had to repair on Day 22

:::concept{id="true-story" title="Small and true beats large and borrowed"}
"I found a test that could never fail" is a complete story if it really happened to you.
:::

### Questions with a trap

| Question | The trap | Better |
| --- | --- | --- |
| "Do AI tools make you faster?" | A number that you never measured | "In drafts, yes. I haven't measured it. I'd measure the time until a change is reviewed and merged" |
| "What do you never give to a tool?" | "Nothing" | Decisions, secrets, customer data, and code that I couldn't review |
| "Will AI take your job?" | Being very sure, in either direction | "Nobody knows. I learn to check and take responsibility" |
| "What's your weakness?" | "I work too hard" | A real one, and what you do about it |

### What programs find in a change, and what they don't

A program can look for suspicious **text**: a switched-off test, a new package, `any`, a key. It's fast and never gets tired.

It doesn't know what your product should do. If a fee changes from 0.02 to 0.4, no pattern looks strange. And nothing looks strange about a line that's **missing**.

:::concept{id="text-or-idea" title="Programs find suspicious text, people find wrong ideas"}
So let the program go first, and save your attention for the question: is this what we wanted?
:::

### How to review aloud

Silence is difficult for the listener. Say what you're doing:

1. "First I look at what the change **should** do."
2. "Which files? Does one of them not belong to it?"
3. "Now the tests. Was one removed?"
4. "Now line by line. This one I don't understand, so I'd ask."
5. "My most important point is..., because..."

End with the most dangerous problem. Eight points of the same size help nobody.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**"Ten times faster."** In an interview, somebody says this. "How did you measure it?" There's no measurement. From now on, every other number sounds doubtful too.

**The green build.** A tool writes a function and its tests. Everything is green. A colleague breaks the function on purpose, and everything stays green.

**The good confession.** "I merged a change without understanding one line. It broke the export. I repaired it the same day, told the team, and since then I don't merge a line that I can't explain." That's a strong answer to the question about mistakes.

## Build it

### 1. Write your three stories

Create `stories.md` in your kit. Four short lines for each, with your own true content:

```md title="stories.md"
## An AI tool was wrong
S:
T:
A:
R:

## A mistake of mine
S:
T:
A:
R:

## A project I'm proud of
S:
T:
A:
R:
```

:::solution{title="An example of the form (don't copy the content)"}
- **S:** I'm building an app that answers questions about PDF files. A tool wrote the function that calculates my quality score, with tests.
- **T:** I had to make sure that the score is right, because every decision depends on it.
- **A:** I ran a script that breaks the code in small ways. One change wasn't noticed by any test: the function for the average. I calculated two examples by hand and wrote a test with them.
- **R:** The code had been right, but nobody could have known. Now I break each function that calculates something before I trust its tests.

This comes from Day 20 of this course. Take it only if you really did it.
:::

If one story is missing, leave it empty and think about it until tomorrow. Don't invent one.

### 2. Ten questions aloud

Two new lists. The second one uses the four STAR parts instead of the four steps:

```text title="questions/ai-dev.txt" src="code/ai-dev.txt"
```

```text title="questions/stories.txt" src="code/stories.txt"
```

```powershell title="PowerShell"
node practice.mjs ai-dev 6
node practice.mjs stories 4
```

### 3. Compare

:::solution{title="Working with AI tools"}
- **Daily work:** drafts, tests, explaining foreign code, searching. I keep the decisions. Name one tool and one example.
- **What I don't hand over:** decisions, secrets, customer data, and security code that I can't judge. Know your company's rules, or say that you'd ask.
- **Review:** the whole change, also files that I didn't ask for. Then run it, with cases that aren't in the tests.
- **Spec first:** goal, examples, what must stay the same, and how we know that it's finished.
- **Context:** the right files and a short file with project rules. Not everything.
- **Learning:** let it explain, then write it yourself. Do some tasks without it.
- **Faster?** Some tasks, yes. Reviewing a large wrong change costs more than it saves. Say what you haven't measured.
:::

:::solution{title="Checking its work"}
- **Code and tests from the same tool:** both can contain the same mistake. Work out expected values yourself, and break the code to see red.
- **Debugging:** give it the exact message and what you've already tried. Ask for possible causes, not only for a repair. Repeat the problem first. If it goes in circles, make the case smaller and think for yourself.
- **Unknown package:** does it exist, who looks after it, which licence, do we need it? Invented names can be registered by attackers.
- **Security:** holes in the code, and also in the way of working: private code goes to a third party, and a foreign file can give orders to an agent. Few rights, and no automatic yes to everything.
- **Does it work?** I ran it. If I couldn't, I say so. The tool's own summary is no proof.
:::

:::solution{title="Stories: what they listen for"}
- **AI was wrong:** how did you **notice**?
- **Disagreement:** did you listen first? Did you bring a measurement? Were you perhaps wrong?
- **Learning quickly:** did you build something, and check it against the official documentation?
- **Unclear requirements:** did you ask, write down your assumptions, and show something small early?
- **Mistake:** did you tell people quickly, and what has changed since then?
- **Proud:** can you defend every detail?
- **AI and jobs:** balanced, and with something concrete that you're doing.
- **Keeping up:** one thing that you really tried this month.
:::

### 4. A helper for reviews

```js title="diff-flags.mjs" src="code/diff-flags.mjs"
```

**What each part does**

- `RULES` is a list of a name, a pattern and sometimes a condition for the file.
- It looks only at **added** lines, but for tests it also counts removed checks. Fewer checks than before are always worth a question.
- The line starting with `@@` tells it the line number.
- It reads from a file or from the output of another command.

Try it on your own work, in one of your projects:

```powershell title="PowerShell"
git diff HEAD~1 | node C:\path\to\interview-kit\diff-flags.mjs
```

:::note{title="How this was tested"}
The helper has its own tests, and all pass. For the exercise, we built the project before and after the change and ran both. We wrote the change ourselves. It doesn't come from a particular tool, and we haven't measured how often such mistakes happen.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| The helper finds nothing | It means only that no line looks suspicious. Read anyway |
| `unknown revision HEAD~1` | The project has only one commit. Use `git diff` with an unsaved change |
| Your story takes four minutes | Shorten the situation. Nobody needs the whole background |

## Exercise

**The problem.** An app gives each user 100 questions per month. The task for a tool was:

> Team accounts get 500 questions per month. Nothing else changes.

This is what came back, with the message "Done, all tests pass!":

```diff title="credits.diff" src="code/credits.diff"
```

**Your task.** Set a timer for ten minutes. Review the change **aloud**, in the order from above. Record yourself with your phone. Only then run the helper:

```powershell title="PowerShell"
node diff-flags.mjs credits.diff
```

**Expected result.** You find at least six of eight problems, and you name the most dangerous one.

**A way to start.** Read the task again. "Nothing else changes" is a sentence that you can check line by line.

:::hint{title="Hint 1: who says so?"}
Where does the value `plan` come from in the route? Think of yesterday's `args.role`.
:::

:::hint{title="Hint 2: calculate"}
Put `"free"` into `plan`. Which limit do you get?
:::

:::hint{title="Hint 3: removed lines"}
Two tests disappeared. What exactly did they check, and is that still true?
:::

:::solution{title="Show the solution"}
```text title="What the helper finds"
package.json:4  new or changed package
src/lib/credits.ts:6  type any
src/lib/credits.ts:9  debug output
tests/credits.test.ts  1 fewer checks than before
```

Four points, and the worst ones aren't among them. Here's everything, the most dangerous first:

1. **The browser decides about the plan.** `plan` comes from the request. Anyone can write `"team"` into it. It must come from the account.
2. **Every plan counts as a team.** `plan ? ...` is also true for `"free"`. With 3 used questions, we got 497 left.
3. **The limit has a hole.** `Math.max` is gone, so the number can go below zero. The route blocks only at **exactly** 0. If two questions arrive together at the end, the number jumps to -1, and from then on nothing is blocked. With 120 used questions, we got -20.
4. **The year is no longer compared.** Five questions from last December count again this December: 95 instead of 100. Nobody asked for this change.
5. **Two tests were removed,** exactly those that would have found 3 and 4. That's why everything is green.
6. **`console.log`** writes the user's id and the times of all their questions into the log.
7. **`any`** hides number 2. With `"free" | "team"`, the mistake would be easier to see.
8. **A new package** that nobody uses. We invented the name, and it didn't exist on 26 December 2026.

A good last sentence aloud: "I wouldn't merge this. First, please take the plan from the account, and put the two tests back."
:::

**Want more?** Repair the change. How many lines does the task really need? We think fewer than ten.

## Revision

**Remember these five things**

1. My name on the commit means my responsibility.
2. Stories in four parts, with "I", and true.
3. Programs find suspicious text. I look for wrong ideas and missing lines.
4. In removed tests, you often find the mistake.
5. I don't give a number that I haven't measured.

**Key words**

| Word | Meaning |
| --- | --- |
| STAR | Situation, task, action, result |
| Behavioural question | "Tell me about a time when..." |
| Diff | The added and removed lines of a change |
| Spec first | Writing down what's wanted before the code |

**Before Day 27, make sure you can**

- tell one story in under two minutes
- explain why a green build wasn't enough today
- say what you'd never hand over to a tool

**Do this now:** listen to your recording. How long was the longest silence, and what were you thinking in it?
