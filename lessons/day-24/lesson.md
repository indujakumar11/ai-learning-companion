---
day: 24
title: "Interview: RAG"
minutes: 85
objectives:
  - Draw the RAG pipeline from memory and explain each box in one sentence
  - Say which stage failed before you suggest a repair
  - Answer ten random RAG questions aloud
  - Work out recall@k, MRR and a merged ranking on paper
summary: One question matters more than all the others. When the answer is wrong, do you know which part of the system failed?
sources:
  - { chapter: 38, pages: 968-984 }
checked: 2026-12-26
---

## Introduction

You've built a complete RAG app. Today you prove that you can explain it without a screen.

You draw the pipeline from memory, answer ten questions, calculate with pencil and paper, and find the cause of five failures.

**Why learn this?** RAG is one of the most common ways to use a model with a company's own data. "I built a RAG app" makes people curious. The next questions show whether you built it or copied it.

## Simple explanation

### The missing parcel

A parcel hasn't arrived. "The post is bad" helps nobody. A good clerk asks: was it handed in? Did it reach the depot? Was it in the van? Did somebody deliver it to the neighbour?

The clerk looks for the **first station** where the parcel was still there and the next one where it wasn't. Then they know whom to call.

It's the same with a wrong answer. "The model made it up" is "the post is bad". Follow the right piece of text from station to station.

:::concept{id="name-the-stage" title="Name the stage before the repair"}
Never made it into the index, not found, found but ignored, or already wrong in the document: four causes, four different repairs.
:::

### Two halves

RAG has a **search** half and a **writing** half. Keep them apart in every answer. The search half answers: "Did we find the right text?" The writing half: "Did the model use it properly?"

Look at the search first. In your own app you could see why: without the right piece of text, even the best model can only refuse or guess.

### In React terms

When a component shows a wrong number, you don't rewrite the CSS. You check the API response, then the state, then the props, then the output. That's the same way of looking, station by station.

## How it works

### The whole pipeline

Look at it for one minute. Later you'll draw it without help.

```flow label="Before anyone asks (once, and after each change)"
Documents | Collect them, clean the text
Chunks | Cut at headings and sentences, with a little overlap
Embeddings | One list of numbers for each chunk
Store | Text, numbers, page, date, and who may see it
```

```flow label="For each question"
Question | Rewrite it if it depends on the chat
Filter | Only what this person may see
Search | By meaning and by words, then merge the rankings
Choose | The best few, and nothing below the limit
Prompt | Question and chunks, marked as data
Answer | With sources, checked in code, or "I could not find this"
```

Many people draw only "search, then ask the model". The boxes that they forget are the ones that cost you a week: cleaning, permissions, the limit and the check.

### Three calculations that you should be able to do

**Recall@k:** which share of the right chunks is among the first k results? If a question has two right chunks and one of them is found, that's 0.5.

**MRR:** how far up is the **first** right one? Place 1 gives 1, place 2 gives 0.5, place 3 gives 0.33, not found gives 0. Then take the average of all questions.

**Merging two rankings (RRF):** each list gives `1 / (60 + place)`. Add them up. It uses places, because points from two different searches can't be compared.

:::concept{id="found-is-not-used" title="Found doesn't mean used"}
Recall tells you that the right text was in the prompt. Whether the answer is right, you must measure separately.
:::

### Words that make people suspicious

| Better not | Say instead |
| --- | --- |
| "RAG stops hallucinations" | "RAG makes them rarer, and I check the sources" |
| "The best chunk size is 500" | "I tried two sizes with my 30 questions" |
| "We use vector database X" | "For my few thousand chunks, Postgres was enough" |
| "It worked well" | "27 of 30 questions found the right page" |

Replace the numbers with yours.

:::concept{id="no-magic-number" title="There is no universal number"}
Chunk size, k and the limit all depend on your documents. The right answer is always how you found your value.
:::

## Real-world examples

These are typical designs, not descriptions of particular companies.

**Repairing the wrong half.** A team rewrites its prompt for two weeks. Then somebody prints the chunks that were found: the table with the prices had been cut in the middle. The prompt was never the problem.

**Last year's rule.** An assistant quotes a rule that no longer exists. The model did everything right. The old file was still in the index, next to the new one.

