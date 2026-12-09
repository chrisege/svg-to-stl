/** @file Verifies sizing, placement, and physical constraints for relief plates. */
import { expect, test } from 'bun:test'
import { artworkBounds, borderDimensions, defaultBackLabel, defaultPlate, fitArtwork, labelDepth } from '../plate'

test('fit centers the full SVG and preserves its aspect ratio and mirror setting', () => {
  const portrait = fitArtwork(defaultPlate, 0.5, true)
  expect(portrait.mirror).toBe(true)
  const bounds = artworkBounds(defaultPlate, portrait, 0.5)
  expect(bounds.height).toBeCloseTo(defaultPlate.height * 0.8)
  expect(bounds.width).toBeCloseTo(bounds.height * 0.5)
  expect(bounds.x * 2 + bounds.width).toBeCloseTo(defaultPlate.width)
  expect(bounds.y * 2 + bounds.height).toBeCloseTo(defaultPlate.height)

  const wide = fitArtwork(defaultPlate, 2, false)
  expect(wide.width).toBeCloseTo(defaultPlate.width * 0.8)
  const moved = artworkBounds(defaultPlate, { ...portrait, x: -2, y: 3 }, 0.5)
  expect(moved.x).toBeCloseTo(bounds.x - 2)
  expect(moved.y).toBeCloseTo(bounds.y + 3)
})

test('a small plate clamps the border without closing its opening', () => {
  const plate = { ...defaultPlate, width: 5, border: { enabled: true, width: 20, inset: 20 } }
  const { width, inset, maxWidth, maxInset } = borderDimensions(plate)
  expect(width).toBe(maxWidth)
  expect(inset).toBe(maxInset)
  expect(plate.width - 2 * (width + inset)).toBeGreaterThan(0)
})

test('a recessed label cannot cut through a thin base', () => {
  const plate = { ...defaultPlate, base: 0.25 }
  expect(labelDepth(defaultBackLabel, plate)).toBeCloseTo(0.2)
  expect(labelDepth({ ...defaultBackLabel, mode: 'raised' }, plate)).toBe(defaultBackLabel.depth)
})
