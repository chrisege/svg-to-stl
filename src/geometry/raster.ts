/** @file Samples browser-rendered SVG, including strokes, embedded use elements, and clip paths. */
import type { Artwork } from '@/document/artwork'
import { artworkBounds, type Placement, type Plate } from '@/document/plate'

export interface ArtworkRaster {
  rgba: Uint8ClampedArray<ArrayBuffer>
  width: number
  height: number
}

/** Samples at up to 8 pixels/mm, capped at 1600 samples on the longer side. One extra row and
 * column on each edge let the solid clip precisely at the plate boundary. */
export function rasterizeArtwork(artwork: Artwork, plate: Plate, placement: Placement): ArtworkRaster {
  const density = Math.min(8, 1600 / Math.max(plate.width, plate.height))
  const width = Math.max(1, Math.round(plate.width * density)) + 2
  const height = Math.max(1, Math.round(plate.height * density)) + 2
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('The browser could not create the SVG rendering canvas.')

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.translate(1, 1)
  ctx.scale((width - 2) / plate.width, (height - 2) / plate.height)
  const bounds = artworkBounds(plate, placement, artwork.aspect)
  ctx.translate(bounds.x + (placement.mirror ? bounds.width : 0), bounds.y)
  if (placement.mirror) ctx.scale(-1, 1)
  ctx.drawImage(artwork.image, 0, 0, bounds.width, bounds.height)
  if (plate.invert) {
    ctx.resetTransform()
    ctx.globalCompositeOperation = 'difference'
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, width, height)
  }
  return { rgba: ctx.getImageData(0, 0, width, height).data, width, height }
}

/** Positions a centered, legible label in the same coordinate space as the front SVG. */
export function rasterizeLabel(plate: Plate, text: string, width: number, height: number): ArtworkRaster {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('The browser could not create the back label.')

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.translate(width / 2, height / 2)
  ctx.scale(-(width - 2) / plate.width, (height - 2) / plate.height)
  const fontSize = Math.min(8, plate.height * 0.13)
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`
  ctx.font = `bold ${fontSize * Math.min(1, plate.width * 0.82 / ctx.measureText(text).width)}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#000'
  ctx.fillText(text, 0, 0)
  return { rgba: ctx.getImageData(0, 0, width, height).data, width, height }
}
