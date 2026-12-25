// Fails the build if the curriculum or any written lesson is malformed.
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compileLesson } from './lesson-compiler.js'

const SECTIONS = ['introduction', 'simple-explanation', 'how-it-works', 'real-world-examples', 'build-it', 'exercise', 'revision']
const LEVELS = ['basic', 'intermediate', 'scenario', 'engineering']

export function checkQuiz(quiz, conceptIds) {
  const errors = []
  const seen = new Set()
  if (!Array.isArray(quiz) || quiz.length < 4) return ['quiz needs at least 4 questions']
  for (const q of quiz) {
    const at = `quiz ${q.id}`
    if (!q.id || seen.has(q.id)) errors.push(`${at}: missing or repeated id`)
    seen.add(q.id)
    if (!q.question) errors.push(`${at}: no question`)
    if (q.concept && !conceptIds.includes(q.concept)) errors.push(`${at}: unknown concept ${q.concept}`)
    if (q.type === 'open') {
      if (!q.modelAnswer) errors.push(`${at}: no modelAnswer`)
    } else if (q.type === 'choice' || q.type === 'code') {
      if (!(q.options?.length >= 2)) errors.push(`${at}: needs options`)
      else {
        if (!Number.isInteger(q.answer) || !q.options[q.answer]) errors.push(`${at}: answer is not one of the options`)
        if (q.explanations?.length !== q.options.length) errors.push(`${at}: every option needs an explanation`)
      }
      if (q.type === 'code' && !q.code) errors.push(`${at}: no code`)
    } else errors.push(`${at}: unknown type ${q.type}`)
  }
  return errors
}

export function validateAll(root = '.') {
  const errors = []
  const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
  const cur = read(join(root, 'content/curriculum.json'))
  if (cur.days.length !== 30 || cur.days.some((d, i) => d.day !== i + 1)) errors.push('curriculum: days must be 1 to 30 in order')
  const covered = new Set(cur.days.flatMap((d) => [...d.read, ...d.skim]))
  for (const c of cur.chapters) if (!covered.has(c.chapter)) errors.push(`curriculum: chapter ${c.chapter} is not covered`)

  let written = 0
  for (const dir of readdirSync(join(root, 'lessons'))) {
    const base = join(root, 'lessons', dir)
    try {
      const { meta, sections } = compileLesson(readFileSync(join(base, 'lesson.md'), 'utf8'), join(base, 'lesson.md'))
      const fail = (m) => errors.push(`${dir}: ${m}`)
      if (dir !== `day-${String(meta.day).padStart(2, '0')}`) fail(`folder does not match day ${meta.day}`)
      if (!(meta.minutes >= 45 && meta.minutes <= 90)) fail('minutes must be 45 to 90')
      if (!(meta.objectives?.length >= 2)) fail('needs objectives')
      if (!meta.checked) fail('needs a checked date')
      for (const id of SECTIONS) if (!sections.some((s) => s.id === id)) fail(`missing section ${id}`)
      for (const s of sections) if (!s.blocks.length) fail(`empty section ${s.id}`)
      for (const s of meta.sources ?? []) {
        const c = cur.chapters.find((x) => x.chapter === s.chapter)
        const [a, b] = String(s.pages).split('-').map(Number)
        if (!c || a < c.startPage || b > c.endPage) fail(`source pages are outside chapter ${s.chapter}`)
      }
      if (!meta.sources?.length) fail('needs sources')
      const ids = meta.concepts.map((c) => c.id)
      if (new Set(ids).size !== ids.length) fail('repeated concept id')
      for (const e of checkQuiz(read(join(base, 'quiz.json')), ids)) fail(e)
      if (existsSync(join(base, 'build.md'))) {
        const build = compileLesson(readFileSync(join(base, 'build.md'), 'utf8'), join(base, 'build.md'))
        const steps = build.sections.map((s) => s.id)
        if (steps.length < 2 || new Set(steps).size !== steps.length) fail('the build needs at least 2 steps with different names')
        if (build.sections.some((s) => !s.blocks.length)) fail('empty build step')
        if (!(build.meta.minutes > 0) || !build.meta.goal) fail('the build needs minutes and a goal')
        const tracks = build.meta.tracks ?? []
        if (tracks.some((t) => !t.name || !t.text)) fail('each project choice needs a name and a text')
        if (tracks.length && build.sections.some((s) => !tracks.some((t) => s.title.startsWith(`${t.name}: `)))) fail('every step must start with the name of a project choice')
        if (tracks.some((t) => !build.sections.some((s) => s.title.startsWith(`${t.name}: `)))) fail('a project choice has no steps')
        if (build.meta.concepts.length) fail('put key ideas in the lesson, not in the build')
      }
      for (const name of ['lesson.md', 'build.md'].filter((n) => existsSync(join(base, n))))
        for (const [, file] of readFileSync(join(base, name), 'utf8').matchAll(/\]\((files\/[^)]+)\)/g))
          if (!existsSync(join(root, 'public', file))) fail(`missing download: public/${file}`)
      const interview = read(join(base, 'interview.json'))
      if (interview.length < 3) fail('needs at least 3 interview questions')
      for (const q of interview) if (!q.question || !q.answer || !LEVELS.includes(q.level)) fail(`bad interview question: ${q.question}`)
      written++
    } catch (e) {
      errors.push(`${dir}: ${e.message}`)
    }
  }
  return { errors, written }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { errors, written } = validateAll()
  if (errors.length) {
    console.error(errors.map((e) => `- ${e}`).join('\n'))
    process.exit(1)
  }
  console.log(`Content is valid: 30 days planned, ${written} written.`)
}
