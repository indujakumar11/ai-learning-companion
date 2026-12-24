// The only file that touches localStorage. A cloud adapter with the same
// three functions can replace it later.
const PREFIX = 'alc:v1:'

export function createLocalStorageAdapter(storage = globalThis.localStorage) {
  return {
    async load(key) {
      const raw = storage.getItem(PREFIX + key)
      if (raw === null) return { value: null, damaged: false }
      try {
        return { value: JSON.parse(raw), damaged: false }
      } catch {
        // Keep the unreadable text so nothing is lost for good.
        storage.setItem(`${PREFIX}damaged:${key}`, raw)
        return { value: null, damaged: true }
      }
    },
    async save(key, value) {
      storage.setItem(PREFIX + key, JSON.stringify(value))
    },
    subscribe(listener) {
      const onStorage = (e) => e.key?.startsWith(PREFIX) && listener(e.key.slice(PREFIX.length))
      globalThis.addEventListener?.('storage', onStorage)
      return () => globalThis.removeEventListener?.('storage', onStorage)
    },
  }
}
