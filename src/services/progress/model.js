// Pure functions for one learner's data. No React and no storage here.
export const emptyProgress = () => ({
  completed: {}, // day -> time finished
  last: null, // { day, section, block, at }
  bookmarks: [], // { key, day, id, title }
  quizzes: {}, // day -> { answers, attempts, wrong }
  builds: {}, // day -> { step: time finished }
  prefs: { theme: 'auto' },
})

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)

// Fills in anything missing or of the wrong type, so old data keeps working.
export function normalise(data) {
  const base = emptyProgress()
  if (!isObject(data)) return base
  const quizzes = {}
  if (isObject(data.quizzes)) {
    for (const [day, q] of Object.entries(data.quizzes)) {
      if (isObject(q)) quizzes[day] = { answers: isObject(q.answers) ? q.answers : {}, attempts: Array.isArray(q.attempts) ? q.attempts : [], wrong: Array.isArray(q.wrong) ? q.wrong : [] }
    }
  }
  return {
    completed: isObject(data.completed) ? data.completed : base.completed,
    last: isObject(data.last) && Number.isInteger(data.last.day) ? data.last : null,
    bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks.filter((b) => isObject(b) && b.key) : [],
    quizzes,
    builds: isObject(data.builds) ? Object.fromEntries(Object.entries(data.builds).filter(([, steps]) => isObject(steps))) : {},
    prefs: { ...base.prefs, ...(isObject(data.prefs) ? data.prefs : {}) },
  }
}

export const isDone = (p, day) => Boolean(p.completed[day])
export const doneCount = (p) => Object.keys(p.completed).length

export function setDone(p, day, done, now = Date.now()) {
  const completed = { ...p.completed }
  if (done) completed[day] = now
  else delete completed[day]
  return { ...p, completed }
}

export function setStep(p, day, step, done, now = Date.now()) {
  const steps = { ...p.builds[day] }
  if (done) steps[step] = now
  else delete steps[step]
  return { ...p, builds: { ...p.builds, [day]: steps } }
}

export const setLast = (p, last, now = Date.now()) => ({ ...p, last: { ...last, at: now } })

// The day to show first: the lesson in progress, otherwise the next unfinished one.
export function currentDay(p, total = 30) {
  if (p.last && !isDone(p, p.last.day)) return p.last.day
  const from = p.last?.day ?? 0
  for (let d = from + 1; d <= total; d++) if (!isDone(p, d)) return d
  for (let d = 1; d <= total; d++) if (!isDone(p, d)) return d
  return total
}

export function toggleBookmark(p, bookmark) {
  const has = p.bookmarks.some((b) => b.key === bookmark.key)
  return { ...p, bookmarks: has ? p.bookmarks.filter((b) => b.key !== bookmark.key) : [...p.bookmarks, bookmark] }
}

const emptyQuiz = { answers: {}, attempts: [], wrong: [] }
export const quizFor = (p, day) => p.quizzes[day] ?? emptyQuiz

// answer is an option number, or true/false when the learner marks an open question.
export function answerQuestion(p, day, questions, id, answer, now = Date.now()) {
  const q = questions.find((x) => x.id === id)
  const quiz = quizFor(p, day)
  if (!q || quiz.answers[id]) return p
  const correct = q.type === 'open' ? answer === true : answer === q.answer
  const answers = { ...quiz.answers, [id]: { answer, correct } }
  const wrong = quiz.wrong.filter((w) => w !== id)
  if (!correct) wrong.push(id)
  const attempts = [...quiz.attempts]
  if (questions.every((x) => answers[x.id])) {
    attempts.push({ at: now, score: questions.filter((x) => answers[x.id].correct).length, total: questions.length })
  }
  return { ...p, quizzes: { ...p.quizzes, [day]: { answers, attempts, wrong } } }
}

export const retryQuiz = (p, day) => ({ ...p, quizzes: { ...p.quizzes, [day]: { ...quizFor(p, day), answers: {} } } })

export function bestAttempt(p, day) {
  return quizFor(p, day).attempts.reduce((best, a) => (!best || a.score / a.total > best.score / best.total ? a : best), null)
}
