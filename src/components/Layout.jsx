import { useApp } from '../hooks/useApp.js'
import { useProgress } from '../hooks/useProgress.jsx'
import { applyUpdate } from '../services/app/install.js'

const MAIN = [
  ['dashboard', 'Dashboard'], ['today', "Today's lesson"], ['roadmap', 'Roadmap'], ['lessons', 'All lessons'], ['search', 'Search'],
  ['practice', 'Practice and quizzes'], ['bookmarks', 'Bookmarks'], ['revision', 'Revision'], ['progress', 'Progress'],
]
const PHONE = [['dashboard', 'Home'], ['today', 'Today'], ['roadmap', 'Roadmap'], ['practice', 'Practice'], ['more', 'More']]
const WARNINGS = {
  blocked: 'Your progress is not being saved. Browser storage is full or turned off. You can keep reading.',
  damaged: 'Some saved progress could not be read. A copy was kept in this browser, and you are starting from a clean state.',
}

const links = (items, current) =>
  items.map(([id, label]) => (
    <a key={id} href={`#/${id}`} aria-current={id === current ? 'page' : undefined}>{label}</a>
  ))

export default function Layout({ current, children }) {
  const { profiles, activeId, warning, store } = useProgress()
  const { update } = useApp()
  const phoneCurrent = PHONE.some(([id]) => id === current) ? current : 'more'
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus() }}>Skip to content</a>
      <nav className="side" aria-label="Main">
        <strong>AI Learning Companion</strong>
        {links(MAIN, current)}
        <div className="side-foot">
          <span className="muted">{profiles.find((p) => p.id === activeId)?.name}</span>
          <button className="link" onClick={store.closeProfile}>Switch learner</button>
          <a href="#/more" aria-current={current === 'more' ? 'page' : undefined}>Settings</a>
        </div>
      </nav>
      <main id="main" tabIndex={-1}>
        {warning && <p className="warning" role="alert">{WARNINGS[warning]}</p>}
        {update && <div className="update" role="status"><span>A new version is ready. Your progress stays.</span><button className="btn quiet" onClick={applyUpdate}>Update</button></div>}
        {children}
      </main>
      <nav className="bar" aria-label="Main">{links(PHONE, phoneCurrent)}</nav>
    </div>
  )
}