**The wrong tool.** "How many orders did we ship yesterday?" No document contains that. It's a question for the database. Saying "I wouldn't use RAG here" is a strong answer.

## Build it

### 1. Draw from memory

Take a sheet of paper. Close this page. Draw both rows of the pipeline, and set a timer for five minutes.

Then open it again and compare. Mark in red what was missing, and explain each box aloud with one sentence. The boxes in red are your homework.

### 2. Ten questions aloud

Save the list into the `questions` folder of your kit:

```text title="questions/rag.txt" src="code/rag.txt"
```

```powershell title="PowerShell"
node practice.mjs rag 10
```

Use the four steps from yesterday. For step 3, always take **your** `pdf-chat`.

### 3. Compare

:::solution{title="The idea"}
- **RAG:** search in my documents first, then write from what was found, with sources. New knowledge means a new document and not a new model.
- **RAG, fine-tuning, long context:** facts that change, style and form, or one text that fits completely. Try a better prompt first. Everything in the prompt costs time and money, and permissions get lost.
- **Pipeline:** as in your drawing. The search half matters most, and in it the cutting and the filters.
- **Sources:** people and code can check them. They prove where an answer points, not that it's right.
- **When not:** little fixed knowledge, questions for a database, or when keyword search is enough.
- **Permissions:** the user comes from the session, and the filter is inside the search. Filter afterwards, and forbidden chunks have already taken the best places.
:::

:::solution{title="Cutting and storing"}
- **Chunk size:** small is exact but loses context, large mixes topics. Try two or three sizes with the same questions.
- **Overlap:** so that a fact on the border isn't cut in half. One or two sentences. Too much fills the results with copies.
- **Tables, code, PDFs:** follow the structure. Keep the table header with its rows. Scans need text recognition. Then read 20 chunks yourself.
- **Metadata:** title, page, date, language, rights. You need it for filters, sources and finding mistakes.
- **Embedding model:** test it with your own questions and languages. A leaderboard doesn't know your documents.
- **Two models:** no, their numbers don't fit together. If you change the model, embed everything again next to the old index, then switch.
- **Up to date:** a fingerprint for each file. If it changes, replace its chunks. Deleted files must disappear too.
- **Approximate index:** faster, but it may miss a neighbour. Compare it with the exact search. For a few thousand chunks, exact is often enough.
:::

:::solution{title="Finding"}
- **k:** start with 3 to 5 and measure. More isn't safer, because wrong chunks distract the model.
- **When not to answer:** nothing above the limit, or the model says that it isn't there. Find the limit with questions that have **no** answer in the documents.
- **Hybrid:** meaning finds "money back" for "refund". Words find `E-4012`.
- **Merging:** add up the places and not the points.
- **Reranking:** a slower, more careful second look at 20 to 50 candidates. Only if a measurement shows a gain.
- **Rewriting:** "And the second one?" means nothing alone. Danger: the new question means something else.
- **Filters:** inside the search, with values from the session and never from a text that the user can change.
- **Vector database:** size, filters, who runs it, cost. Postgres is often enough, with rights and data in one place.
- **Order:** the best one first, without duplicates, each with a number.
:::

:::solution{title="Measuring and running"}
- **Search quality:** real questions with the right passage, then recall@k and MRR. Not questions copied from the documents, because they're too easy.
- **Answer quality:** is it supported by the text, is it right, does it refuse when it should? A model as a judge must itself be compared with people.
- **Wrong answer:** look at the chunks first. In the index? Found? Used? Was the document right?
- **Found, but wrong:** cut off, contradictory, too many chunks, a misread table. Ask for a quote and check that it's in the text.
- **Source doesn't say that:** check numbers and quotes in code. A real quote for a wrong claim is only found by people, so read samples.
- **Contradictions:** every document has an owner and a date. If two valid ones differ, show both.
- **In production:** test questions with every change, watch "not found" and thumbs down, keep the index fresh, and be able to go back.
:::

### 4. Calculate on paper

Four questions. `right` contains the right chunks, `found` the results in order. Work out recall@1, recall@3 and MRR. Then merge the two rankings at the end.

```js title="numbers.mjs" src="code/numbers.mjs"
```

First the paper. Then:

