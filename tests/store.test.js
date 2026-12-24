import { beforeEach, expect, test } from 'vitest'
import { createLocalStorageAdapter } from '../src/services/storage/localStorageAdapter.js'
import { createProgressStore } from '../src/services/progress/store.js'
import { setDone, toggleBookmark } from '../src/services/progress/model.js'

function memory() {
  const map = new Map()
  return { map, full: false, getItem: (k) => map.get(k) ?? null, setItem(k, v) { if (this.full) throw new Error('full'); map.set(k, v) } }
}
let disk
beforeEach(() => { disk = memory() })
const openTab = async (session = memory()) => {
  const s = createProgressStore(createLocalStorageAdapter(disk), session)
  await s.init()
  return s
}

test('two learners keep separate progress, and it survives a reload', async () => {
  const s = await openTab()
  await s.addProfile('  One ')
  await s.update((p) => setDone(p, 1, true))
  await s.addProfile('Two')
  expect(s.getState().progress.completed).toEqual({})
  await s.update((p) => setDone(p, 2, true))
  const [one, two] = s.getState().profiles
  expect(one.name).toBe('One')

  const again = await openTab()
  expect(again.getState().activeId).toBe(two.id)
  expect(Object.keys(again.getState().progress.completed)).toEqual(['2'])
  await again.selectProfile(one.id)
  expect(Object.keys(again.getState().progress.completed)).toEqual(['1'])
})

test('two tabs can use different learners', async () => {
  const sessionA = memory()
  const a = await openTab(sessionA)
  await a.addProfile('One')
  const id = a.getState().activeId
  const b = await openTab()
  await b.addProfile('Two')
  expect((await openTab(sessionA)).getState().activeId).toBe(id)
})

test('two tabs with one learner do not undo each other', async () => {
  const a = await openTab()
  await a.addProfile('One')
  const b = await openTab()
  await a.update((p) => setDone(p, 1, true))
  await b.update((p) => toggleBookmark(p, { key: '1/x' }))
  const { progress } = (await openTab()).getState()
  expect(progress.completed[1]).toBeTruthy()
  expect(progress.bookmarks).toHaveLength(1)
})

test('quick changes are all kept', async () => {
  const s = await openTab()
  await s.addProfile('One')
  await Promise.all([1, 2, 3, 4, 5].map((d) => s.update((p) => setDone(p, d, true))))
  expect(Object.keys((await openTab()).getState().progress.completed)).toHaveLength(5)
})

test('full storage warns, keeps working in memory, and saves everything once there is space', async () => {
  const s = await openTab()
  await s.addProfile('One')
  disk.full = true
  await s.update((p) => setDone(p, 1, true))
  await s.update((p) => setDone(p, 2, true))
  expect(s.getState().warning).toBe('blocked')
  expect(Object.keys(s.getState().progress.completed)).toHaveLength(2)
  disk.full = false
  await s.update((p) => setDone(p, 3, true))
  expect(s.getState().warning).toBe(null)
  expect(Object.keys((await openTab()).getState().progress.completed)).toHaveLength(3)
})

test('damaged data is copied, not lost', async () => {
  const s = await openTab()
  await s.addProfile('One')
  const key = `alc:v1:learner:${s.getState().activeId}`
  disk.map.set(key, '{broken')
  const again = await openTab()
  expect(again.getState().warning).toBe('damaged')
  expect(disk.map.get(key.replace('v1:', 'v1:damaged:'))).toBe('{broken')
})
