// Offline reading, updates and installing. The app works the same without any of it.
let state = { offline: 'serviceWorker' in navigator ? 'preparing' : 'unsupported', update: false, canInstall: false, installed: false }
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  for (const l of listeners) l()
}
export const getAppState = () => state
export const subscribeApp = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)

let waiting = null
let prompt = null

export function applyUpdate() {
  waiting?.postMessage('update')
}

export async function install() {
  const event = prompt
  if (!event) return
  // The browser allows each prompt to be used once.
  prompt = null
  set({ canInstall: false })
  await event.prompt()
}

// Asks the browser not to clear saved progress when the device is short of space.
const keepData = () => navigator.storage?.persist?.().catch(() => {})

async function startWorker() {
  const sw = navigator.serviceWorker
  let controlled = Boolean(sw.controller)
  sw.addEventListener('controllerchange', () => {
    // The first worker only starts offline reading. A later one brings a new version.
    if (controlled) window.location.reload()
    controlled = true
  })
  try {
    const registration = await sw.register('./sw.js', { updateViaCache: 'none' })
    const ready = (worker) => {
      waiting = worker
      set({ update: true })
    }
    if (registration.waiting && sw.controller) ready(registration.waiting)
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && sw.controller) ready(worker)
        if (worker.state === 'redundant' && !registration.active) set({ offline: 'failed' })
      })
    })
    let checked = Date.now()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || Date.now() - checked < 3600000) return
      checked = Date.now()
      registration.update().catch(() => {})
    })
    await sw.ready
    set({ offline: 'ready' })
  } catch {
    set({ offline: sw.controller ? 'ready' : 'failed' })
  }
}

export function startApp() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  if (standalone) {
    set({ installed: true })
    keepData()
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    prompt = e
    set({ canInstall: true })
  })
  window.addEventListener('appinstalled', () => {
    set({ installed: true, canInstall: false })
    keepData()
  })
  if (import.meta.env.PROD && state.offline !== 'unsupported') {
    // After the page has loaded, so saving the files never slows it down.
    if (document.readyState === 'complete') startWorker()
    else window.addEventListener('load', startWorker, { once: true })
  }
}
