---
day: 29
title: Fix the gaps
minutes: 80
objectives:
  - Turn your stumbles from yesterday into a plan for 80 minutes
  - Choose the right repair for each kind of stumble
  - Give your weak answers again and compare them with yesterday
  - Decide with good reasons what you leave open
summary: You won't repair everything today, and you don't have to. You find the three weakest topics, repair them properly, and prove it by answering again.
sources:
  - { chapter: 43, pages: 1050-1066 }
  - { chapter: 38, pages: 968-984 }
checked: 2026-12-26
---

## Introduction

Yesterday you collected stumbles. Today you turn them into a short plan, repair the three weakest topics, and answer the same questions again.

There's nothing new to learn today. That's on purpose.

**Why learn this?** Most people feel after a bad answer: "I must read everything again." Then they read for an evening what they already know. A list protects you from that. And the skill is the same as in your work: measure, find the largest cause, repair it, measure again.

## Simple explanation

### The leaking roof

After a storm, there are five wet spots in the attic. You have one afternoon. Do you paint all the walls again? No. You mark the spots and look for the **hole**. Often three spots come from the same one.

It's the same with your stumbles. "I forgot MRR", "I couldn't explain recall" and "What do you do about a wrong answer?" are three spots. The hole is Day 14.

:::concept{id="one-hole" title="Look for the hole, not for the spots"}
Group the stumbles by lesson before you repair anything. One hour on the right lesson can close three gaps.
:::

### Reading again feels good and does little

When you read a text for the second time, it feels easy. This feeling deceives you, as you saw on Day 23. What helps is **getting it out of your head**: close the page, explain it aloud, and only then look at what was missing.

:::concept{id="recall-first" title="First try, then look"}
Try to answer before you open the lesson. Then you read with a question in your head, and you notice exactly the line that you needed.
:::

### In React terms

You wouldn't rewrite the whole app because of three bugs. You'd open the list, notice that two of them come from the same hook, repair the hook, and run the failing tests again.

## How it works

### The way through today

```flow label="80 minutes"
Plan, 10 minutes | A script groups the stumbles by lesson
Repair, 45 minutes | Three topics, 15 minutes each
Answer again, 20 minutes | The same questions, aloud, with the timer
Decide, 5 minutes | What stays open, and why that's fine
```

### Each kind needs another repair

| Kind | 15 minutes look like this |
| --- | --- |
| Gap | Explain what you know. Read the lesson's "Simple explanation" and "How it works". Close it. Explain it again |
| Words | Write **one** sentence. Say it three times, each time with other words |
| Example | Open your project. Find the file. Tell its story: what, why, what went wrong |
| Nerves | No reading. Ask somebody for five questions, or speak to the camera |

### Look at the habit, too

The script shows not only the lessons. It also counts which **part** you left out. If "where it breaks" is missing in seven answers, that's no gap in your knowledge. It's a habit, and one repair improves all seven answers.

:::concept{id="fix-the-habit" title="One habit can spoil many answers"}
If the same part is missing everywhere, practise the part and not the topics.
:::

### You're allowed to leave things open

You have time for three topics. The rest goes on a list with a date. Which three come first? Those with the **most** stumbles. If two are equal, take the one that appears more often in the job advertisements that interest you.

There's also a good way to deal with an open gap in an interview. You know it from Day 23: "I haven't used reranking. I know what it's for."

## Real-world examples

These are typical situations, not descriptions of particular companies.

**The thorough reader.** After a mock interview, somebody reads all their notes from the beginning. On the evening before the real interview, they're at Day 9. Their gap was at Day 18.

**The same missing piece.** Somebody has nine stumbles in five topics. That looks bad. In eight of them, only an example is missing. One hour with their own code repairs nearly everything.

**The best sentence.** In a real interview, the same question comes up as in the mock one. "I got stuck on that last week, so I looked at it again" is a true and friendly way to begin.

## Build it

### 1. Let the script make the plan

```js title="repair.mjs" src="code/repair.mjs"
```

**What each part does**

- `last` keeps only the **newest** try for each question. So a repaired answer disappears from the plan.
- `isStumble` comes from your kit: a missing part, a note, or more than two minutes.
- The lessons are sorted by the number of stumbles. The first three are marked `TODAY`.
- `habits` counts the missing parts over all answers.

```powershell title="PowerShell"
node repair.mjs
```

