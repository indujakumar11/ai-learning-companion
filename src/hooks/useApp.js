import { useSyncExternalStore } from 'react'
import { getAppState, subscribeApp } from '../services/app/install.js'

export const useApp = () => useSyncExternalStore(subscribeApp, getAppState)
