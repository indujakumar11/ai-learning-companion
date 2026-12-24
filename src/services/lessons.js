import curriculum from '../../content/curriculum.json'
import index from 'virtual:lesson-index'

const texts = import.meta.glob('../../lessons/*/lesson.md')
const builds = import.meta.glob('../../lessons/*/build.md')
const quizzes = import.meta.glob('../../lessons/*/quiz.json')
const interviews = import.meta.glob('../../lessons/*/interview.json')

export const { days, weeks, chapters } = curriculum
export const lessonIndex = index
export const getDay = (n) => days.find((d) => d.day === n)
export const getChapter = (n) => chapters.find((c) => c.chapter === n)

const path = (day, file) => `../../lessons/day-${String(day).padStart(2, '0')}/${file}`
const load = async (files, p) => (await files[p]()).default
const cache = new Map()

export const loadQuiz = (day) => load(quizzes, path(day, 'quiz.json'))

// Resolves to null when the lesson has not been written yet.
export function loadLesson(day) {
  if (!index[day]) return Promise.resolve(null)
  if (!cache.has(day)) {
    const job = Promise.all([load(texts, path(day, 'lesson.md')), loadQuiz(day), load(interviews, path(day, 'interview.json')), builds[path(day, 'build.md')] ? load(builds, path(day, 'build.md')) : null]).then(([lesson, quiz, interview, build]) => {
      const extra = [
        { id: 'knowledge-check', title: 'Knowledge check', quiz },
        { id: 'interview', title: 'Interview practice', interview },
      ]
      const at = lesson.sections.findIndex((s) => s.id === 'revision')
      const sections = [...lesson.sections]
      sections.splice(at < 0 ? sections.length : at, 0, ...extra)
      if (build) sections.push({ id: 'project', title: 'Project build', build })
      return { meta: lesson.meta, sections, quiz }
    })
    // Forget failures, so trying again really tries again.
    job.catch(() => cache.delete(day))
    cache.set(day, job)
  }
  return cache.get(day)
}
