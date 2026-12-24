import { describe, expect, test } from 'vitest'
import { answerQuestion, bestAttempt, currentDay, emptyProgress, normalise, quizFor, retryQuiz, setDone, setLast, setStep, toggleBookmark } from '../src/services/progress/model.js'

const quiz = [
  { id: 'a', type: 'choice', answer: 1 },
  { id: 'b', type: 'open' },
]

describe('current day', () => {
  test('starts at day 1', () => expect(currentDay(emptyProgress())).toBe(1))
  test('stays on an unfinished lesson, even out of order', () => expect(currentDay(setLast(emptyProgress(), { day: 9 }))).toBe(9))
  test('moves on after finishing', () => expect(currentDay(setDone(setLast(emptyProgress(), { day: 9 }), 9, true))).toBe(10))
  test('returns to skipped days after day 30', () => expect(currentDay(setDone(setLast(emptyProgress(), { day: 30 }), 30, true))).toBe(1))
  test('everything done stays on day 30', () => {
    let p = emptyProgress()
    for (let d = 1; d <= 30; d++) p = setDone(p, d, true)
    expect(currentDay(setLast(p, { day: 4 }))).toBe(30)
  })
})

describe('quiz', () => {
  test('scores a finished attempt and lists wrong answers', () => {
    let p = answerQuestion(emptyProgress(), 1, quiz, 'a', 0)
    expect(quizFor(p, 1)).toMatchObject({ wrong: ['a'], attempts: [] })
    p = answerQuestion(p, 1, quiz, 'b', true, 5)
    expect(quizFor(p, 1).attempts).toEqual([{ at: 5, score: 1, total: 2 }])
  })
  test('an answer cannot be changed until the quiz is retried', () => {
    const p = answerQuestion(emptyProgress(), 1, quiz, 'a', 0)
    expect(answerQuestion(p, 1, quiz, 'a', 1)).toBe(p)
  })
  test('retry keeps history, and a right answer clears the review list', () => {
    let p = answerQuestion(answerQuestion(emptyProgress(), 1, quiz, 'a', 0), 1, quiz, 'b', true)
    p = retryQuiz(p, 1)
    expect(quizFor(p, 1)).toMatchObject({ answers: {}, wrong: ['a'] })
    p = answerQuestion(answerQuestion(p, 1, quiz, 'a', 1), 1, quiz, 'b', true)
    expect(quizFor(p, 1).wrong).toEqual([])
    expect(quizFor(p, 1).attempts).toHaveLength(2)
    expect(bestAttempt(p, 1).score).toBe(2)
  })
})

test('bookmark toggles on and off', () => {
  const b = { key: '1/x', day: 1, id: 'x', title: 'X' }
  const p = toggleBookmark(emptyProgress(), b)
  expect(p.bookmarks).toEqual([b])
  expect(toggleBookmark(p, b).bookmarks).toEqual([])
})

test.each([null, 'text', [], { completed: 3, bookmarks: 'x', quizzes: { 1: null }, last: { day: 'a' }, prefs: 7 }])('repairs bad data: %j', (bad) => {
  expect(normalise(bad)).toEqual(emptyProgress())
})

test('project steps are saved per day and can be undone', () => {
  let p = setStep(emptyProgress(), 6, 'a', true, 5)
  p = setStep(p, 7, 'a', true, 6)
  expect(p.builds).toEqual({ 6: { a: 5 }, 7: { a: 6 } })
  expect(setStep(p, 6, 'a', false).builds).toEqual({ 6: {}, 7: { a: 6 } })
  expect(normalise({ builds: { 6: { a: 5 }, 7: 'x' } }).builds).toEqual({ 6: { a: 5 } })
  expect(normalise({ builds: null }).builds).toEqual({})
})
