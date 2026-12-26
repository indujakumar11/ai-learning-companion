import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { compileLesson } from '../scripts/lesson-compiler.js'
import { searchPieces, toText } from '../scripts/search-index.js'
import { address, marked, prepare, search, snippet, words } from '../src/services/search/search.js'

const read = (dir, name) => (existsSync(`lessons/${dir}/${name}`) ? readFileSync(`lessons/${dir}/${name}`, 'utf8') : null)
const lessons = readdirSync('lessons').map((dir) => {
  const build = read(dir, 'build.md')
  return { lesson: compileLesson(read(dir, 'lesson.md'), `lessons/${dir}/lesson.md`), build: build && compileLesson(build, `lessons/${dir}/build.md`), interview: JSON.parse(read(dir, 'interview.json')) }
})
const all = lessons.flatMap(searchPieces)
const ready = prepare(all)

const small = (body) => searchPieces({ lesson: compileLesson(`---\nday: 1\ntitle: T\nobjectives: [a]\n---\n## One\n${body}`, 'x/lesson.md') })

test('solutions, hints and interview answers are not in the index', () => {
  const text = JSON.stringify(small(':::hint\nsecrethint\n:::\n\n:::solution\nsecretsolution\n:::\n\nVisible'))
  expect(text).toContain('Visible')
  expect(text).not.toMatch(/secret/)
  const [first] = lessons
  expect(JSON.stringify(searchPieces(first))).not.toContain(first.interview[0].answer.slice(0, 60))
})

test('every small heading and key idea is its own piece, with the block to jump to', () => {
  const pieces = small('Start\n\n### Second\n\nMore\n\n:::concept{id="c" title="Idea"}\nText\n:::\n\nEnd')
  expect(pieces.slice(1).map(address)).toEqual(['#/day/1/one', '#/day/1/one/1', '#/day/1/concept-c'])
  expect(pieces[2].text).toBe('More. End')
})

test('every result leads to a block, key idea or step that exists', () => {
  for (const p of all) {
    const { lesson, build } = lessons.find((l) => l.lesson.meta.day === p.day)
    if (p.concept) expect(lesson.meta.concepts.map((c) => c.id)).toContain(p.concept)
    else if (p.step) expect(build.sections.map((s) => s.id)).toContain(p.step)
    else if (p.section && p.section !== 'interview') expect(lesson.sections.find((s) => s.id === p.section).blocks[p.block]).toBeTruthy()
  }
})

test('HTML becomes readable text', () => {
  expect(toText('<p>a <code>&lt;b&gt;</code> &amp;lt;</p><p>c</p>')).toBe('a <b> &lt; c')
  expect(toText('<ul>\n<li>One</li>\n<li>Two <strong>now</strong></li>\n<li>Three.</li>\n</ul>')).toBe('One. Two now. Three.')
})

test('finds the right day for topics of the course', () => {
  const days = (q) => search(ready, q).results.slice(0, 5).map((r) => r.day)
  expect(days('chunking')).toContain(lessons.find((l) => /chunk/i.test(l.lesson.meta.title + l.lesson.meta.objectives)).lesson.meta.day)
  expect(days('system design')).toContain(27)
  expect(days('mock interview')).toContain(28)
  for (const q of ['embedding', 'embeddings', 'prompt injection', 'streaming', 'MCP', 'zod', '.env', 'useChat', 'tool calling']) expect(search(ready, q).total, q).toBeGreaterThan(0)
})

test('all words must match, from the start of a word', () => {
  const set = prepare([{ day: 1, title: 'Storage', text: 'fragment' }, { day: 2, title: 'RAG', text: 'retries help' }])
  expect(search(set, 'rag').results.map((r) => r.day)).toEqual([2])
  expect(search(set, 'retry').results.map((r) => r.day)).toEqual([2])
  expect(search(set, 'rag missing').total).toBe(0)
  expect(search(set, ' ').total + search(set, 'r').total + search(set, '((( [a-z]* \\').total).toBe(0)
})

test('marking keeps the text exactly, and long texts are cut at words', () => {
  const list = words('token')
  const text = 'Tokens and a token, <b>not</b> html'
  expect(marked(text, list).map((p) => p.text).join('')).toBe(text)
  expect(marked(text, list).filter((p) => p.hit).map((p) => p.text)).toEqual(['Token', 'token'])
  const cut = snippet(`${'before '.repeat(60)}token ${'after '.repeat(60)}`, list)
  expect(cut).toMatch(/^… before .*token.* after …$/)
})
