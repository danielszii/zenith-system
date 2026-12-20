import { useEffect, useState, useCallback, type SetStateAction } from 'react'
import type { Match } from './zenith-data'

// Protótipo local. O servidor deverá controlar credenciais e permissões em produção.
export function useLocalList<T>(name: string, seed: T[]) {
  const key = 'zenith.demo.' + name
  const read = (): T[] => JSON.parse(localStorage.getItem(key) || 'null') ?? seed
  const [items, setItems] = useState(read)
  useEffect(() => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed))
    const sync = (event: StorageEvent) => { if (event.key === key) setItems(read()) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key, seed])
  const save = useCallback((change: SetStateAction<T[]>) => {
    const next = typeof change === 'function' ? change(read()) : change
    localStorage.setItem(key, JSON.stringify(next, (key, value) => key === 'photos' ? [] : value))
    setItems(next)
  }, [key, seed])
  return [items, save] as const
}

export function useCourtLock(id?: string) {
  const [held, setHeld] = useState('')
  useEffect(() => {
    if (!id || !navigator.locks) return
    const controller = new AbortController()
    let release: (() => void) | undefined
    navigator.locks.request('zenith.court.' + id, { signal: controller.signal }, () =>
      new Promise<void>(resolve => {
        release = resolve
        setHeld(id)
      })
    ).catch(error => { if (!controller.signal.aborted) console.error(error) })
    return () => { controller.abort(); release?.(); setHeld('') }
  }, [id])
  return !!id && (!navigator.locks || held === id)
}

export type Operator = { id: string; name: string; password: string }
export function validAccess(m: Match, operator: Operator) {
  return m.id === operator.id && !!m.password && m.password === operator.password
}
