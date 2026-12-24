import { useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { days, lessonIndex } from '../services/lessons.js'
import { isDone } from '../services/progress/model.js'

const FILTERS = { all: 'All', todo: 'To do', done: 'Complete' }

export default function AllLessons() {
  const { progress } = useProgress()
  const [filter, setFilter] = useState('all')
  const list = days.filter((d) => filter === 'all' || isDone(progress, d.day) === (filter === 'done'))
  return (
    <>
      <h1>All lessons</h1>
      <div className="filters" role="group" aria-label="Show">
        {Object.entries(FILTERS).map(([id, label]) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
      </div>
      {list.map((d) => (
        <a className="row" key={d.day} href={`#/day/${d.day}`}>
          <span><strong>Day {d.day}: {d.focus}</strong><span className="muted small block-line">{d.read.length ? `Chapter${d.read.length > 1 ? 's' : ''} ${d.read.join(', ')}` : 'Practice day'}</span></span>
          <span className="muted small">{isDone(progress, d.day) ? '✓ Complete' : lessonIndex[d.day] ? `${lessonIndex[d.day].minutes} min` : 'Coming soon'}</span>
        </a>
      ))}
      {!list.length && <p className="muted">{filter === 'done' ? 'No lessons complete yet.' : 'Every lesson is complete.'}</p>}
    </>
  )
}
