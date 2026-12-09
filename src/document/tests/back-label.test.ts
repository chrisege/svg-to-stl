/** @file Checks the filename-based engraving and its local date format. */
import { expect, test } from 'bun:test'
import { labelForArtwork } from '../back-label'

const localDate = new Date(2026, 0, 5, 23, 59)

test('uses the local date and SVG basename for a shallow recessed label', () => {
  expect(labelForArtwork('Proof 3.SVG', localDate)).toEqual({
    text: 'Proof 3 · 2026-01-05', depth: 0.4064, mode: 'recessed',
  })
})

test('preserves the full date in a long filename and falls back to the date for an empty basename', () => {
  expect(labelForArtwork(`${'a'.repeat(50)}🌿 Proof.svg`, localDate).text)
    .toBe(`${'a'.repeat(50)} · 2026-01-05`)
  expect(labelForArtwork('.svg', localDate).text).toBe('2026-01-05')
})
