/** @file Creates an editable back label using the SVG name and the local calendar date. */
import { defaultBackLabel } from './plate'

/** Retains the date within the editor's 64-character limit, even for a long filename. */
export function labelForArtwork(filename: string, date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-')
  const stem = filename.replace(/\.svg$/i, '').trim()
  const name = stem.slice(0, 64 - day.length - 3).replace(/[\uD800-\uDBFF]$/, '').trimEnd()
  return { ...defaultBackLabel, text: name ? `${name} · ${day}` : day }
}
