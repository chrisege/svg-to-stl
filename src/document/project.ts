/** @file Defines the portable, versioned project file and validates saved plate settings. */
import type { BackLabel, Placement, Plate } from './plate'
import type { Unit } from './units'

import { validSeparations, type Separations } from '@/separations/settings'

export interface Project {
  spots?: Separations
  spotMode?: boolean
  artwork: { name: string; source: string }
  plate: Plate
  placement: Placement
  label: BackLabel
  unit: Unit
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function within(value: unknown, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function validPlate(value: unknown): value is Plate {
  if (!record(value) || !record(value.border)) return false
  return within(value.width, 5, 500) && within(value.height, 5, 500) &&
    within(value.base, 0.25, 75) && within(value.relief, 0, 75) &&
    typeof value.invert === 'boolean' && typeof value.border.enabled === 'boolean' &&
    within(value.border.width, 0.25, 15) && within(value.border.inset, 0, 40)
}

function validPlacement(value: unknown): value is Placement {
  return record(value) && within(value.width, 0.001, 500) && within(value.x, -750, 750) &&
    within(value.y, -750, 750) && typeof value.mirror === 'boolean'
}

function validLabel(value: unknown): value is BackLabel {
  return record(value) && typeof value.text === 'string' && value.text.length <= 64 &&
    within(value.depth, 0.05, 5) && (value.mode === 'raised' || value.mode === 'recessed')
}

/** Stores the source SVG with its settings. Physical values remain in millimeters. */
export function serializeProject(project: Project) {
  return JSON.stringify({ format: 'relief-studio', version: 1, ...project }, null, 2) + '\n'
}

/** Checks the file before any editor state changes. The embedded SVG is decoded separately. */
export function parseProject(source: string): Project {
  let value: unknown
  try {
    value = JSON.parse(source)
  } catch {
    throw new Error('Choose a valid Relief Studio project.')
  }
  if (!record(value) || value.format !== 'relief-studio') {
    throw new Error('Choose a valid Relief Studio project.')
  }
  if (value.version !== 1) throw new Error('This Relief Studio project version is unsupported.')
  const { artwork, plate, placement, label, unit } = value
  if (!record(artwork) || typeof artwork.name !== 'string' || !artwork.name.trim() ||
      typeof artwork.source !== 'string' || !artwork.source.trim() ||
      !validPlate(plate) || !validPlacement(placement) || !validLabel(label) ||
      (unit !== 'in' && unit !== 'mm' && unit !== 'cm')) {
    throw new Error('This project has missing or invalid settings.')
  }
  if (value.spots !== undefined && !validSeparations(value.spots)) throw new Error('Invalid spot separation settings.')
  if (value.spotMode !== undefined && typeof value.spotMode !== 'boolean') throw new Error('Invalid separation mode.')
  return { ...(value.spots ? {spots:value.spots,spotMode:value.spotMode !== false}:{}), artwork: { name: artwork.name, source: artwork.source }, plate, placement, label, unit }
}
