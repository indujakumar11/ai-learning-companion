import { useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { setStep } from '../services/progress/model.js'
import Blocks from './Blocks.jsx'

// A longer project, split into steps that are saved one by one.
export default function Build({ day, build, wanted }) {
  const { progress, store } = useProgress()
  const { meta, sections } = build
  const done = progress.builds[day] ?? {}
  // Some projects offer a choice. A step called "Invoice reader: Read amounts" belongs to that choice.
  const tracks = meta.tracks ?? []
  const inTrack = (s, name) => s.title.startsWith(`${name}: `)
  const [track, setTrack] = useState(() => tracks.find((t) => sections.some((s) => s.id === wanted && inTrack(s, t.name)))?.name ?? tracks.find((t) => sections.some((s) => inTrack(s, t.name) && done[s.id]))?.name)
  const steps = tracks.length ? sections.filter((s) => track && inTrack(s, track)) : sections
  const [open, setOpen] = useState(() => (steps.find((s) => s.id === wanted) ?? steps.find((s) => !done[s.id]))?.id)
  const count = steps.filter((s) => done[s.id]).length

  const choose = (name) => {
    setTrack(name)
    setOpen(sections.find((s) => inTrack(s, name) && !done[s.id])?.id)
  }

  const finish = (i) => {
    store.update((p) => setStep(p, day, steps[i].id, true))
    const next = steps[i + 1]?.id
    setOpen(next)
    if (next) requestAnimationFrame(() => {
      const button = document.getElementById(`step-${next}`)
      button?.scrollIntoView({ block: 'start' })
      button?.focus({ preventScroll: true })
    })
  }

  return (
    <>
      <p>{meta.goal}</p>
      {tracks.length > 0 && (
        <fieldset className="tracks">
          <legend>Choose one project</legend>
          {tracks.map((t) => (
            <label key={t.name}>
              <input type="radio" name={`track-${day}`} checked={track === t.name} onChange={() => choose(t.name)} />
              <span><strong>{t.name}</strong><br />{t.text}</span>
            </label>
          ))}
        </fieldset>
      )}
      {steps.length > 0 && <p className="muted" role="status">{count} of {steps.length} steps done. Allow about {meta.minutes} minutes. You can stop after any step and carry on later.</p>}
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.id}>
            <h3><button id={`step-${s.id}`} className="step-toggle" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? undefined : s.id)}>
              <span>{i + 1}. {track ? s.title.slice(track.length + 2) : s.title}</span><span className="muted small">{done[s.id] ? 'Done' : ''}</span><span className="chev" aria-hidden="true" />
            </button></h3>
            {open === s.id && (
              <div className="step-body">
                <Blocks blocks={s.blocks} day={day} />
                {done[s.id]
                  ? <button className="btn quiet" onClick={() => store.update((p) => setStep(p, day, s.id, false))}>Mark as not done</button>
                  : <button className="btn" onClick={() => finish(i)}>{steps[i + 1] ? 'Done, next step' : 'Done'}</button>}
              </div>
            )}
          </li>
        ))}
      </ol>
    </>
  )
}
