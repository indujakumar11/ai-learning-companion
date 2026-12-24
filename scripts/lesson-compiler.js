// Turns a lesson.md file into plain data (sections made of blocks) at build time.
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import MarkdownIt from 'markdown-it'
import container from 'markdown-it-container'
import hljs from 'highlight.js/lib/common'
import { parse as parseYaml } from 'yaml'

const CONTAINERS = ['concept', 'hint', 'solution', 'note', 'correction']

// html: false means raw HTML in a lesson is shown as text, never executed.
const md = new MarkdownIt({ html: false, linkify: false, typographer: false })
for (const name of CONTAINERS) md.use(container, name, { validate: (info) => new RegExp(`^${name}(\\{|\\s*$)`).test(info.trim()) })

const defaultLink = (tokens, i, opts, env, self) => self.renderToken(tokens, i, opts)
md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
  if (/^https?:/.test(tokens[i].attrGet('href') ?? '')) {
    tokens[i].attrSet('target', '_blank')
    tokens[i].attrSet('rel', 'noopener noreferrer')
  }
  return defaultLink(tokens, i, opts, env, self)
}
// Wide tables scroll inside their own box, so the page never does.
md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table>'
md.renderer.rules.table_close = () => '</table></div>'

export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function attrs(info) {
  const out = {}
  for (const m of info.matchAll(/([a-z]+)="([^"]*)"/g)) out[m[1]] = m[2]
  return out
}

const rows = (text) => text.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()))

function fence(token, ctx) {
  const lang = token.info.trim().split(/\s+/)[0]
  const a = attrs(token.info)
  if (lang === 'flow') {
    return { type: 'flow', label: a.label ?? 'Steps', steps: rows(token.content).map(([title, detail]) => ({ title, detail })) }
  }
  if (lang === 'segments') {
    return { type: 'segments', label: a.label ?? 'Parts', parts: rows(token.content).map(([title, size, kind]) => ({ title, size: Number(size), kind })) }
  }
  let code = token.content
  if (a.src) {
    const file = join(ctx.dir, a.src)
    if (!existsSync(file)) throw new Error(`${ctx.file}: code file not found: ${a.src}`)
    ctx.files.push(file)
    code = readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
  }
  code = code.replace(/\n$/, '')
  const html = lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : md.utils.escapeHtml(code)
  return { type: 'code', lang, title: a.title ?? null, code, html }
}

function toBlocks(tokens, ctx) {
  const blocks = []
  let plain = []
  const flush = () => {
    if (plain.length) blocks.push({ type: 'html', html: md.renderer.render(plain, md.options, {}) })
    plain = []
  }
  // One block per top-level element, so the app can remember the exact paragraph.
  let depth = 0
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    const m = depth === 0 && t.type.match(/^container_(\w+)_open$/)
    if (m) {
      flush()
      let level = 1
      let j = i + 1
      for (; level > 0; j++) level += tokens[j].type.startsWith('container_') ? tokens[j].nesting : 0
      const a = attrs(t.info)
      const block = { type: m[1], title: a.title ?? null, blocks: toBlocks(tokens.slice(i + 1, j - 1), ctx) }
      if (m[1] === 'concept') {
        if (!a.id || !a.title) throw new Error(`${ctx.file}: a concept needs an id and a title`)
        block.id = a.id
        ctx.concepts.push({ id: a.id, title: a.title })
      }
      blocks.push(block)
      i = j - 1
      continue
    }
    if (depth === 0 && t.type === 'fence') {
      flush()
      blocks.push(fence(t, ctx))
      continue
    }
    depth += t.nesting
    plain.push(t)
    if (depth === 0) flush()
  }
  flush()
  return blocks
}

export function compileLesson(source, file) {
  const m = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error(`${file}: missing the --- header block`)
  const meta = parseYaml(m[1])
  const ctx = { file, dir: dirname(file), files: [], concepts: [] }
  const tokens = md.parse(m[2], {})
  const sections = []
  let current = null
  let depth = 0
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (depth === 0 && t.type === 'heading_open' && t.tag === 'h2') {
      const title = tokens[i + 1].content
      current = { id: slug(title), title, tokens: [] }
      sections.push(current)
      i += 2
      continue
    }
    if (!current) throw new Error(`${file}: text before the first ## heading`)
    depth += t.nesting
    current.tokens.push(t)
  }
  const out = sections.map((s) => ({ id: s.id, title: s.title, blocks: toBlocks(s.tokens, ctx) }))
  return { meta: { ...meta, concepts: ctx.concepts }, sections: out, files: ctx.files }
}
