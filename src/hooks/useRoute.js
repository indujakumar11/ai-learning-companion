import { useSyncExternalStore } from 'react'

const subscribe = (l) => {
  window.addEventListener('hashchange', l)
  return () => window.removeEventListener('hashchange', l)
}

// Addresses look like #/day/5/how-it-works. The part after # never reaches
// the server, so refreshing works on GitHub Pages.
export function parseRoute(hash) {
  const [page = '', ...args] = hash.replace(/^#\/?/, '').split('/')
  return { page: page || 'dashboard', args }
}

export function useRoute() {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash))
}
