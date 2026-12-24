import { describe, expect, test } from 'vitest'
import { compileLesson } from '../scripts/lesson-compiler.js'
import { checkQuiz, validateAll } from '../scripts/validate-content.js'

const lesson = (body) => compileLesson(`---\nday: 1\n---\n## One\n${body}`, 'x/lesson.md')
const blocks = (body) => lesson(body).sections[0].blocks

test('all published content is valid', () => {
  const { errors, written } = validateAll()
  expect(errors).toEqual([])
  expect(written).toBeGreaterThan(0)
})

describe('lesson compiler', () => {
  test('raw HTML is shown as text', () => {
    expect(blocks('<img src=x onerror=alert(1)>')[0].html).not.toContain('<img')
    expect(blocks('[x](javascript:alert(1))')[0].html).not.toContain('href')
  })
  test('outside links open safely', () => expect(blocks('[x](https://nodejs.org)')[0].html).toContain('rel="noopener noreferrer"'))
  test('code inside a solution stays a code block, and text after it is kept', () => {
    const b = blocks(':::solution{title="T"}\nHi\n\n```ts\nlet a = 1\n```\n:::\n\nAfter')
    expect(b.map((x) => x.type)).toEqual(['solution', 'html'])
    expect(b[0]).toMatchObject({ title: 'T', blocks: [{ type: 'html' }, { type: 'code', code: 'let a = 1' }] })
  })
  test('a missing code file stops the build', () => expect(() => blocks('```ts src="nope.ts"\n```')).toThrow(/nope\.ts/))
  test('a concept without an id stops the build', () => expect(() => blocks(':::concept{title="T"}\nx\n:::')).toThrow(/id/))
})

test('the quiz checker finds mistakes', () => {
  const ok = { type: 'choice', question: 'q', options: ['a', 'b'], answer: 0, explanations: ['x', 'y'] }
  const bad = checkQuiz([{ ...ok, id: '1', answer: 5 }, { ...ok, id: '1' }, { ...ok, id: '3', explanations: ['x'] }, { ...ok, id: '4', concept: 'zz' }], [])
  expect(bad).toHaveLength(4)
})
