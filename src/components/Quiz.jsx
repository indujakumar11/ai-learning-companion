import { useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { answerQuestion, bestAttempt, quizFor, retryQuiz } from '../services/progress/model.js'
import { CodeBlock } from './Blocks.jsx'
import Rich from './Rich.jsx'

function Result({ correct, children }) {
  return <div className={`result ${correct ? 'right' : 'wrong'}`} role="status"><strong>{correct ? 'Correct' : 'Not quite'}</strong><div>{children}</div></div>
}

export function Question({ q, number, given, onAnswer }) {
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const name = `${q.id}-label`
  return (
    <li className="question">
      <p className="q-text" id={name}><span className="q-num">{number}.</span> <Rich text={q.question} /></p>
      {q.code && <CodeBlock lang="ts" title="Code" code={q.code} />}
      {q.type === 'open' ? (
        <>
          <textarea aria-labelledby={name} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer first, then compare." />
          {!shown && !given && <button className="btn quiet" onClick={() => setShown(true)}>Compare with a model answer</button>}
          {(shown || given) && <p className="model"><strong>Model answer.</strong> <Rich text={q.modelAnswer} /></p>}
          {shown && !given && (
            <div className="row-btns">
              <button className="btn quiet" onClick={() => onAnswer(true)}>I had the main points</button>
              <button className="btn quiet" onClick={() => onAnswer(false)}>I missed something</button>
            </div>
          )}
          {given && <p className="muted">{given.correct ? 'You marked this as correct.' : 'You marked this for review.'}</p>}
        </>
      ) : (
        <>
          <div className="options" role="group" aria-labelledby={name}>
            {q.options.map((o, i) => {
              const mark = !given ? '' : i === q.answer ? 'right' : i === given.answer ? 'wrong' : ''
              return (
                <button key={i} className={mark} disabled={Boolean(given)} onClick={() => onAnswer(i)}>
                  <span><Rich text={o} /></span>
                  {mark && <em>{mark === 'right' ? 'Correct answer' : 'Your answer'}</em>}
                </button>
              )
            })}
          </div>
          {given && (
            <Result correct={given.correct}>
              <p><Rich text={q.explanations[given.answer]} /></p>
              {!given.correct && <p><Rich text={q.explanations[q.answer]} /></p>}
            </Result>
          )}
        </>
      )}
    </li>
  )
}

export default function Quiz({ day, questions }) {
  const { progress, store } = useProgress()
  const [round, setRound] = useState(0)
  const { answers } = quizFor(progress, day)
  const done = questions.every((q) => answers[q.id])
  const score = questions.filter((q) => answers[q.id]?.correct).length
  const best = bestAttempt(progress, day)
  const retry = () => {
    store.update((p) => retryQuiz(p, day))
    setRound(round + 1)
  }
  return (
    <div>
      <p className="muted">Answer from memory. You see the explanation straight away.</p>
      <ol className="questions" key={round}>
        {questions.map((q, i) => (
          <Question key={q.id} q={q} number={i + 1} given={answers[q.id]} onAnswer={(a) => store.update((p) => answerQuestion(p, day, questions, q.id, a))} />
        ))}
      </ol>
      {done && (
        <div className="score" role="status">
          <p><strong>{score} of {questions.length} correct.</strong> Best so far: {best?.score} of {best?.total}.</p>
          <button className="btn quiet" onClick={retry}>Try the quiz again</button>
        </div>
      )}
    </div>
  )
}
