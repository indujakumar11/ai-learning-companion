import { useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'

export default function Welcome() {
  const { profiles, store, warning } = useProgress()
  const [name, setName] = useState('')
  const submit = (e) => {
    e.preventDefault()
    store.addProfile(name)
  }
  return (
    <main className="welcome">
      <h1>AI Learning Companion</h1>
      <p>Thirty days, from your first call to a language model to building and explaining real AI apps.</p>
      {warning === 'blocked' && <p className="warning" role="alert">This browser is not letting the app save. You can read the lessons, but your progress will be lost when you close the page.</p>}
      {profiles.length > 0 && (
        <section>
          <h2>Who is learning?</h2>
          <div className="people">{profiles.map((p) => <button key={p.id} className="btn quiet" onClick={() => store.selectProfile(p.id)}>{p.name}</button>)}</div>
        </section>
      )}
      <form onSubmit={submit}>
        <label htmlFor="name">{profiles.length ? 'Add another learner' : 'What should we call you?'}</label>
        <div className="field">
          <input id="name" value={name} maxLength={30} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          <button className="btn" disabled={!name.trim()}>{profiles.length ? 'Add' : 'Start'}</button>
        </div>
      </form>
      <p className="muted small">Each learner has separate progress. It is saved in this browser only, so your phone and laptop will not match. If you have a progress file from another device, enter your name first, then load the file under Settings or More. There is no password, and anyone using this browser can open any learner.</p>
    </main>
  )
}
