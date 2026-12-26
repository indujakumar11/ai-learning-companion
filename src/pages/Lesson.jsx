import { useEffect, useRef, useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { getChapter, getDay, loadLesson } from '../services/lessons.js'
import { isDone, setDone, setLast } from '../services/progress/model.js'
import Blocks from '../components/Blocks.jsx'
import Build from '../components/Build.jsx'
import Interview from '../components/Interview.jsx'
import Quiz from '../components/Quiz.jsx'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function PrevNext({ day }) {
  const link = (n, label) => getDay(n) ? <a href={`#/day/${n}`}><span className="muted small">{label}</span>Day {n}: {getDay(n).focus}</a> : <span />
  return <nav className="prev-next" aria-label="Nearby lessons">{link(day - 1, 'Previous')}{link(day + 1, 'Next')}</nav>
}

function Planned({ day }) {
  const plan = getDay(day)
  const chapters = (label, list) => list.length > 0 && (
    <section><h2>{label}</h2><ul className="plain">{list.map(getChapter).map((c) => <li key={c.chapter}>Chapter {c.chapter}: {c.title} <span className="muted">(pages {c.startPage} to {c.endPage})</span></li>)}</ul></section>
  )
  return (
    <article className="lesson planned">
      <header><p className="muted">Day {day} of 30</p><h1>{plan.focus}</h1></header>
      <p className="note">This lesson has not been written yet. Here is the plan from the source book.</p>
      <section><h2>What you will build or practise</h2><p>{plan.task}</p></section>
      {chapters('Chapters to read', plan.read)}
      {chapters('Chapters to skim', plan.skim)}
      <PrevNext day={day} />
    </article>
  )
}

function Written({ day, lesson, target, place: wantedPlace }) {
  const { progress, store } = useProgress()
  const { meta, sections, quiz } = lesson
  const saved = progress.last?.day === day ? progress.last : null
  const conceptHome = (id) => sections.find((s) => JSON.stringify(s.blocks ?? []).includes(`"id":"${id}"`))
  const concept = target?.startsWith('concept-') ? target.slice(8) : null
  const wanted = concept ? conceptHome(concept)?.id : target
  const start = sections.some((s) => s.id === wanted) ? wanted : saved && sections.some((s) => s.id === saved.section) ? saved.section : sections[0].id

  const [open, setOpen] = useState(() => new Set([start]))
  const [active, setActive] = useState(start)
  const root = useRef(null)
  const firstPlace = useRef(/^\d+$/.test(wantedPlace ?? '') ? Number(wantedPlace) : saved?.section === start && !concept && !wantedPlace ? saved.block ?? 0 : 0)
  const place = useRef({ section: start, block: firstPlace.current })
  const visited = useRef(false)
  const done = isDone(progress, day)

  const show = (id, behavior = calm() ? 'auto' : 'smooth') =>
    requestAnimationFrame(() => {
      const el = document.getElementById(`section-${id}`)
      el?.scrollIntoView({ behavior, block: 'start' })
      el?.querySelector('.section-toggle')?.focus({ preventScroll: true })
    })

  const goTo = (id) => {
    setOpen((s) => new Set(s).add(id))
    setActive(id)
    place.current = { section: id, block: 0 }
    store.update((p) => setLast(p, { day, section: id, block: 0 }))
    show(id)
  }

  // A link to a section, a saved concept, or the exact paragraph from last time.
  useEffect(() => {
    if (!visited.current) store.update((p) => setLast(p, { day, ...place.current }))
    const again = visited.current
    visited.current = true
    setOpen((s) => new Set(s).add(start))
    setActive(start)
    requestAnimationFrame(() => {
      const section = document.getElementById(`section-${start}`)
      const step = wantedPlace && document.getElementById(`step-${wantedPlace}`)
      const el = step ? step : concept ? document.getElementById(`concept-${concept}`) : !again && firstPlace.current > 0 ? section?.querySelector(`[data-block="${firstPlace.current}"]`) : target ? section : null
      if (el) el.scrollIntoView({ block: 'start' })
      else window.scrollTo(0, 0)
    })
    // Runs only when the address changes, not on every saved change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, target, wantedPlace])

  // Remember the paragraph at the top of the screen.
  useEffect(() => {
    let timer
    const save = () => {
      clearTimeout(timer)
      store.update((p) => (p.last?.day === day && p.last.section === place.current.section && p.last.block === place.current.block ? p : setLast(p, { day, ...place.current })))
    }
    const onScroll = () => {
      let now = null
      for (const el of root.current?.querySelectorAll('.section.open') ?? []) {
        if (el.getBoundingClientRect().top > 140) break
        now = { section: el.dataset.id, block: 0 }
        for (const b of el.querySelectorAll('[data-block]')) {
          if (b.getBoundingClientRect().top > 140) break
          now.block = Number(b.dataset.block)
        }
      }
      if (!now) return
      place.current = now
      setActive(now.section)
      clearTimeout(timer)
      timer = setTimeout(save, 600)
    }
    const onHide = () => document.visibilityState === 'hidden' && save()
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [day, store])

  const toggle = (id) => {
    if (!open.has(id)) return goTo(id)
    setOpen((s) => {
      const next = new Set(s)
      next.delete(id)
      return next
    })
  }
  const allOpen = open.size === sections.length
  const sectionIndex = sections.findIndex((s) => s.id === active)

  return (
    <article className="lesson" ref={root}>
      <header>
        <p className="muted">Day {day} of 30, about {meta.minutes} minutes{done ? ', complete' : ''}</p>
        <h1>{meta.title}</h1>
        <p className="strong">By the end you can</p>
        <ul>{meta.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
      </header>

      <div className="lesson-grid">
        <nav className="toc" aria-label="Sections in this lesson">
          <p className="muted small">Section {sectionIndex + 1} of {sections.length}</p>
          <ol>{sections.map((s) => <li key={s.id}><button aria-current={s.id === active ? 'step' : undefined} onClick={() => goTo(s.id)}>{s.title}</button></li>)}</ol>
        </nav>

        <div className="sections">
          <button className="link expand" onClick={() => setOpen(new Set(allOpen ? [active] : sections.map((s) => s.id)))}>{allOpen ? 'Collapse sections' : 'Expand all sections'}</button>
          {sections.map((s, i) => {
            const isOpen = open.has(s.id)
            return (
              <section key={s.id} id={`section-${s.id}`} data-id={s.id} className={`section ${isOpen ? 'open' : ''}`}>
                <h2><button className="section-toggle" aria-expanded={isOpen} aria-controls={`body-${s.id}`} onClick={() => toggle(s.id)}><span className="n">{i + 1}</span><span>{s.title}</span><span className="chev" aria-hidden="true" /></button></h2>
                <div id={`body-${s.id}`} hidden={!isOpen} className="section-body">
                  {isOpen && (s.quiz ? <Quiz day={day} questions={quiz} /> : s.interview ? <Interview questions={s.interview} /> : s.build ? <Build day={day} build={s.build} wanted={wantedPlace} /> : <Blocks blocks={s.blocks} day={day} track />)}
                  {isOpen && sections[i + 1] && <button className="btn next" onClick={() => goTo(sections[i + 1].id)}>Next: {sections[i + 1].title}</button>}
                </div>
              </section>
            )
          })}

          <div className="finish">
            <div><strong>{done ? 'Day complete' : 'Finished this lesson?'}</strong><p className="muted small">{done ? 'You can come back to it at any time.' : 'Mark it complete to move on to the next day.'}</p></div>
            <button className={done ? 'btn quiet' : 'btn'} onClick={() => store.update((p) => setDone(p, day, !done))}>{done ? 'Mark as not complete' : 'Mark as complete'}</button>
          </div>
          <PrevNext day={day} />
          <footer className="muted small">
            Based on {meta.sources.map((s) => `chapter ${s.chapter} (pages ${s.pages})`).join(' and ')} of “From React Developer to AI-Assisted Developer”. Facts checked {meta.checked}.
          </footer>
        </div>
      </div>
    </article>
  )
}

export default function Lesson({ day, section, place }) {
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    loadLesson(day).then(
      (lesson) => live && setState({ status: lesson ? 'ready' : 'planned', lesson }),
      () => live && setState({ status: 'failed' }),
    )
    return () => {
      live = false
    }
  }, [day, attempt])
  useEffect(() => {
    if (state.status === 'planned') window.scrollTo(0, 0)
  }, [state.status])

  if (state.status === 'loading') return <p className="muted" role="status">Opening the lesson…</p>
  if (state.status === 'failed') {
    return (
      <div className="empty">
        <h1>This lesson could not be opened</h1>
        <p>Check your connection, then try again. Your progress is safe.</p>
        <button className="btn" onClick={() => { setState({ status: 'loading' }); setAttempt(attempt + 1) }}>Try again</button>
      </div>
    )
  }
  if (state.status === 'planned') return <Planned day={day} />
  return <Written day={day} lesson={state.lesson} target={section} place={place} />
}
