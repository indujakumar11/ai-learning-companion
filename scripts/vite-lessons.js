import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { compileLesson } from './lesson-compiler.js'

const INDEX = 'virtual:lesson-index'

// Lets the app import lesson.md files, and gives it a small index of every lesson.
export default function lessons() {
  const root = resolve('lessons')
  return {
    name: 'lessons',
    enforce: 'pre',
    resolveId: (id) => (id === INDEX ? '\0' + INDEX : undefined),
    load(id) {
      if (id !== '\0' + INDEX) return
      const index = {}
      for (const dir of readdirSync(root)) {
        const file = join(root, dir, 'lesson.md')
        if (!existsSync(file)) continue
        this.addWatchFile(file)
        const { meta, sections } = compileLesson(readFileSync(file, 'utf8'), file)
        index[meta.day] = { ...meta, sections: sections.map(({ id, title }) => ({ id, title })) }
      }
      return { code: `export default ${JSON.stringify(index)}`, moduleType: 'js' }
    },
    transform(source, id) {
      if (!/(lesson|build)\.md$/.test(id)) return
      const { files, ...lesson } = compileLesson(source, id)
      for (const f of files) this.addWatchFile(f)
      return { code: `export default ${JSON.stringify(lesson)}`, moduleType: 'js' }
    },
  }
}
