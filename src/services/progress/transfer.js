// Saves progress as a file, and reads such a file back. A file can come from anywhere,
// so every value is checked and anything unexpected is left out.
import { doneCount, emptyProgress } from './model.js'

const APP = 'ai-learning-companion'
const VERSION = 1
export const MAX_SIZE = 2_000_000

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const isTime = (x) => Number.isFinite(x) && x > 0 && x < 8.64e15
const isId = (x) => typeof x === 'string' && /^[a-z0-9-]{1,120}$/.test(x)
const isDay = (x) => Number.isInteger(x) && x >= 1 && x <= 30
const isCount = (x) => Number.isInteger(x) && x >= 0 && x <= 100
const list = (x) => (Array.isArray(x) ? x : [])

const byDay = (data, clean) =>
  Object.fromEntries(Object.entries(isObject(data) ? data : {}).filter(([d]) => /^\d{1,2}$/.test(d) && isDay(Number(d))).map(([d, v]) => [Number(d), clean(v)]).filter(([, v]) => v !== undefined))
const byId = (data, ok) => Object.fromEntries(Object.entries(isObject(data) ? data : {}).filter(([id, v]) => isId(id) && ok(v)))

function cleanQuiz(q) {
  if (!isObject(q)) return undefined
  const okAnswer = (a) => isObject(a) && typeof a.correct === 'boolean' && (typeof a.answer === 'boolean' || isCount(a.answer))
  const answers = byId(q.answers, okAnswer)
  return {
    answers: Object.fromEntries(Object.entries(answers).map(([id, { answer, correct }]) => [id, { answer, correct }])),
    attempts: list(q.attempts).filter((a) => isObject(a) && isTime(a.at) && isCount(a.score) && isCount(a.total) && a.total > 0 && a.score <= a.total).map(({ at, score, total }) => ({ at, score, total })),
    wrong: [...new Set(list(q.wrong).filter(isId))],
  }
}

export function cleanProgress(data) {
  const { completed, last, bookmarks, quizzes, builds } = isObject(data) ? data : {}
  return {
    ...emptyProgress(),
    completed: byDay(completed, (t) => (isTime(t) ? t : undefined)),
    last: isObject(last) && isDay(last.day) && isId(last.section) ? { day: last.day, section: last.section, block: Number.isInteger(last.block) && last.block >= 0 ? last.block : 0, at: isTime(last.at) ? last.at : 0 } : null,
    bookmarks: list(bookmarks).filter((b) => isObject(b) && isDay(b.day) && isId(b.id) && typeof b.title === 'string' && b.title).map((b) => ({ key: `${b.day}/${b.id}`, day: b.day, id: b.id, title: b.title.slice(0, 200) })),
    quizzes: byDay(quizzes, cleanQuiz),
    builds: byDay(builds, (steps) => (isObject(steps) ? byId(steps, isTime) : undefined)),
  }
}

export const makeFile = (name, progress, now = Date.now()) => JSON.stringify({ app: APP, version: VERSION, name, savedAt: now, progress }, null, 2)

export const fileName = (name, now = new Date()) => {
  const who = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'learner'
  const two = (n) => String(n).padStart(2, '0')
  return `progress-${who}-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`
}

// Returns { problem } when the file cannot be used.
export function readFile(text) {
  let data
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { problem: 'This is not a progress file, or it is damaged.' }
  }
  if (!isObject(data) || data.app !== APP || !isObject(data.progress)) return { problem: 'This is not a progress file from this app.' }
  if (data.version !== VERSION) return { problem: 'This file comes from another version of the app. Refresh this page, then try again.' }
  const progress = cleanProgress(data.progress)
  return {
    name: typeof data.name === 'string' ? data.name.trim().slice(0, 30) : '',
    savedAt: isTime(data.savedAt) ? data.savedAt : null,
    progress,
    done: doneCount(progress),
  }
}

const earliest = (a, b) => {
  const out = { ...a }
  for (const [k, t] of Object.entries(b)) out[k] = out[k] ? Math.min(out[k], t) : t
  return out
}

function mergeQuiz(mine, other) {
  if (!mine) return other
  const latest = (q) => Math.max(0, ...q.attempts.map((a) => a.at))
  const size = (q) => Object.keys(q.answers).length
  const newer = latest(other) > latest(mine) || (latest(other) === latest(mine) && size(other) > size(mine)) ? other : mine
  const attempts = [...new Map([...mine.attempts, ...other.attempts].map((a) => [a.at, a])).values()].sort((a, b) => a.at - b.at)
  return { answers: newer.answers, wrong: newer.wrong, attempts }
}

// Adds the other progress to mine. Nothing finished or saved on either side is lost.
export function merge(mine, other) {
  const quizzes = { ...mine.quizzes }
  for (const [day, q] of Object.entries(other.quizzes)) quizzes[day] = mergeQuiz(mine.quizzes[day], q)
  const builds = { ...mine.builds }
  for (const [day, steps] of Object.entries(other.builds)) builds[day] = earliest(mine.builds[day] ?? {}, steps)
  const useOther = other.last && (!mine.last || (other.last.at ?? 0) > (mine.last.at ?? 0))
  return {
    ...mine,
    completed: earliest(mine.completed, other.completed),
    last: useOther ? other.last : mine.last,
    bookmarks: [...mine.bookmarks, ...other.bookmarks.filter((b) => !mine.bookmarks.some((m) => m.key === b.key))],
    quizzes,
    builds,
  }
}
