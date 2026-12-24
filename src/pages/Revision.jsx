import { useEffect, useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { getDay, lessonIndex, loadQuiz } from '../services/lessons.js'
import { quizFor } from '../services/progress/model.js'
import Rich from '../components/Rich.jsx'
import { CodeBlock } from '../components/Blocks.jsx'

function Missed({ day, ids }) {
  const [quiz, setQuiz] = useState([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    loadQuiz(day).then(setQuiz, () => setFailed(true))
  }, [day])
  if (failed) return <p className="muted">These questions could not be loaded. Check your connection.</p>
  return quiz.filter((q) => ids.includes(q.id)).map((q) => (
    <details className="reveal" key={q.id}>
      <summary><Rich text={q.question} /></summary>
      <div className="reveal-body">
        {q.code && <CodeBlock lang="ts" title="Code" code={q.code} />}
        {q.type === 'open' ? <p><Rich text={q.modelAnswer} /></p> : <><p><strong><Rich text={q.options[q.answer]} /></strong></p><p><Rich text={q.explanations[q.answer]} /></p></>}
      </div>
    </details>
  ))
}

export default function Revision() {
  const { progress } = useProgress()
  const missed = Object.keys(progress.quizzes).map(Number).filter((d) => lessonIndex[d] && quizFor(progress, d).wrong.length)
  const done = Object.keys(progress.completed).map(Number).sort((a, b) => a - b)
  return (
    <>
      <h1>Revision</h1>
      <section>
        <h2>Quiz answers to review</h2>
        {!missed.length && <p className="muted">Nothing to review. Questions you miss will appear here until you get them right.</p>}
        {missed.map((d) => (
          <div key={d} className="missed">
            <h3>Day {d}: {getDay(d)?.focus}</h3>
            <Missed day={d} ids={quizFor(progress, d).wrong} />
            <a className="more" href={`#/day/${d}/knowledge-check`}>Go to the quiz</a>
          </div>
        ))}
      </section>
      <section>
        <h2>Lessons you finished</h2>
        {!done.length && <p className="muted">Finish a lesson and its summary will appear here.</p>}
        {done.map((d) => (
          <div key={d} className="missed"><h3>Day {d}: {getDay(d)?.focus}</h3><p>{lessonIndex[d]?.summary}</p><a className="more" href={`#/day/${d}/revision`}>Revision notes</a></div>
        ))}
      </section>
    </>
  )
}