```powershell title="PowerShell"
node numbers.mjs
```

:::solution{title="Show the output and the way"}
```text title="Output"
recall@1: 0.375
recall@3: 0.625
MRR:      0.625
refunds      0.03252
error-codes  0.03227
policy       0.01613
faq          0.01587
```

- recall@1: (1 + 0 + 0.5 + 0) / 4
- recall@3: (1 + 1 + 0.5 + 0) / 4
- MRR: (1 + 0.5 + 1 + 0) / 4
- `refunds` is in places 2 and 1, `error-codes` in places 1 and 3. Being good twice wins against being first once.

That recall@3 and MRR are the same here is pure chance. All of these results are invented and say nothing about real systems.
:::

### 5. Your seven answers

Interviewers will ask about **your** app. Write one line for each:

1. Which documents, and how many?
2. How do you cut them, and why like that?
3. Which search do you use?
4. How did you measure, and what came out?
5. What failed first, and how did you find the cause?
6. What about "not found", permissions and old documents?
7. What would you do next?

:::note{title="How this was tested"}
`numbers.mjs` was run, and the output is real. The book's author reports a mistake here: they first expected `error-codes` in first place, and the calculation proved them wrong. The points in the comparison lists are general knowledge about RAG, not measurements.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `ENOENT ... questions/rag.txt` | The file is missing, or you're in the wrong folder |
| You explain the same box twice | Say one verb for each box: collect, cut, embed, store |
| You can't find your own numbers | Run your evaluation from Day 14 again |
| Your answers sound like a textbook | Begin with "In my app..." |

## Exercise

**The problem.** Five users of a RAG app complain. For each one, you see what the log says.

1. "It doesn't know the parking rules." The log: no chunk contains the word "parking". The file is a scan.
2. "It doesn't find error `E-4012`." The log: the right chunk exists. In the search by meaning, it's in place 31.
3. "It says 14 days, but the page says 30." The log: the right chunk is in place 1. In place 2 is a chunk from the rules of 2024, with 14 days.
4. "It invents a gift card rule." The log: the best chunk has a score of 0.31 and is about shipping. No document mentions gift cards.
5. "I asked 'And for students?', and it talked about something else." The log: the search text was "And for students?".

**Your task.** For each case, say aloud: which stage failed, how you know, and what you'd repair first.

**Expected result.** Five stages, five repairs, and in none of them "a better model".

**A way to start.** Follow the parcel. Was the right text in the index? Was it found? Was it alone in the prompt?

:::hint{title="Hint 1"}
In one case, nothing at all went wrong with the model or the search. Something was missing before the first question.
:::

:::hint{title="Hint 2"}
Two cases need a box that many people forget in their drawing: the limit, and the rewriting.
:::

:::solution{title="Show the solution"}
1. **Reading the document.** A scan is a picture, so there's no text. Use text recognition, and warn at upload if a page is empty.
2. **Search.** Meaning is weak with codes. Add keyword search and merge the rankings.
3. **The documents.** Two versions are in the index. Remove the old one, or filter by date. The model was given two answers.
4. **The limit.** Nothing fitted, but the model was asked anyway. Below the limit, the app says "I could not find this". Set the limit with questions that have no answer.
5. **Rewriting.** Without the chat, the question has no meaning. Turn it into a full question before the search.

And then for all five: add the case to the test questions, so that it never comes back unnoticed.
:::

**Want more?** Invent a sixth case where the **writing** half fails. What must be in the log?

## Revision

**Remember these five things**

1. First the stage, then the repair.
2. Search and writing are two halves with two measurements.
3. Permissions are inside the search.
4. "Not found" is a planned result with a limit.
5. There's no best chunk size, only a measured one.

**Key words**

| Word | Meaning |
| --- | --- |
| Pipeline | The stations from the document to the answer |
| Recall@k | Share of the right chunks among the first k |
| MRR | Average of 1 divided by the place of the first right one |
| RRF | Merging rankings by place |
| Grounded | Supported by the text that was found |

**Before Day 25, make sure you can**

- draw both rows in five minutes
- calculate recall@3 for a question with two right chunks
- name four causes of a wrong answer

**Do this now:** draw the pipeline once more, this time on the back of an envelope, and explain it to the wall.
