import { useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { toggleBookmark } from '../services/progress/model.js'

export function CodeBlock({ lang, title, code, html }) {
  const [state, setState] = useState('Copy')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setState('Copied')
    } catch {
      setState('Could not copy')
    }
    setTimeout(() => setState('Copy'), 1800)
  }
  return (
    <figure className="code">
      <figcaption>
        <span>{title ?? (lang === 'text' ? 'Output' : lang)}</span>
        <button onClick={copy} aria-live="polite">{state}</button>
      </figcaption>
      <pre tabIndex={0}>{html === undefined ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}</pre>
    </figure>
  )
}

function Concept({ day, id, title, blocks }) {
  const { progress, store } = useProgress()
  const key = `${day}/${id}`
  const saved = progress.bookmarks.some((b) => b.key === key)
  return (
    <aside className="concept" id={`concept-${id}`} aria-label={`Key idea: ${title}`}>
      <header>
        <h3>{title}</h3>
        <button aria-pressed={saved} onClick={() => store.update((p) => toggleBookmark(p, { key, day, id, title }))}>{saved ? 'Saved' : 'Save'}</button>
      </header>
      <Blocks day={day} blocks={blocks} />
    </aside>
  )
}

const Reveal = ({ label, className, children }) => (
  <details className={`reveal ${className}`}>
    <summary>{label}</summary>
    <div className="reveal-body">{children}</div>
  </details>
)

function Block({ block, day }) {
  const inner = () => <Blocks day={day} blocks={block.blocks} />
  switch (block.type) {
    // Safe: made at build time from our own Markdown, with raw HTML switched off.
    case 'html': return <div className="prose" dangerouslySetInnerHTML={{ __html: block.html }} />
    case 'code': return <CodeBlock {...block} />
    case 'concept': return <Concept day={day} {...block} />
    case 'hint': return <Reveal className="hint" label={block.title ?? 'Show a hint'}>{inner()}</Reveal>
    case 'solution': return <Reveal className="solution" label={block.title ?? 'Show the solution'}>{inner()}</Reveal>
    case 'note': return <aside className="note"><strong>{block.title ?? 'Good to know'}</strong>{inner()}</aside>
    case 'correction': return <aside className="note correction"><strong>{block.title ?? 'Updated since the book'}</strong>{inner()}</aside>
    case 'flow': return (
      <figure className="flow">
        <figcaption>{block.label}</figcaption>
        <ol>{block.steps.map((s, i) => <li key={i}><strong>{s.title}</strong>{s.detail && <span>{s.detail}</span>}</li>)}</ol>
      </figure>
    )
    case 'segments': return (
      <figure className="segments">
        <figcaption>{block.label}</figcaption>
        <ul>{block.parts.map((p, i) => <li key={i} className={p.kind} style={{ '--size': p.size }}>{p.title}</li>)}</ul>
      </figure>
    )
    default: return null
  }
}

export default function Blocks({ blocks, day, track = false }) {
  return blocks.map((b, i) => (
    <div key={i} className="block" data-block={track ? i : undefined}><Block block={b} day={day} /></div>
  ))
}