```text title="Output (with an invented log)"
10 different questions, 8 still open, 2 too long.
Left out most often: where it breaks (5), my example (3)

TODAY  Day 14
  - How do you evaluate the search?  [words: recall and MRR]
  - The bot gave a wrong answer. How do you find the cause?
  - How do you evaluate the answers?

TODAY  Day 16
  - A tool fails. What happens next?  [gap: idempotent]
  - When do you ask a person for approval?

TODAY  Day 2
  - What is few-shot prompting?

later  Day 12
  - What is reranking?  [gap: never used it]

later  Day 26
  - Tell me about a mistake you made.
```

Here, Day 14 comes first with three stumbles. And "where it breaks" is missing more often than anything else.

### 2. Check the plan with your own eyes

Read your notes for each question. The script counts, but it doesn't know what you meant.

- Was a stumble only bad luck? Cross it out.
- Is one topic much more important for your job than the others? Move it up.
- Listen to the recording at the two worst places. What **exactly** did you say?

Write the kind next to each question: gap, words, example or nerves.

### 3. Three times 15 minutes

For each of the three lessons:

1. **Two minutes:** explain the topic aloud, without looking.
2. **Eight minutes:** the repair from the table above. For a gap, open the lesson on this site and also its knowledge check.
3. **Five minutes:** close everything and answer the questions of this topic again.

Set the timer each time. If it rings in the middle, stop. A half-repaired third topic is worth more than a perfect first one.

### 4. Answer again

The kit asks random questions, but today you want **certain** ones. This script collects the questions whose last try had a stumble:

```js title="again.mjs" src="code/again.mjs"
```

```powershell title="PowerShell"
node again.mjs
node practice.mjs again 10
```

The first line writes the file `questions/again.txt`, and the second one asks exactly these questions.

Now run `node repair.mjs` once more. The list should be shorter.

### 5. Write down what stays open

```md title="open.md"
## Still open
- Reranking: never used. I can say what it's for. Will try it by 15 January.
- Fine-tuning: only theory. That's fine for the jobs that I'm looking for.
```

A gap that you know has no power over you. You decide when you close it, and you know what you'll say until then.

:::note{title="How this was tested"}
Both scripts were run with an invented log of ten answers. The output above is real. After we answered the questions again without a stumble, the plan was empty.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `0 different questions` | There's no `log.json` in this folder, or it has another name since yesterday |
| Everything is marked as a stumble | You were strict. Repair the habit first, and then run it again |
| The same question is still in the list | The last try had a stumble too. Change the kind of repair |
| A story is missing | Day 26. Look into `ai-mistakes.md` |

## Exercise

**The problem.** Here are eight stumbles of an invented learner, Ravi. He has 45 minutes.

1. Recall@k: "Couldn't find the words"
2. MRR: "Didn't know it"
3. Wrong answer, find the cause: "Started with the prompt"
4. Chunk overlap: "No example"
5. Approval by a person: "No example"
6. Idempotent: "Didn't know the word"
7. A mistake of mine: "Four minutes long"
8. Vector database: "Said a product name without a reason"

**Your task.** Make three groups that Ravi repairs today. Name the lesson, the kind and the first step. Then say what he leaves open.

**Expected result.** Three topics with reasons, and at least one stumble that stays open on purpose.

**A way to start.** Which stumbles come from the same hole?

:::hint{title="Hint 1"}
Numbers 1, 2 and 3 belong to the same lesson.
:::

:::hint{title="Hint 2"}
Two of them belong to another lesson together. Look at the days in `questions/agents.txt`.
:::

:::solution{title="Show one solution"}
1. **Day 14** (1, 2, 3): a gap and missing words. First step: calculate recall and MRR for four questions on paper, as on Day 24. Then explain the four causes of a wrong answer.
2. **Day 16** (5, 6): an example and a gap. First step: tell the story of a refund that's sent twice. It explains both words at once.
3. **His story** (7): too long. First step: shorten the situation to one sentence, then speak with the timer.

**Open:** 4 and 8. For overlap, one look at his own code is enough on the way to the interview. For the database, one sentence helps: "For my few thousand chunks, Postgres was enough."

Another choice can be just as good. What matters is that you can give the reason for it.
:::

**Want more?** Compare the first and the last try of one question on your recordings. What has changed, apart from the length?

## Revision

**Remember these five things**

1. Group first, then repair.
2. Try to answer before you read.
3. Gap, words, example and nerves need different repairs.
4. A missing part in many answers is a habit.
5. An open gap with a date and a sentence is fine.

**Key words**

| Word | Meaning |
| --- | --- |
| Active recall | Getting something out of your head before you look |
| Root cause | The one reason behind several problems |
| Priority | What comes first when there isn't time for everything |

**Before Day 30, make sure you can**

- answer your three worst questions without a stumble
- say what you leave open, and why
- tell your 30-second story without notes

**Do this now:** say your weakest answer once more, to a person. It's probably not your weakest one any more.
