/** @file Stores physical ink assignments, press order, proof appearance and pairwise trap widths. */
import type { Border } from '@/document/plate'

export interface Ink {
  border: Border
  id: string
  name: string
  color: string
  opacity: number
  overprint: boolean
  label?: string
}
export interface Trap { from: string; into: string; mm: number }
export interface Separations {
  inks: Ink[]
  assignments: Record<string, string>
  traps: Trap[]
  paper: string
  marks: boolean
}
const hex = /^#[0-9a-f]{6}$/i
export function initialSeparations(colors: string[], background: string): Separations {
  const inks = colors.map(id => ({ id, border: { enabled: false, width: 1.524, inset: 3.048 }, color: id, name: id, opacity: 0.85, overprint: false }))
  const assignments = Object.fromEntries(colors.map(id => [id, id === background ? '' : id]))
  return { inks, assignments, traps: [], paper: background || '#ffffff', marks: false }
}
export function activeInks(settings: Separations) {
  const used = new Set(Object.values(settings.assignments))
  return settings.inks.filter(ink => used.has(ink.id))
}
/** Keeps a saved label's original date when adding ink and impression order. */
export function passLabel(base: string, ink: Ink, pass: number, count: number) {
  if (ink.label !== undefined) return ink.label
  if (!base) return ''
  const date = base.match(/ · (\d{4}-\d{2}-\d{2})$/)?.[0] || ''
  const suffix = ` · ${pass}/${count} · ${ink.name || ink.id}${date}`
  return base.slice(0, base.length - date.length).slice(0, Math.max(0,64-suffix.length)) + suffix
}
export function validSeparations(raw: unknown): raw is Separations {
  if (!raw || typeof raw !== 'object') return false
  const s = raw as Separations
  if (!Array.isArray(s.inks) || !Array.isArray(s.traps) || !s.assignments || typeof s.assignments !== 'object' || Array.isArray(s.assignments)) return false
  if (!s.inks.every(i => i && i.border && typeof i.border.enabled === 'boolean' && Number.isFinite(i.border.width) && i.border.width >= 0.25 && i.border.width <= 15 && Number.isFinite(i.border.inset) && i.border.inset >= 0 && i.border.inset <= 40 && hex.test(i.id) && hex.test(i.color) && typeof i.name === 'string' && i.name.length <= 32 &&
    typeof i.overprint === 'boolean' && Number.isFinite(i.opacity) && i.opacity >= 0 && i.opacity <= 1 &&
    (i.label === undefined || typeof i.label === 'string' && i.label.length <= 64))) return false
  const ids = new Set(s.inks.map(i => i.id))
  return ids.size === s.inks.length && hex.test(s.paper) && typeof s.marks === 'boolean' &&
    Object.entries(s.assignments).every(([color,id]) => hex.test(color) && (id === '' || ids.has(id))) &&
    s.traps.every(t => t && ids.has(t.from) && ids.has(t.into) && t.from !== t.into && Number.isFinite(t.mm) && t.mm >= 0 && t.mm <= 3)
}

/** Redirect the entire source pass, retaining its ink definition for later reassignment. */
export function combineInks(settings: Separations, keep: string, source: string): Separations {
  const assignments = Object.fromEntries(Object.entries(settings.assignments).map(([paint, id]) =>
    [paint, id === source ? keep : id]))
  return { ...settings, assignments }
}
