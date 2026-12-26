import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { getDay, lessonIndex } from '../services/lessons.js'
import { address, marked, prepare, search, snippet } from '../services/search/search.js'
import { plural } from '../utils/format.js'

const OTHER = { interview: 'Interview practice', project: 'Project build' }
let lastQuery = '' // Kept while the app is open, so Back returns to the same results.

const Marked = ({ text, list }) => marked(text, list).map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : p.text))

function Result({ piece, list }) {
  const { day, section, concept, title, text } = piece
  const place = !section ? 'Whole lesson' : concept ? 'Key idea' : OTHER[section] ?? lessonIndex[day]?.sections.find((s) => s.id === section)?.title
  return (
    <li>
      <a className="row result-row" href={address(piece)}>
        <span>
          <span className="muted small block-line">Day {day}: {getDay(day)?.focus}{place !== title && `, ${place}`}</span>
          <strong><Marked text={title || place} list={list} /></strong>
          {text && <span className="block-line"><Marked text={snippet(text, list)} list={list} /></span>}
        </span>
      </a>
    </li>
  )
}

export default function Search() {
  const [query, setQuery] = useState(lastQuery)
  const [pieces, setPieces] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const wanted = useDeferredValue(query)

  useEffect(() => {
    let live = true
    import('virtual:search-index').then((m) => live && setPieces(prepare(m.default)), () => live && setFailed(true))
    return () => {
      live = false
    }
  }, [attempt])
  useEffect(() => {
    lastQuery = query
  }, [query])

  const { total, results, list } = useMemo(() => (pieces ? search(pieces, wanted) : { total: 0, results: [], list: [] }), [pieces, wanted])
  const status = !wanted.trim() ? '' : !pieces ? (failed ? '' : 'Loading the search…') : !list.length ? 'Type at least two letters.' : total === 0 ? 'Nothing found. Try one word, or a shorter one.' : total > results.length ? `The best ${results.length} of ${total} results. Add a word to narrow them down.` : plural(total, 'result')

  return (
    <>
      <h1>Search</h1>
      <form role="search" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur() }}>
        <label htmlFor="search" className="strong">Search all 30 lessons</label>
        <div className="field"><input id="search" type="search" value={query} maxLength={80} autoComplete="off" autoCapitalize="none" enterKeyHint="search" onChange={(e) => setQuery(e.target.value)} /></div>
      </form>
      {failed && !pieces && (
        <div className="empty">
          <p>The search could not be loaded. Check your connection, then try again.</p>
          <button className="btn" onClick={() => { setFailed(false); setAttempt(attempt + 1) }}>Try again</button>
        </div>
      )}
      <div>
        <p className="muted" role="status">{status}</p>
        {!query.trim() && !failed && <p className="muted">For example: embedding, tool calling, prompt injection. Solutions and quiz answers are not searched, so you will not see them by accident.</p>}
        <ul className="results">{results.map((p) => <Result key={address(p) + p.title} piece={p} list={list} />)}</ul>
      </div>
    </>
  )
}
