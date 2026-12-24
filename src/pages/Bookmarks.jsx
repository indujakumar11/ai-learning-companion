import { useProgress } from '../hooks/useProgress.jsx'
import { toggleBookmark } from '../services/progress/model.js'

export default function Bookmarks() {
  const { progress, store } = useProgress()
  const list = [...progress.bookmarks].sort((a, b) => a.day - b.day)
  return (
    <>
      <h1>Bookmarks</h1>
      {!list.length && <p className="muted">Nothing saved yet. Press Save on a key idea in any lesson.</p>}
      {list.map((b) => (
        <div className="row" key={b.key}>
          <a href={`#/day/${b.day}/concept-${b.id}`}><strong>{b.title}</strong><span className="muted small block-line">Day {b.day}</span></a>
          <button className="link" aria-label={`Remove ${b.title}`} onClick={() => store.update((p) => toggleBookmark(p, b))}>Remove</button>
        </div>
      ))}
    </>
  )
}
