import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { compileLesson } from './lesson-compiler.js'
import { searchPieces } from './search-index.js'

const INDEX = 'virtual:lesson-index'
const SEARCH = 'virtual:search-index'

// Lets the app import lesson.md files, and gives it a small index of every lesson
// and a bigger one for the search page.
export default function lessons() {
  const root = resolve('lessons')
  return {
    name: 'lessons',
    enforce: 'pre',
    resolveId: (id) => ([INDEX, SEARCH].includes(id) ? '\0' + id : undefined),
    load(id) {
      if (id !== '\0' + INDEX && id !== '\0' + SEARCH) return
      const index = {}
      const pieces = []
      const read = (dir, name) => {
        const file = join(root, dir, name)
        if (!existsSync(file)) return null
        this.addWatchFile(file)
        const text = readFileSync(file, 'utf8')
        return name.endsWith('.md') ? compileLesson(text, file) : JSON.parse(text)
      }
      for (const dir of readdirSync(root)) {
        const lesson = read(dir, 'lesson.md')
        if (!lesson) continue
        const { meta, sections } = lesson
        index[meta.day] = { ...meta, sections: sections.map(({ id, title }) => ({ id, title })) }
        if (id === '\0' + SEARCH) pieces.push(...searchPieces({ lesson, build: read(dir, 'build.md'), interview: read(dir, 'interview.json') ?? [] }))
      }
      return { code: `export default ${JSON.stringify(id === '\0' + SEARCH ? pieces : index)}`, moduleType: 'js' }
    },
    transform(source, id) {
      if (!/(lesson|build)\.md$/.test(id)) return
      const { files, ...lesson } = compileLesson(source, id)
      for (const f of files) this.addWatchFile(f)
      return { code: `export default ${JSON.stringify(lesson)}`, moduleType: 'js' }
    },
  }
}
