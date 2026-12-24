---
day: 13
title: "Project: chat with your PDFs"
minutes: 75
objectives:
  - Take text from a PDF page by page, so that every answer can name its page
  - Check an uploaded file before you trust it
  - Explain how a login works, with password hashes, sessions and cookies
  - Choose between RAG, long context and fine-tuning for a given problem
summary: A chunk that never crosses a page makes "page 2" true. Store slow password hashes and a hidden session cookie. Choose RAG for facts, and fine-tuning only for style.
sources:
  - { chapter: 28, pages: 596-668 }
  - { chapter: 16, pages: 278-291 }
  - { chapter: 29, pages: 669-731 }
checked: 2026-12-24
---

## Introduction

This is a 4-hour project day. This lesson covers the three new ideas: PDFs, logins, and when RAG is the right choice. The **project build** below then puts the whole week into an app that you can show to people.

The finished app does this:

- You make an account and upload a PDF.
- You ask a question and get an answer with a number behind each sentence.
- You press the number and read the passage, with its page.
- Nobody else can see your files.

**Why learn this?** "Chat with your documents" is one of the most requested AI features. Most of the work isn't AI. It's files, accounts and careful checks, which you already know a little from web development.

## Simple explanation

### A PDF is a drawing

A web page says "this is a heading, and this is a paragraph". A PDF says "draw these letters here, and those letters there". It was made for printers.

So when you take text out of a PDF, you get lines, not paragraphs. Words can be cut at the end of a line, and headings look like any other line. A **scanned** PDF contains no letters at all, only a photo of them.

One thing survives well: the **page**. So we use it.

:::concept{id="page-chunks" title="A chunk never crosses a page"}
If a chunk had text from pages 2 and 3, which page would you show? Cut page by page, and "page 2" is always true.
:::

### The coat check

You go to a theatre and hand in your coat. You get a ticket with a number. Later you show only the ticket. Nobody asks for your name again, and the number tells a stranger nothing.

A login works like this:

1. You prove who you are once, with a password.
2. The server gives your browser a long random ticket. This is your **session**.
3. The browser shows the ticket with every request, in a **cookie**.
4. When you log out, the server throws its half away, and the ticket is worthless.

### Never keep the password

If a thief copies your database, they must not find passwords in it. So store only a **hash**, a fingerprint that can't be turned back.

But a thief can guess: hash "password123", and compare. For that reason, password hashes must be **slow** on purpose. For one login, a short wait is nothing. For a billion guesses, it's a wall.

:::concept{id="slow-hash" title="Password hashes must be slow"}
On Day 10 you used SHA-256 to notice changed text, and fast was good. For passwords, fast is dangerous. Use a function made for them, such as scrypt or Argon2id.
:::

A **salt** is a random text added to each password before hashing. Two people with the same password then get different hashes.

## How it works

### From file to chunk

```flow label="What happens to an upload"
Who is it? | No login, no upload
Size | Refuse files over 10 MB
Kind | The first bytes must say %PDF-
Read | One text per page. Refuse damaged files and scans
Tidy | Repair cut words and lines
Save | Cut page by page, embed, store with the owner
```

:::concept{id="check-bytes" title="Check the bytes, not the name"}
`holiday.pdf` can contain anything. The name and the type come from the visitor's browser, so they're claims. The first bytes of the file are evidence.
:::

Even a real PDF is somebody else's file. Limit its size and its pages, and expect that reading can fail.

### The cookie has four settings

| Setting | What it stops |
| --- | --- |
| `httpOnly` | Code in the page can't read the ticket |
| `sameSite: "lax"` | Other websites can't send it with a POST |
| `secure` | It travels only over HTTPS |
| `maxAge` | It ends after seven days |

The database keeps only a **hash** of the ticket. Someone who steals the database can't log in with it. Here SHA-256 is fine, because the ticket is long and random. Nobody can guess it.

