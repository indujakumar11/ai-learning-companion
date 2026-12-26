# AI Learning Companion

A 30-day interactive course on building with AI. A static React site: no backend, no database, no login.

## Run it

```
npm install
npm run dev
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site while you work on it |
| `npm run validate` | Checks the curriculum and every lesson |
| `npm test` | Tests progress, storage and content |
| `npm run build` | Validates, then builds the site into `dist` |
| `npm run test:browser` | Tests the built site in Edge or Chrome (build first) |

## Edit or add a lesson

Each day has a folder, such as `lessons/day-01`:

- `lesson.md`: the teaching text. Copy Day 1 for the layout.
- `quiz.json`: questions, answers and an explanation for every option.
- `build.md` (optional, for 4-hour days): a longer project. Each `##` heading is a step that the app saves.
- `interview.json`: interview questions and answers.
- `code/`: example files, shown with a `src="code/name.ts"` code block.

Keep a concept's `id` and a question's `id` the same when you edit them, because saved bookmarks and answers use them.

## Progress

Progress is stored in the browser with `localStorage`, separately for each learner. It does not move between devices by itself: a learner can save it as a file and load it elsewhere (`src/services/progress/transfer.js`).

## Offline and installing

The build writes `dist/sw.js` (from `scripts/service-worker.js`), which saves the whole site on the device. After a new version is published, open pages show an **Update** button. `npm run dev` does not use it. The icons come from `public/icons/icon.svg` (`node scripts/make-icons.js`).

## Search

The search index is built from the lessons with the site (`scripts/search-index.js`) and searched on the device. Hints, solutions, quizzes and interview answers are left out.

Never put API keys, personal details or the source PDF in this project. Everything published is public.
