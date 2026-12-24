import Rich from './Rich.jsx'

const LEVELS = { basic: 'Basic', intermediate: 'Intermediate', scenario: 'Scenario', engineering: 'Engineering' }

export default function Interview({ questions }) {
  return (
    <div>
      <p className="muted">Say your answer aloud before you open the explanation.</p>
      {questions.map((q) => (
        <details className="reveal" key={q.question}>
          <summary><span className="level">{LEVELS[q.level]}</span><Rich text={q.question} /></summary>
          <div className="reveal-body prose">{q.answer.split('\n\n').map((p, i) => <p key={i}><Rich text={p} /></p>)}</div>
        </details>
      ))}
    </div>
  )
}
