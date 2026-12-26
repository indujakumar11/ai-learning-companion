---
day: 28
title: Mock interview
minutes: 60
objectives:
  - Prepare a mock interview that feels like a real one
  - Notice a stumble, name its kind and go on speaking
  - Ask good questions as the interviewer, and give useful feedback
  - Think aloud, even when you're stuck
summary: Today somebody else asks the questions. Stumbling is the goal, because every stumble today is one less when it counts.
sources:
  - { chapter: 43, pages: 1050-1066 }
  - { chapter: 37, pages: 953-967 }
checked: 2026-12-26
---

## Introduction

Until now, you were alone with your kit. Today a person sits in front of you. They ask 15 random questions and one design question, and you note every stumble.

This lesson prepares both of you. The interview itself is in the project build.

**Why learn this?** With a person, everything is different. They look at you, they wait, and they say "Hm". It's better to feel that for the first time with a friend.

## Simple explanation

### The dress rehearsal

Before a play opens, there's a rehearsal with costumes, light and a few guests. Nobody hopes that it goes perfectly. They hope that the door sticks **today** and not tomorrow in front of the audience.

So today a stumble isn't a failure. It's what you came for. If you finish without one, the questions were too easy.

:::concept{id="stumble-is-result" title="A stumble is a result"}
You can only repair what you've seen. A stumble with a note is worth more than ten answers that went well.
:::

### Why it must be a person

A friend does three things that a program can't: they interrupt, they say "I didn't understand that", and they notice that you got quieter.

If you and your friend are both taking this course, swap roles. The person who asks learns just as much. You suddenly hear what a good answer sounds like from the other side.

### In React terms

Your answers have passed their unit tests: one question, one answer, alone in a room. Today is the first test of the whole app with a real user. Other mistakes will show up, and that's why you do it.

## How it works

### The plan for the evening

```flow label="About two hours for one person"
Arrive, 5 minutes | Table, two chairs, phones away, recorder on
Your story, 2 minutes | "Tell me about yourself"
15 questions, 45 minutes | Each with a follow-up
Break, 5 minutes | Drink something
Design, 25 minutes | Paper, pen, eight steps
Your questions, 5 minutes | You ask, they answer
Feedback, 15 minutes | First you, then your friend
```

Do it without stopping. No "wait, I'll start again". In a real interview, there's no second start either.

### Four kinds of stumbles

| Kind | You notice it because | Later you need |
| --- | --- | --- |
| Gap | You don't know it | The lesson once more |
| Words | You know it but can't say it | To say it aloud three times |
| Example | You explain, but have no story | A look at your projects |
| Nerves | You knew it an hour ago | Another practice interview |

The kind matters, because the repair is different. Reading more doesn't help against missing words.

:::concept{id="kind-of-stumble" title="Ask which kind of stumble it was"}
Not knowing, not finding the words, having no example, and being nervous look the same from outside. Only you know which one it was.
:::

### What to do when you're stuck

It will happen. You have four good sentences. Learn them by heart:

- "May I think about that for a moment?" Then really be quiet for ten seconds.
- "Do you mean the search or the answer?" A question back is allowed.
- "I'm not sure. I'd assume ..., and I'd check it by ..."
- "I noticed a mistake in what I just said. It's the other way round."

The last one is strong. A person who corrects themselves is a person who checks.

:::concept{id="think-aloud" title="Think aloud"}
The listener can't look into your head. "I'm comparing two ways, and the first one is simpler" is already half an answer.
:::

### For the person who asks

You don't need to know anything about AI. Your sheet:

1. Read the question slowly. Then be **quiet**. Count to five before you help.
2. Read the follow-up question.
3. If you don't understand a word, say: "What does that mean?"
4. Note one thing that was good and one thing that you didn't understand.
5. No praise and no correction before the end. Friendly, but neutral.

Afterwards, give feedback in this order: what you understood best, where you lost the thread, one single tip.

## Real-world examples

These are typical situations, not descriptions of particular companies.

**The silent thinker.** Somebody is quiet for a whole minute. In their head, they're comparing three good ideas. From outside, it looks as if nothing is there. One sentence would have been enough.

**The repair during the answer.** "Cosine similarity of 0.8 means 80 percent sure. No, wait, that's wrong. It's only an angle, not a probability." The interviewer writes down something positive.

