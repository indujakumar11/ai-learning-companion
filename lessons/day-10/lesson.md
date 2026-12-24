---
day: 10
title: Storing vectors
minutes: 85
objectives:
  - Store chunks and their vectors in a Postgres database
  - Search them with SQL, and explain what the distance operator returns
  - Update a changed document without embedding everything again
  - Explain exact search, approximate search and when each one is right
summary: A vector is one more column in an ordinary database. Sort by distance to search, save a hash to skip unchanged text, and add a special index only when exact search becomes slow.
sources:
  - { chapter: 12, pages: 193-213 }
checked: 2026-12-24
---

## Introduction

So far your vectors disappear when the script ends. Today you save them in a database and search them with SQL.

**Why learn this?** Embedding a document takes time, and with a paid service it costs money. Do it once and keep the result. You'll also handle the part that tutorials often skip: what happens when a document **changes**.

If you haven't used SQL for a while, don't worry. Every query is explained.

## Simple explanation

### The library catalogue

Yesterday you wrote index cards. Today you need a cabinet to keep them in.

A good cabinet does three jobs:

1. It keeps the cards when you go home.
2. It finds the cards nearest to a question.
3. When a page of the book changes, you can replace **that** card without writing them all again.

A **vector database** is such a cabinet. It sounds special, but the only new thing is job 2.

:::concept{id="just-a-column" title="A vector is just another column"}
You don't need a new kind of database. Postgres, one of the most used databases, can store vectors next to your normal data with an extension called **pgvector**.
:::

This is useful, because a chunk also has a file name, a page and an owner. Those are normal columns, and you will want to filter on them.

### Every book, or only the right shelf?

You want the three books most like yours.

- **Exact search:** look at every book. You always find the best three. With 500 books this takes a moment. With 5 million it takes too long.
- **Approximate search:** follow the signs to the right shelf and look there. Much faster, but you might miss a good book on another shelf.

Start with exact. It is always right, and for a small project it's fast.

### In React terms

Saving a document again should feel like React's **reconciliation**. React compares the old list with the new one by `key`, and touches only what changed. We do the same: the chunk's `id` is the key, and a **hash** tells us whether the content is different.

## How it works

### Distance, not similarity

pgvector adds a small operator, `<=>`. It gives the **cosine distance**:

```text title="Remember this one line"
similarity = 1 - distance
```

| | Same direction | Unrelated |
| --- | --- | --- |
| Similarity | 1 | 0 |
| Distance | 0 | 1 |

:::concept{id="distance-order" title="Small distance means similar"}
`ORDER BY embedding <=> question` puts the best match **first**. If you sort by similarity instead, you need `DESC`. Mixing these up gives you the worst matches on top.
:::

### The search query

```sql title="The heart of today"
SELECT content, 1 - (embedding <=> $1::vector) AS score
FROM chunks
ORDER BY embedding <=> $1::vector
LIMIT 3;
```

- `$1` is a placeholder. The value travels separately, so nobody can put SQL into it.
- `::vector` tells Postgres to read the text `[0.1,0.2,...]` as a vector.
- Sort by the **distance** itself. An index can only help with this form. We tested it: with `ORDER BY 1 - (...) DESC`, Postgres ignored the index.

### Saving a document that changed

```flow label="Update only what changed"
Cut | Make the chunks again
Compare | Same id and same hash? Skip it
Embed | Only new or changed chunks
Save | Insert or update, and delete what is gone, in one transaction
```

A **hash** is a short fingerprint of a text. Change one letter and the hash is completely different. We include the **model's name** in it, so a new model makes everything count as changed.

:::concept{id="hash-skip" title="A fingerprint saves work"}
If the fingerprint is the same, the old vector is still right. Editing one page of a long manual then means embedding a few chunks, not hundreds.
:::

A **transaction** means all or nothing. Without one, a crash in the middle leaves half of the new document mixed with half of the old one, and nobody notices. Embedding is slow, so do it **before** the transaction starts.

### When exact search gets slow

The usual index for vectors is called **HNSW**. Think of a road map with motorways and small streets: jump far first, then take shorter and shorter steps.

```sql title="An index for later. Don't run it today"
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
```

:::concept{id="exact-first" title="Start exact, add an index when you can measure the need"}
An index makes a slow search fast, but it can miss good results and takes memory. For a few thousand chunks you don't need one.
:::

Two traps to remember for later:

- The index must use the same kind of distance as your query: `vector_cosine_ops` for `<=>`.
- With a filter such as "only Asha's documents", an approximate search can return too few rows, because it filters after it has looked nearby. Newer versions of pgvector keep looking until there are enough.

### Our database needs no installation

:::correction{title="Different from the book"}
The book runs Postgres in **Docker**, with the image `pgvector/pgvector:pg17`. We use **PGlite**: the real Postgres, compiled to run inside Node, with pgvector included. There is nothing to install or start. The SQL is the same, so you can move to a normal Postgres server later.
:::

PGlite has one important rule: only **one program at a time** may open the folder. A real server doesn't have this limit.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The Friday copy.** A company imports its whole handbook every night. With hashes, a normal night embeds five chunks. Without them, it embeds all 20,000 every time.

**The ghost page.** A page is removed from the website but not from the index. For months, the assistant gives an old phone number, with a perfect source. Deleting is part of updating.

**No new database.** A shop already has its products in Postgres. It adds one vector column. Now one query can ask for "similar to this lamp, in stock, under 50 euros".

## Build it

Carry on in `pdf-chat`, with the stand-in server or your real model running.

### 1. Install the database

```powershell title="PowerShell"
npm install @electric-sql/pglite @electric-sql/pglite-pgvector
```

