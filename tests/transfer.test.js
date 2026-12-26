import { describe, expect, test } from 'vitest'
import { emptyProgress, setDone, setLast, setStep, toggleBookmark } from '../src/services/progress/model.js'
import { cleanProgress, fileName, makeFile, merge, readFile } from '../src/services/progress/transfer.js'

const quiz = (at, answers, wrong) => ({ answers, wrong, attempts: at.map((t) => ({ at: t, score: 3, total: 5 })) })
const full = () => {
  let p = setDone(emptyProgress(), 1, true, 10)
  p = toggleBookmark(p, { key: '1/x', day: 1, id: 'x', title: 'X' })
  p = setStep(p, 6, 'first-step', true, 20)
  p = setLast(p, { day: 2, section: 'how-it-works', block: 4 }, 30)
  return { ...p, quizzes: { 1: quiz([12], { 'd01-q1': { answer: 0, correct: false }, 'd01-q5': { answer: true, correct: true } }, ['d01-q1']) } }
}

test('a saved file gives back exactly the same progress', () => {
  const file = readFile(makeFile('Anna', full(), 99))
  expect(file).toEqual({ name: 'Anna', savedAt: 99, progress: full(), done: 1 })
  expect(merge(emptyProgress(), file.progress)).toEqual(full())
})

test('the file name is safe', () => {
  const day = new Date(2026, 0, 5)
  expect(fileName('Änna / ../x', day)).toBe('progress-nna-x-2026-01-05.json')
  expect(fileName('李', day)).toBe('progress-learner-2026-01-05.json')
})

test.each(['', 'hello', '[]', 'null', '{}', '{"app":"other","version":1,"progress":{}}', '{"app":"ai-learning-companion","version":1}', '{"app":"ai-learning-companion","version":2,"progress":{}}'])('refuses a wrong file: %s', (text) => {
  expect(readFile(text).problem).toBeTruthy()
})

test('unexpected values in a file are left out', () => {
  expect(cleanProgress(JSON.parse(`{
    "completed": { "1": "yes", "31": 5, "abc": 5, "__proto__": { "x": 1 }, "2": 1e99 },
    "last": { "day": 99, "section": "a" },
    "bookmarks": [null, { "day": 1, "id": "../x", "title": "X" }, { "day": 1, "id": "x", "title": { "a": 1 } }],
    "quizzes": { "1": 5, "40": {} },
    "builds": { "6": { "a": "x" }, "7": [] },
    "prefs": { "theme": "<b>" }, "extra": 1 }`))).toEqual({ ...emptyProgress(), builds: { 6: {} } })
  expect(cleanProgress({ quizzes: { 1: { answers: { a: { answer: {}, correct: true }, b: { answer: 1, correct: true, extra: 1 } }, attempts: [{ at: 1, score: 9, total: 5 }, 3], wrong: [{}, 'a', 'a'] } } }).quizzes[1]).toEqual({ answers: { b: { answer: 1, correct: true } }, attempts: [], wrong: ['a'] })
})

describe('adding progress from another device', () => {
  test('keeps everything finished on both sides, with the first time', () => {
    const mine = setDone(setDone(emptyProgress(), 1, true, 50), 2, true, 60)
    const both = merge(mine, full())
    expect(both.completed).toEqual({ 1: 10, 2: 60 })
    expect(both.bookmarks).toHaveLength(1)
    expect(both.builds).toEqual({ 6: { 'first-step': 20 } })
  })
  test('adding the same file twice changes nothing more', () => {
    const once = merge(setDone(emptyProgress(), 3, true, 5), full())
    expect(merge(once, full())).toEqual(once)
  })
  test('continues where the learner read last', () => {
    expect(merge(setLast(emptyProgress(), { day: 5 }, 100), full()).last.day).toBe(5)
    expect(merge(setLast(emptyProgress(), { day: 5 }, 1), full()).last.day).toBe(2)
  })
  test('joins quiz attempts and uses the answers of the newest one', () => {
    const a = { ...emptyProgress(), quizzes: { 1: quiz([12, 40], { new: { answer: 1, correct: true } }, []) } }
    const { quizzes } = merge(full(), a)
    expect(quizzes[1].attempts.map((x) => x.at)).toEqual([12, 40])
    expect(quizzes[1]).toMatchObject({ answers: a.quizzes[1].answers, wrong: [] })
    expect(merge(a, full()).quizzes).toEqual(quizzes)
  })
  test('keeps this device\'s appearance', () => {
    const dark = { ...emptyProgress(), prefs: { theme: 'dark' } }
    expect(merge(dark, full()).prefs.theme).toBe('dark')
  })
})
