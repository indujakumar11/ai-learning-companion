import { useProgress } from '../hooks/useProgress.jsx'
import { days, lessonIndex } from '../services/lessons.js'
import { bestAttempt } from '../services/progress/model.js'

export default function Practice() {
  const { progress } = useProgress()
  return (
    <>
      <h1>Practice and quizzes</h1>
      <p className="muted lead">Each lesson has an exercise, a short quiz and interview questions.</p>
      {days.filter((d) => lessonIndex[d.day]).map((d) => {
        const best = bestAttempt(progress, d.day)
        return (
          <section className="practice" key={d.day}>
            <div><h2>Day {d.day}: {d.focus}</h2><p className="muted">{best ? `Best quiz score: ${best.score} of ${best.total}` : 'Quiz not finished yet'}</p></div>
            <div className="row-btns">
              <a className="btn quiet" href={`#/day/${d.day}/exercise`}>Exercise</a>
              <a className="btn quiet" href={`#/day/${d.day}/knowledge-check`}>Quiz</a>
              <a className="btn quiet" href={`#/day/${d.day}/interview`}>Interview</a>
            </div>
          </section>
        )
      })}
    </>
  )
}
