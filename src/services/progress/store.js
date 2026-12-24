import { emptyProgress, normalise } from './model.js'

// Holds the learner list and the active learner's progress, and saves every change.
export function createProgressStore(adapter, session = globalThis.sessionStorage) {
  let state = { ready: false, profiles: [], activeId: null, progress: emptyProgress(), warning: null }
  let queue = Promise.resolve()
  let unsaved = false
  const listeners = new Set()
  const set = (patch) => {
    state = { ...state, ...patch }
    for (const l of listeners) l()
  }
  const key = (id) => `learner:${id}`
  // Changes run one at a time, so two quick changes cannot undo each other.
  const enqueue = (job) => (queue = queue.then(job, job))
  const remember = (id) => {
    try {
      session?.setItem('alc:tab', id)
    } catch {
      // Without session storage the tab simply asks again after a reload.
    }
  }
  const remembered = () => {
    try {
      return session?.getItem('alc:tab') ?? null
    } catch {
      return null
    }
  }

  async function read(k) {
    try {
      const { value, damaged } = await adapter.load(k)
      if (damaged) set({ warning: 'damaged' })
      return value
    } catch {
      set({ warning: 'blocked' })
      return null
    }
  }
  async function write(k, value) {
    try {
      await adapter.save(k, value)
      unsaved = false
      if (state.warning === 'blocked') set({ warning: null })
    } catch {
      unsaved = true
      set({ warning: 'blocked' })
    }
  }
  const readProfiles = async () => {
    const list = await read('profiles')
    return Array.isArray(list) ? list.filter((p) => p?.id && p?.name) : []
  }

  async function open(id) {
    const progress = normalise(await read(key(id)))
    unsaved = false
    remember(id)
    set({ activeId: id, progress })
    await write('active', id)
  }

  return {
    getState: () => state,
    subscribe(l) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    init: () =>
      enqueue(async () => {
        const profiles = await readProfiles()
        set({ profiles })
        const id = remembered() ?? (await read('active'))
        if (profiles.some((p) => p.id === id)) await open(id)
        set({ ready: true })
      }),
    addProfile: (name) =>
      enqueue(async () => {
        const clean = name.trim().slice(0, 30)
        if (!clean) return
        const saved = await readProfiles()
        const profiles = [...(saved.length ? saved : state.profiles), { id: crypto.randomUUID(), name: clean }]
        await write('profiles', profiles)
        set({ profiles })
        await open(profiles.at(-1).id)
      }),
    selectProfile: (id) => enqueue(() => open(id)),
    closeProfile: () => enqueue(async () => set({ activeId: null, progress: emptyProgress() })),
    update: (change) =>
      enqueue(async () => {
        const id = state.activeId
        if (!id) return
        // Read first: another tab may have saved since we last looked.
        const stored = unsaved ? null : await read(key(id))
        const next = change(stored ? normalise(stored) : state.progress)
        set({ progress: next })
        await write(key(id), next)
      }),
    // Another tab saved something.
    refresh: (changed) =>
      enqueue(async () => {
        if (changed === 'profiles') set({ profiles: await readProfiles() })
        if (state.activeId && changed === key(state.activeId) && !unsaved) {
          const stored = await read(changed)
          if (stored) set({ progress: normalise(stored) })
        }
      }),
  }
}
