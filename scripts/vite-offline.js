import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

// After the build, writes dist/sw.js with the list of all files and a version made from their content.
export default function offline() {
  let out
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = readdirSync(out, { recursive: true })
        .map((f) => f.replaceAll('\\', '/'))
        .filter((f) => f !== 'sw.js' && statSync(join(out, f)).isFile())
        .sort()
      const source = readFileSync('scripts/service-worker.js', 'utf8')
      const hash = createHash('sha256').update(source)
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)))
      writeFileSync(join(out, 'sw.js'), source.replace("'__VERSION__'", () => JSON.stringify(hash.digest('hex').slice(0, 12))).replace("['__FILES__']", () => JSON.stringify(files)))
    },
  }
}
