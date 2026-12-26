// Searches the lesson pieces on the device. Pure functions, no React.
const flat = (s) => s.toLowerCase().replace(/[’‘]/g, "'")
const LETTER = /[a-z0-9]/

export const prepare = (pieces) => pieces.map((p) => ({ ...p, titleFlat: flat(p.title), textFlat: flat(p.text) }))

// "embeddings" also finds "embedding", and "retry" also finds "retries".
function forms(word) {
  if (word.length > 4 && word.endsWith('ies')) return [word, `${word.slice(0, -3)}y`]
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return [word, word.slice(0, -1)]
  if (word.length > 3 && word.endsWith('y')) return [word, `${word.slice(0, -1)}ies`]
  return [word]
}

export const words = (query) =>
  [...new Set(flat(query).split(/\s+/).map((w) => w.replace(/^["'(,;:!?]+|["'),;:!?.]+$/g, '')).filter(Boolean))].map(forms)

// A match has to begin at the start of a word, so "rag" does not find "storage".
function findWord(text, wordForms, from = 0) {
  let best = null
  for (const form of wordForms) {
    let at = text.indexOf(form, from)
    while (at > 0 && LETTER.test(form[0]) && LETTER.test(text[at - 1])) at = text.indexOf(form, at + 1)
    if (at >= 0 && (!best || at < best.at || (at === best.at && form.length > best.length))) best = { at, length: form.length }
  }
  return best
}

const isWhole = (text, hit) => !LETTER.test(text[hit.at + hit.length] ?? ' ')

function score(piece, list, phrase) {
  let total = 0
  for (const w of list) {
    const inTitle = findWord(piece.titleFlat, w)
    const inText = findWord(piece.textFlat, w)
    if (!inTitle && !inText) return 0
    if (inTitle) total += isWhole(piece.titleFlat, inTitle) ? 12 : 7
    if (inText) {
      total += isWhole(piece.textFlat, inText) ? 3 : 1
      let hit = inText
      for (let n = 0; n < 4 && (hit = findWord(piece.textFlat, w, hit.at + hit.length)); n++) total += 1
    }
  }
  if (list.length > 1 && piece.titleFlat.includes(phrase)) total += 12
  else if (list.length > 1 && piece.textFlat.includes(phrase)) total += 6
  if (piece.concept) total += 4
  if (!piece.section) total += 5
  return total
}

export function search(prepared, query, limit = 30) {
  const list = words(query)
  if (!list.length || list.every(([w]) => w.length < 2)) return { total: 0, results: [], list: [] }
  const phrase = flat(query).trim().replace(/\s+/g, ' ')
  const found = prepared
    .map((piece) => ({ piece, points: score(piece, list, phrase) }))
    .filter((r) => r.points)
    .sort((a, b) => b.points - a.points || a.piece.day - b.piece.day)
  return { total: found.length, results: found.slice(0, limit).map((r) => r.piece), list }
}

// Splits a text into parts, so the page can mark the matches without using HTML.
export function marked(text, list) {
  const low = flat(text)
  const parts = []
  let from = 0
  while (from < text.length) {
    const hit = list.map((w) => findWord(low, w, from)).filter(Boolean).sort((a, b) => a.at - b.at || b.length - a.length)[0]
    if (!hit) break
    if (hit.at > from) parts.push({ text: text.slice(from, hit.at) })
    parts.push({ text: text.slice(hit.at, hit.at + hit.length), hit: true })
    from = hit.at + hit.length
  }
  if (from < text.length) parts.push({ text: text.slice(from) })
  return parts
}

// The part of the text around the first match.
export function snippet(text, list, size = 160) {
  if (text.length <= size) return text
  const hits = list.map((w) => findWord(flat(text), w)).filter(Boolean).map((h) => h.at)
  let start = Math.max(0, (hits.length ? Math.min(...hits) : 0) - 50)
  if (start > 0) start = text.indexOf(' ', start) + 1
  let end = Math.min(text.length, start + size)
  if (end < text.length) end = Math.max(text.lastIndexOf(' ', end), start + 1)
  return `${start > 0 ? '… ' : ''}${text.slice(start, end)}${end < text.length ? ' …' : ''}`
}

export function address({ day, section, concept, step, block }) {
  if (!section) return `#/day/${day}`
  if (concept) return `#/day/${day}/concept-${concept}`
  return `#/day/${day}/${section}${step ? `/${step}` : block ? `/${block}` : ''}`
}
