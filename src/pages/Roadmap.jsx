import { useProgress } from '../hooks/useProgress.jsx'
import { days, weeks } from '../services/lessons.js'
import { currentDay, isDone } from '../services/progress/model.js'

export default function Roadmap() {
  const { progress } = useProgress()
  const today = currentDay(progress)
  return (
    <>
      <h1>Learning roadmap</h1>
      <p className="muted lead">The order comes from the source book. You can open any day, in any order.</p>
      {weeks.map((w) => (
        <section key={w.week}>
          <h2>Week {w.week}: {w.theme}</h2>
          <ol className="road">
            {days.filter((d) => d.week === w.week).map((d) => (
              <li key={d.day} className={isDone(progress, d.day) ? 'done' : d.day === today ? 'now' : ''}>
                <a href={`#/day/${d.day}`}>
                  <span className="dot" aria-hidden="true">{isDone(progress, d.day) ? '✓' : d.day}</span>
                  <span><strong>Day {d.day}: {d.focus}</strong><span className="muted">{d.task}</span>
                    {isDone(progress, d.day) && <span className="sr">Complete</span>}{d.day === today && <span className="tag green">Current day</span>}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  )
}
