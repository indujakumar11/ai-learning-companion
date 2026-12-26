import { useProgress } from '../hooks/useProgress.jsx'
import { days } from '../services/lessons.js'
import { bestAttempt, doneCount, quizFor } from '../services/progress/model.js'
import { formatDate, plural } from '../utils/format.js'
import DayGrid from '../components/DayGrid.jsx'

export default function Progress() {
  const { progress } = useProgress()
  const done = doneCount(progress)
  const scored = days.filter((d) => bestAttempt(progress, d.day))
  return (
    <>
      <h1>Progress</h1>
      <section>
        <p><strong className="big">{done}</strong> of 30 days complete</p>
        <progress max={30} value={done} aria-label="Days complete">{done} of 30</progress>
        <DayGrid />
      </section>
      <section>
        <h2>Quiz scores</h2>
        {!scored.length && <p className="muted">Finish a quiz to see your score.</p>}
        {scored.map((d) => {
          const best = bestAttempt(progress, d.day)
          const { attempts } = quizFor(progress, d.day)
          return (
            <a className="row" key={d.day} href={`#/day/${d.day}/knowledge-check`}>
              <span><strong>Day {d.day}: {d.focus}</strong><span className="muted small block-line">{plural(attempts.length, 'attempt')}, last on {formatDate(attempts.at(-1).at)}</span></span>
              <span>Best {best.score} of {best.total}</span>
            </a>
          )
        })}
      </section>
      <p className="muted small">Progress is saved in this browser only. It does not move to your other devices by itself. <a href="#/more">Move or back up your progress</a></p>
    </>
  )
}
