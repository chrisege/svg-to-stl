/** @file Defines physical plate dimensions and the shared SVG placement in millimeters. */
export interface Plate {
  width: number
  height: number
  base: number
  relief: number
  border: Border
  invert: boolean
}

export interface Placement {
  width: number
  x: number
  y: number
  mirror: boolean
}

export interface Border {
  enabled: boolean
  width: number
  inset: number
}

export const defaultPlate: Plate = {
  width: 101.6, height: 139.7, base: 3.175, relief: 1.27, invert: false,
  border: { enabled: false, width: 1.524, inset: 3.048 },
}

/** Clamps the frame to the current plate while preserving room for its interior opening. */
export function borderDimensions(plate: Plate) {
  const half = Math.min(plate.width, plate.height) / 2
  const maxWidth = Math.min(15, half / 2)
  const width = Math.max(0.25, Math.min(plate.border.width, maxWidth))
  const maxInset = Math.min(40, half - width - 0.25)
  const inset = Math.max(0, Math.min(plate.border.inset, maxInset))
  return { width, inset, maxWidth, maxInset }
}
export const defaultPlacement: Placement = { width: 76.2, x: 0, y: 0, mirror: true }

/** Returns the SVG rectangle relative to the top-left of the plate. Positive offsets move right and down. */
export function artworkBounds(plate: Plate, placement: Placement, aspect: number) {
  const width = placement.width
  const height = width / aspect
  return {
    width,
    height,
    x: (plate.width - width) / 2 + placement.x,
    y: (plate.height - height) / 2 + placement.y,
  }
}

/** Fits the entire SVG viewport on the plate with ten percent padding on each side. */
export function fitArtwork(plate: Plate, aspect: number, mirror: boolean): Placement {
  return { width: Math.min(plate.width, plate.height * aspect) * 0.8, x: 0, y: 0, mirror }
}

export interface BackLabel {
  text: string
  depth: number
  mode: 'recessed' | 'raised'
}

export const defaultBackLabel: BackLabel = { text: '', depth: 0.4064, mode: 'recessed' }

/** Keeps a recessed label from cutting through the plate. */
export function labelDepth(label: BackLabel, plate: Plate) {
  return label.mode === 'raised' ? label.depth : Math.min(label.depth, plate.base * 0.8)
}
