import { useState } from 'react'
import { useProgress } from '../hooks/useProgress.jsx'
import { isApple } from '../services/app/install.js'
import { doneCount } from '../services/progress/model.js'
import { MAX_SIZE, fileName, makeFile, merge, readFile } from '../services/progress/transfer.js'
import { formatDate, plural } from '../utils/format.js'

// Moves progress between devices with a file, because there is no server.
export default function Transfer() {
  const { progress, profiles, activeId, store } = useProgress()
  const name = profiles.find((p) => p.id === activeId)?.name ?? ''
  const [found, setFound] = useState(null)
  const [message, setMessage] = useState('')
  const [before, setBefore] = useState(null)

  const save = async () => {
    const file = new File([makeFile(name, progress)], fileName(name), { type: 'application/json' })
    // An app on the Home Screen of an iPhone has no downloads list, so use the Share menu there.
    if (isApple() && navigator.standalone && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        setBefore(null)
        setMessage('')
        return
      } catch (e) {
        if (e.name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const a = Object.assign(document.createElement('a'), { href: url, download: file.name })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    setBefore(null)
    setMessage('Your browser is saving the file. Look in your downloads.')
  }

  const choose = async (e) => {
    const file = e.target.files[0]
    e.target.value = '' // So the same file can be chosen again.
    if (!file) return
    setBefore(null)
    setFound(null)
    setMessage('')
    let result
    try {
      result = file.size > MAX_SIZE ? { problem: 'This file is too big to be a progress file.' } : readFile(await file.text())
    } catch {
      result = { problem: 'This file could not be opened.' }
    }
    if (result.problem) setMessage(`${result.problem} Nothing was changed.`)
    else setFound(result)
  }

  const add = async () => {
    const old = store.getState().progress
    await store.update((p) => merge(p, found.progress))
    setFound(null)
    setBefore(old)
    setMessage(`Added. You now have ${plural(doneCount(store.getState().progress), 'day')} complete.`)
  }

  const undo = async () => {
    await store.update(() => before)
    setBefore(null)
    setMessage('Undone. Your progress is as it was before.')
  }

  return (
    <section>
      <h2>Move or back up your progress</h2>
      <p>Save your progress as a file, send it to your other device, then load it there.</p>
      <div className="row-btns transfer">
        <button className="btn quiet" onClick={save}>Save progress file</button>
        <label className="btn quiet file">Load progress file<input type="file" accept=".json,application/json" onChange={choose} /></label>
      </div>
      {found && (
        <div className="note">
          <strong>{found.name ? `Progress of ${found.name}` : 'Progress file'}{found.savedAt ? `, saved ${formatDate(found.savedAt)}` : ''}</strong>
          <p>{plural(found.done, 'day')} complete, {plural(found.progress.bookmarks.length, 'bookmark')}.</p>
          {found.name && found.name !== name && <p className="warning">This file belongs to {found.name}, but you are learning as {name}. Adding it mixes the two.</p>}
          <p>It will be added to your progress here. Nothing you have finished is removed.</p>
          <div className="row-btns">
            <button className="btn" onClick={add}>Add to my progress</button>
            <button className="btn quiet" onClick={() => setFound(null)}>Cancel</button>
          </div>
        </div>
      )}
      <p role="status">{message}</p>
      {before && <button className="btn quiet" onClick={undo}>Undo</button>}
      <p className="muted small">The file contains your name, your bookmarks and your quiz results, but nothing you typed as an answer.</p>
    </section>
  )
}
