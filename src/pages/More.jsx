import { useProgress } from '../hooks/useProgress.jsx'

const THEMES = { auto: 'Match device', light: 'Light', dark: 'Dark' }

export default function More() {
  const { progress, profiles, activeId, store } = useProgress()
  return (
    <>
      <h1>More</h1>
      <nav className="phone-only" aria-label="More pages">
        {[['lessons', 'All lessons'], ['bookmarks', 'Bookmarks'], ['revision', 'Revision'], ['progress', 'Progress']].map(([id, label]) => <a className="row" key={id} href={`#/${id}`}>{label}</a>)}
      </nav>
      <section>
        <h2>Appearance</h2>
        <div className="filters" role="group" aria-label="Appearance">
          {Object.entries(THEMES).map(([id, label]) => <button key={id} aria-pressed={progress.prefs.theme === id} onClick={() => store.update((p) => ({ ...p, prefs: { ...p.prefs, theme: id } }))}>{label}</button>)}
        </div>
      </section>
      <section>
        <h2>Learner</h2>
        <p>You are learning as <strong>{profiles.find((p) => p.id === activeId)?.name}</strong>.</p>
        <button className="btn quiet" onClick={store.closeProfile}>Switch or add a learner</button>
        <p className="muted small">Progress is saved in this browser only. It does not move to your other devices.</p>
      </section>
    </>
  )
}