**The endless answer.** After four minutes, the interviewer still doesn't know whether it was "yes" or "no". Say the short answer first, and then the reason.

## Build it

This is the preparation. It takes about half an hour.

### 1. Your story in 30 seconds

"Tell me about yourself" is nearly always the first question. Write three sentences:

1. What you do today, and for how long.
2. What you've built in the last months, with **one** detail that you can prove.
3. What you're looking for.

:::solution{title="An example of the form (invented person)"}
"I'm a front-end developer with two years of React and TypeScript. In the last months, I've built an app that answers questions about PDF files. It names the page for each answer and says so when it finds nothing, and I measure the search with 30 questions of my own. I'm looking for a team that builds AI functions into a real product."

Say it five times aloud. If it sounds learned by heart, change the words and keep the order.
:::

### 2. Your questions for them

At the end, they'll ask: "Do you have any questions?" "No" is a missed chance. Prepare three:

- "How do you notice when an answer of your AI function is wrong?"
- "Who reviews AI-written code here, and how?"
- "What would I work on in the first month?"

These questions aren't tricks. The answers tell **you** whether you want to work there.

### 3. Prepare the kit

Save your old practice results under another name, so that today stands alone:

```powershell title="PowerShell"
Rename-Item log.json log-practice.json
node practice.mjs all 1
```

The second line is only a test, with one question. If it works, delete the new `log.json`:

```powershell title="PowerShell"
Remove-Item log.json
```

### 4. Print or copy the sheet for your friend

Send them the five points from above. Tell them that they'll sit at your computer, and you'll sit on the other side **without** seeing the screen.

:::note{title="How this was tested"}
The kit was run with 15 random questions and typed answers. The plan for the evening is a suggestion, and it wasn't tried with two people for this page. The times are estimates.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| Nobody has time today | Do it by video call. Your friend runs the kit and reads aloud |
| There's really nobody | The project build has a version for one person |
| Your friend always helps | Remind them to count to five |
| You're both laughing | Good. Laugh, and start the recorder afterwards |

## Exercise

**The problem.** Here are three answers from mock interviews. We invented them. For each, decide which **kind** of stumble it was, and what the person should do tomorrow.

1. "What is recall@k?" "That's... when it finds things. How well it finds things. In the first k. You know what I mean."
2. "How do you defend against prompt injection?" "You need several layers: few rights, checks in code, a person for risky steps, clean output." "Where did you do that?" "Er... in general, I mean."
3. "What is reranking?" "I think that's when the embeddings are calculated again."

**Your task.** Name the kind and one step for tomorrow. Then answer all three questions yourself, aloud.

**Expected result.** Three different kinds.

**A way to start.** Ask of each person: do they know it? Can they say it? Have they done it?

:::hint{title="Hint 1"}
One of them is simply wrong, and said with some certainty.
:::

:::hint{title="Hint 2"}
One of them gives an excellent answer to the first question. What's missing afterwards?
:::

:::solution{title="Show the solution"}
1. **Words.** The idea is there, the sentence isn't. Tomorrow: write one sentence and say it three times. "Recall@k is the share of the right chunks that are among the first k results."
2. **Example.** The person knows it but never connected it with their project. Tomorrow: find the place in their own code, such as the check of the links in the answer.
3. **Gap.** That's wrong. Reranking sorts a short list of results again, more carefully. Tomorrow: read Day 12 again and then explain it.

Number 3 also needs one thing more: say "I'm not sure" when you're not sure.
:::

**Want more?** Think of a stumble from this week. Which kind was it?

## Revision

**Remember these five things**

1. Stumbles are the goal today.
2. Note the kind: gap, words, example or nerves.
3. Think aloud, and ask back if a question is unclear.
4. The short answer first, then the reason.
5. The one who asks is quiet and counts to five.

**Key words**

| Word | Meaning |
| --- | --- |
| Mock interview | A practice interview under real conditions |
| Follow-up | A deeper question after the first one |
| Feedback | What somebody else saw and you couldn't |

**Before the project build, make sure you can**

- tell your story in 30 seconds
- say the four sentences for when you're stuck
- name the eight steps for a design

**Do this now:** put a glass of water on the table, and call your friend.
