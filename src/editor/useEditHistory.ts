/** @file Tracks immutable document snapshots, grouping typing and continuous pointer gestures. */
import { useLayoutEffect, useRef, useState } from 'react'

export function useEditHistory<T extends object>(documentKey: unknown, current: T, restore: (state: T) => void) {
  const [past, setPast] = useState<T[]>([])
  const [future, setFuture] = useState<T[]>([])
  const previous = useRef(current)
  const key = useRef(documentKey)
  const grouped = useRef(false)

  function boundary() {
    grouped.current = false
  }

  useLayoutEffect(() => {
    const before = previous.current
    previous.current = current
    if (key.current !== documentKey) {
      key.current = documentKey
      boundary()
      setPast([])
      setFuture([])
      return
    }
    if (Object.keys(current).every(field => before[field as keyof T] === current[field as keyof T])) return
    if (JSON.stringify(before) === JSON.stringify(current)) return
    if (!grouped.current) setPast(items => [...items.slice(-99), before])
    grouped.current = true
    setFuture([])
  })

  function travel(redo: boolean) {
    const target = (redo ? future : past).at(-1)
    if (!target) return
    boundary()
    previous.current = target
    setPast(redo ? [...past, current] : past.slice(0, -1))
    setFuture(redo ? future.slice(0, -1) : [...future, current])
    restore(target)
  }

  useLayoutEffect(() => {
    function keyboard(event: KeyboardEvent) {
      const key = event.key.toLowerCase()
      if ((event.metaKey || event.ctrlKey) && !event.altKey && (key === 'z' || key === 'y')) {
        event.preventDefault()
        travel(key === 'y' || event.shiftKey)
      } else if (key.startsWith('arrow') || key === 'enter' || key === ' ') {
        if (event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLInputElement && event.target.type === 'text')) return
        boundary()
      }
    }
    window.addEventListener('keydown', keyboard, true)
    return () => window.removeEventListener('keydown', keyboard, true)
  })

  return { boundary, undo: () => travel(false), redo: () => travel(true), canUndo: !!past.length, canRedo: !!future.length }
}