:::correction{title="Stronger than the book"}
The book uses scrypt with `N = 2^15` and `p = 1`. The security group OWASP now recommends at least `N = 2^17` with `p = 1`, so we use that. OWASP's first choice is a newer function, Argon2id.
:::

:::note{title="For a real product, use a login library"}
You build a small login here to understand it. It has no password reset, no check of the email address and no second factor. A maintained library or service gives you those, and other people look for its mistakes.
:::

### What must not leak

- **"Wrong email or password."** Never say which one. Otherwise anyone can find out who has an account.
- **Someone else's file is "not found".** "Not allowed" would confirm that it exists.
- **Logs contain counts, not text.** "4 chunks" is enough. The document may be private.

Our app has one gap that you should know. When you register, it says if an email address is already taken. Closing that gap needs confirmation by email.

### Do you even need RAG?

This question comes up in almost every AI interview. There are three ways to give a model your information.

| | What it means | React picture |
| --- | --- | --- |
| **Long context** | Put all documents in every prompt | Pass all data as props, every time |
| **RAG** | Search, and send a few pieces | Fetch only what this screen needs |
| **Fine-tuning** | Train the model further on examples | Change the compiled bundle |

:::concept{id="see-or-behave" title="RAG changes what it sees, training changes how it behaves"}
Fine-tuning is good for a fixed style or format. It's a poor way to teach facts: the model may still get them wrong, can't name a source, and must be trained again when something changes.
:::

Which one should you try first?

- **Few documents, everyone may see them:** long context. It's the simplest. There is no search that can fail.
- **Many documents, private documents, or changes every day:** RAG.
- **The facts are right but the style is wrong:** a better prompt with examples. Fine-tuning comes last, and only if you have good examples.

With Ollama on a laptop, long context is limited by memory and time. A long prompt must be read again for each question, and text that doesn't fit is cut off. That's another reason why RAG suits small computers.

## Real-world examples

These are typical designs, not descriptions of particular companies.

**The twenty-page handbook.** A small company builds a full search system for one short document. A colleague puts the whole text in the prompt instead. It works on the first day.

**The trained lawyer.** A firm fine-tunes a model on its contracts and asks about clause 14. The answer has the perfect tone and the wrong content. The contracts belonged in a search.

**The empty upload.** A customer uploads 200 scanned pages. The app says "Done", and every question gets "I don't know". A clear message, "this may be a scan", would have saved a day of emails.

## Build it

Two parts of the app can be made and tested alone: reading PDFs and storing passwords. Everything else is in the project build.

### 1. A PDF to work with

Download [the Acme handbook as a PDF](files/acme-handbook.pdf) and save it as `data/acme-handbook.pdf`. It has four pages, with the text you know from this week.

```powershell title="PowerShell"
npm install unpdf
```

`unpdf` takes the text out of a PDF. It's built on PDF.js, which Firefox uses to show PDFs.

### 2. Read and cut

```ts title="src/lib/pdf.ts" src="code/pdf.ts"
```

**What each part does**

- `UploadError` is an error whose message a visitor may read. All other errors stay in the log.
- `subarray(0, 1024)` looks at the first bytes only.
- `new Uint8Array(bytes)` makes a copy, because the library takes over the bytes that you give it.
- `mergePages: false` gives one text for each page. Without it, the page numbers would be lost.
- `finally` frees the memory, also when something goes wrong.
- `tidy` joins `encryp-` and `tion`. It keeps empty lines, because those are paragraphs.
- `i + 1`: people count pages from 1.

### 3. Store passwords

```ts title="src/lib/password.ts" src="code/password.ts"
```

**What each part does**

- `N = 2 ** 17` sets the cost. One hash uses about 128 MB for a moment, which is what makes guessing expensive.
- `normalize("NFKC")` makes sure that a letter such as "é" is the same on every keyboard.
- The salt is stored next to the hash. It isn't secret. It only has to be different for everyone.
- `timingSafeEqual` always takes the same time, so its speed doesn't tell how much of the hash was right.

