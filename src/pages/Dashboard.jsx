import { useProgress } from '../hooks/useProgress.jsx'
import { getDay, lessonIndex } from '../services/lessons.js'
import { currentDay, doneCount, isDone, quizFor } from '../services/progress/model.js'
import { plural } from '../utils/format.js'
import DayGrid from '../components/DayGrid.jsx'

export default function Dashboard() {
  const { progress, profiles, activeId, store } = useProgress()
  const today = currentDay(progress)
  const plan = getDay(today)
  const lesson = lessonIndex[today]
  const done = doneCount(progress)
  const resume = progress.last?.day === today && !isDone(progress, today)
  const sectionTitle = resume && (lesson?.sections.find((s) => s.id === progress.last.section)?.title ?? { 'knowledge-check': 'Knowledge check', interview: 'Interview practice' }[progress.last.section])
  const started = done > 0 || progress.last
  const wrong = Object.keys(progress.quizzes).map((d) => [Number(d), quizFor(progress, d).wrong.length]).filter(([, n]) => n)
  const recent = Object.entries(progress.completed).sort((a, b) => b[1] - a[1]).slice(0, 3)
  const near = (n) => {
    const d = getDay(n)
    return d ? <a href={`#/day/${n}`}><span className="muted small">{n < today ? 'Previous' : 'Next'}</span>Day {n}: {d.focus}</a> : <span />
  }
  return (
    <>
      <header className="page-head">
        <h1>{started ? 'Welcome back' : 'Welcome'}, {profiles.find((p) => p.id === activeId)?.name}</h1>
        <button className="btn quiet" onClick={store.closeProfile}>Switch</button>
      </header>

      <a className="btn quiet phone-only" href="#/search">Search the lessons</a>

      <section className="today" aria-labelledby="today-title">
        <div>
          <p className="muted">Day {today} of 30{lesson ? `, about ${lesson.minutes} minutes` : ''}{isDone(progress, today) ? ', complete' : ''}</p>
          <h2 id="today-title">{plan.focus}</h2>
          {sectionTitle && <p className="muted">You stopped at “{sectionTitle}”.</p>}
        </div>
        <div>
          <p className="strong">{lesson ? 'By the end you can' : 'What you will build or practise'}</p>
          {lesson ? <ul>{lesson.objectives.map((o) => <li key={o}>{o}</li>)}</ul> : <p>{plan.task}</p>}
        </div>
        <a className="btn" href={resume && sectionTitle ? `#/day/${today}/${progress.last.section}` : `#/day/${today}`}>
          {!lesson ? 'See the plan for this day' : sectionTitle ? 'Continue learning' : 'Start learning'}
        </a>
        <nav className="prev-next" aria-label="Nearby lessons">{near(today - 1)}{near(today + 1)}</nav>
      </section>

      <section>
        <h2>Your 30 days</h2>
        <p className="muted">{done} of 30 days complete</p>
        <progress max={30} value={done} aria-label="Days complete">{done} of 30</progress>
        <DayGrid />
      </section>

      <div className="two">
        <section>
          <h2>Saved concepts</h2>
          {progress.bookmarks.slice(-3).reverse().map((b) => (
            <a className="row" key={b.key} href={`#/day/${b.day}/concept-${b.id}`}><span>{b.title}</span><span className="tag">Day {b.day}</span></a>
          ))}
          {progress.bookmarks.length ? <a className="more" href="#/bookmarks">All saved concepts</a> : <p className="muted">Press Save on a key idea in a lesson and it will appear here.</p>}
        </section>
        <section>
          <h2>Revise next</h2>
          {wrong.map(([d, n]) => <a className="row" key={d} href="#/revision"><span>Day {d}: {plural(n, 'quiz answer')} to review</span><span className="go">Review</span></a>)}
          {recent.map(([d]) => <a className="row" key={d} href={`#/day/${d}/revision`}><span>Day {d}: {getDay(Number(d))?.focus}</span><span className="go">Read summary</span></a>)}
          {!wrong.length && !recent.length && <p className="muted">Lessons you finish and quiz answers you miss will appear here.</p>}
        </section>
      </div>
    </>
  )
}