The database will hold document text, so keep it out of Git. Add this to `.gitignore`:

```text title=".gitignore (add at the end)"
/data/db
/data/app-db
```

The second folder is for Day 13.

### 2. The table

```ts title="src/lib/db.ts" src="code/db.ts"
```

**What each part does**

- `CREATE EXTENSION` switches on pgvector. `IF NOT EXISTS` makes it safe to run every time.
- `vector(768)` accepts exactly 768 numbers. A different model gives an error like `expected 768 dimensions, not 1024`, which is much better than silent nonsense.
- `model` records which model made the vector, because two models can have the same length.
- `openDb()` without a folder gives a database in memory. That is perfect for tests.

### 3. Save and search

```ts title="src/lib/store.ts" src="code/store.ts"
```

**What each part does**

- `hashOf` makes the fingerprint from the model's name, the headings and the text.
- `changed` and `removed` are the comparison, like React's list of keys.
- `ON CONFLICT (id) DO UPDATE` means "insert, or replace if it exists". This is often called an **upsert**.
- `db.transaction` runs the saves and the delete together.
- `embedTexts = embed` lets a test pass in a pretend embedder.
- `WHERE model = $2` never compares vectors from different models.

### 4. Two small scripts

```ts title="scripts/ingest.ts" src="code/ingest.ts"
```

```ts title="scripts/search.ts" src="code/search.ts"
```

**Ingest** is the usual word for reading documents into a search system.

```powershell title="PowerShell"
npm run ts scripts/ingest.ts data/handbook.md data/errors.md
npm run ts scripts/ingest.ts data/handbook.md
```

```text
handbook.md: embedded 9, unchanged 0, deleted 0
errors.md: embedded 4, unchanged 0, deleted 0

handbook.md: embedded 0, unchanged 9, deleted 0
```

The second run embedded **nothing**. Now change one sentence in `handbook.md` and run it again. Only one chunk should be embedded.

### 5. Search

```powershell title="PowerShell"
npm run ts scripts/search.ts "How long do reset links last?"
```

With the stand-in, the first place goes to the right chunk:

```text title="Output with the stand-in, scores only"
0.376  handbook.md#5  Acme Cloud Handbook > Security > Passwords
0.199  ...
0.173  ...
```

Try "I want my money back" too. The stand-in gets it wrong again, with three scores around 0.13. The real model should do better.

:::note{title="How this was tested"}
The code was run with a real Postgres (PGlite), and with the stand-in making the vectors. It was not run with a real embedding model or with the book's Docker setup.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `expected 768 dimensions, not 1024` | Your model makes longer vectors. Change `vector(768)`, delete `data/db` and ingest again |
| The search prints nothing | Ingest first. If you changed the model, ingest again |
| The script hangs or the folder can't be opened | Another program is using it. Stop that program first |
| The worst matches come first | You sorted by similarity without `DESC`, or by distance with it |

## Exercise

**The problem.** You can put documents in, but you can't see what is there or take one out. That matters: old documents give old answers, and people may ask you to delete their data.

**Your task.** Write `src/lib/documents.ts` with two functions:

1. `listDocuments(db)` returns each file name with its number of chunks, in alphabetical order.
2. `removeDocument(db, source)` removes all chunks of one file. It returns `true` if something was removed and `false` if there was nothing.

Then write `tests/store.test.ts` with a database in memory and a **pretend embedder**. Test these too:

3. Saving the same document twice embeds nothing the second time.
4. A chunk that is gone from the document is gone from the database.

**Expected result.** Both tests pass without a model and without the stand-in.

**A way to start.** For the list, use `GROUP BY source`. For the delete, ask Postgres to tell you what it removed.

:::hint{title="Hint 1: did anything get deleted?"}
`DELETE ... RETURNING id` gives you back the rows that were deleted. Count them.
:::

:::hint{title="Hint 2: a pretend embedder"}
It's a function that returns 768 numbers for each text. Let it also write down every text it receives, so that you can count how often it was used.
:::

:::hint{title="Hint 3: why ::int?"}
Postgres counts with very large numbers, which some JavaScript drivers return as text. `count(*)::int` gives a normal number.
:::

:::solution{title="Show the solution"}
```ts title="src/lib/documents.ts" src="code/documents.ts"
```

```ts title="tests/store.test.ts" src="code/store.test.ts"
```

The pretend embedder puts "cat" in one direction and everything else in another. That's enough to test the SQL, the sorting and the updates. It says nothing about search quality, and it shouldn't: that is a different kind of test, and you'll write it on Day 14.
:::

**Want more?** Insert 5,000 chunks with random vectors into a database in memory and time one search. Then create the index from "How it works" and time it again. Write down both numbers.

## Revision

**Remember these five things**

1. A vector is a column. Your normal data can live in the same table.
2. `<=>` gives a distance: small is good. Similarity is 1 minus the distance.
3. Save a hash, with the model's name in it, and embed only what changed.
4. Deleting old chunks is part of saving a document. Do it in one transaction.
5. Exact search first. Add an index when you have measured that you need it.

**Key words**

| Word | Meaning |
| --- | --- |
| pgvector | The extension that adds vectors to Postgres |
| Cosine distance | 1 minus cosine similarity |
| Ingest | Read, cut, embed and save documents |
| Upsert | Insert, or update if it already exists |
| Transaction | Several changes that succeed or fail together |
| HNSW | A common index for approximate vector search |

**Before Day 11, make sure you can**

- say whether a distance of 0.1 is good or bad
- explain why the model's name is part of the hash
- say when you would add an HNSW index

**Do this now:** ingest a Markdown file of your own, and ask it two questions.
