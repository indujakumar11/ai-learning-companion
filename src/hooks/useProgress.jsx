import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import { createLocalStorageAdapter } from '../services/storage/localStorageAdapter.js'
import { createProgressStore } from '../services/progress/store.js'

function safeAdapter() {
  try {
    return createLocalStorageAdapter(window.localStorage)
  } catch {
    // Storage is switched off in this browser. The app still works, without saving.
    const fail = async () => {
      throw new Error('Storage is not available')
    }
    return { load: fail, save: fail, subscribe: () => () => {} }
  }
}
function safeSession() {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

const adapter = safeAdapter()
const store = createProgressStore(adapter, safeSession())
const Context = createContext(store)

export function ProgressProvider({ children }) {
  useEffect(() => {
    store.init()
    return adapter.subscribe(store.refresh)
  }, [])
  return <Context value={store}>{children}</Context>
}

export function useProgress() {
  const s = useContext(Context)
  return { ...useSyncExternalStore(s.subscribe, s.getState), store: s }
}
