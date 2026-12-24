import { useProgress } from '../hooks/useProgress.jsx'
import { days, weeks } from '../services/lessons.js'
import { currentDay, isDone } from '../services/progress/model.js'

export default function DayGrid() {
  const { progress } = useProgress()
  const today = currentDay(progress)
  return weeks.map((w) => (
    <div className="week" key={w.week}>
      <div><span className="muted small">Week {w.week}</span><strong>{w.theme}</strong></div>
      <div className="days">
        {days.filter((d) => d.week === w.week).map((d) => {
          const done = isDone(progress, d.day)
          return (
            <a key={d.day} href={`#/day/${d.day}`} className={`${done ? 'done' : ''} ${d.day === today ? 'now' : ''}`} aria-label={`Day ${d.day}: ${d.focus}${done ? ', complete' : ''}${d.day === today ? ', current' : ''}`}>
              {done && <span aria-hidden="true">✓</span>}{d.day}
            </a>
          )
        })}
      </div>
    </div>
  ))
}
