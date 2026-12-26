// Turns compiled lessons into short, searchable pieces at build time.
// Hints, solutions, quizzes and interview answers are left out, so a search never spoils them.
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&amp;': '&' }

// Lines without a full stop, such as list items, get one, so they do not run together.
const join = (a, b) => (a && b ? `${a}${/[\p{L}\p{N})"'%]$/u.test(a) ? '.' : ''} ${b}` : a || b)

export const toText = (html) =>
  html
    .replace(/\s+/g, ' ')
    .replace(/<\/(p|li|h\d|td|th)>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(lt|gt|quot|amp);/g, (e) => ENTITIES[e])
    .split('\n')
    .map((s) => s.trim())
    .reduce(join, '')

const HIDDEN = ['hint', 'solution', 'code']

function blockText(b) {
  if (HIDDEN.includes(b.type)) return ''
  if (b.type === 'html') return toText(b.html)
  if (b.type === 'flow') return b.steps.map((s) => [s.title, s.detail].filter(Boolean).join(': ')).join('. ')
  if (b.type === 'segments') return b.parts.map((p) => p.title).join(', ')
  return [b.title, ...b.blocks.map(blockText)].filter(Boolean).reduce(join, '')
}

// One piece for each small heading, and one for each key idea.
function pieces(blocks, make) {
  const out = []
  let piece = null
  blocks.forEach((b, i) => {
    if (b.type === 'concept') return out.push(make({ concept: b.id, title: b.title, text: b.blocks.map(blockText).reduce(join, '') }))
    const heading = b.type === 'html' && b.html.match(/^<h3>([\s\S]*?)<\/h3>/)
    if (heading || !piece) out.push((piece = make({ block: i, title: heading ? toText(heading[1]) : '', text: '' })))
    if (!heading) piece.text = join(piece.text, blockText(b))
  })
  return out.filter((p) => p.title || p.text)
}

const plain = (s) => s.replace(/`|\*\*/g, '')

export function searchPieces({ lesson, build, interview = [] }) {
  const { day, title, objectives, summary = '' } = lesson.meta
  return [
    { day, title, text: `${summary} ${objectives.join('. ')}`.trim() },
    ...lesson.sections.flatMap((s) => pieces(s.blocks, (p) => ({ day, section: s.id, ...p }))),
    ...interview.map((q) => ({ day, section: 'interview', title: plain(q.question), text: '' })),
    ...(build?.sections ?? []).map((s) => ({ day, section: 'project', step: s.id, title: s.title, text: s.blocks.map(blockText).reduce(join, '') })),
  ]
}