### 4. Test both

```ts title="tests/pdf.test.ts" src="code/pdf.test.ts"
```

```powershell title="PowerShell"
npm test
```

All tests should pass, including those from earlier this week.

:::note{title="How this was tested"}
The code was run with this PDF, a text file with a false name, a damaged PDF and a file that is too large. Real PDFs vary a lot. Columns, tables and forms can come out in a strange order, so look at the text of your own files.
:::

### If something goes wrong

| What you see | What to do |
| --- | --- |
| "No text found" | It's a scan. It needs text recognition (OCR), which this project doesn't include |
| Two columns are mixed | The PDF stores its lines in that order. Try another file, or accept the limit |
| `memory limit exceeded` from scrypt | `maxmem` is missing or too low |
| "Not a PDF" for a real one | Open it in a text editor. The first line should start with `%PDF-` |

## Exercise

**The problem.** Five people ask you for "an AI that knows our stuff". Building the wrong thing would waste weeks.

**Your task.** For each case, choose **long context**, **RAG**, **better prompt and examples**, or **fine-tuning**. Write one sentence that explains why.

1. A café has a two-page list of allergens. Staff ask about it ten times a day.
2. A hospital group has 40,000 documents. Each department may read only its own.
3. The answers of a chatbot are correct, but they sound cold. The team has written no examples yet.
4. A shop changes its prices every morning and wants correct prices in answers.
5. A company sorts a million short messages a month into 12 fixed groups. It has 5,000 messages sorted by hand, and a small model with a good prompt isn't accurate enough.

**Expected result.** Five choices, each with a reason that would convince a colleague.

**A way to start.** Ask three questions about each case: Is it about facts or behaviour? Does everything fit in one prompt? May everyone see everything?

:::hint{title="Hint 1: facts or behaviour?"}
Cases 3 and 5 are about how the model behaves. The others are about what it can see.
:::

:::hint{title="Hint 2: a trap"}
In case 4, maybe the model shouldn't "know" the price at all. Where are the prices already stored?
:::

:::solution{title="Show the solution"}
1. **Long context.** Two pages fit easily, and everyone may read them. For allergens, also show the list itself. A mistake here can hurt someone.
2. **RAG with an owner filter.** It doesn't fit in a prompt, and access must be controlled in the database.
3. **Better prompt and examples.** It's about style, and this is the cheapest thing to try. They can't fine-tune anyway, because they have no examples.
4. **Look it up**, which is RAG's idea with a normal database query. The app fetches today's price from the shop's database and gives it to the model. Fine-tuning would be out of date tomorrow.
5. **Fine-tuning** is reasonable here. The task is narrow, there are many good examples, and the simple way was tried and measured.

If you chose something else with a good reason, that can be right too. The reason is what counts.
:::

**Want more?** Take case 1 and write down what would have to change before you'd move it to RAG.

## Revision

**Remember these five things**

1. A PDF stores a drawing. Read it page by page, and keep the page number.
2. Check the size and the first bytes. The file name proves nothing.
3. Passwords need a slow hash with a salt. Never store the password.
4. A session is a random ticket in a hidden cookie. The server can cancel it.
5. RAG is for facts, and fine-tuning is for behaviour. Few documents may need neither.

**Key words**

| Word | Meaning |
| --- | --- |
| Hash | A fingerprint that can't be turned back |
| Salt | A random text that makes equal passwords look different |
| Session | The server's memory that you are logged in |
| Cookie | A small text that the browser sends with each request |
| Fine-tuning | Training a finished model further on your examples |
| OCR | Turning a picture of text into text |

**Before Day 14, make sure you can**

- say why a chunk must not cross a page
- explain the login with the coat check
- explain to a manager why "train it on our documents" is usually the wrong plan

**Do this now:** open the **Project build** below and start with step 1.
