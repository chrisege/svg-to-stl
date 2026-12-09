/** @file Makes a watertight plate from SVG relief and an optional back label. */
import { contours } from 'd3-contour'
import type { CrossSection, Manifold, ManifoldToplevel, Vec2 } from 'manifold-3d'
import { borderDimensions, labelDepth, type BackLabel, type Plate } from '@/document/plate'
import type { ArtworkRaster } from './raster'

export interface PlateMesh {
  vertices: Float32Array<ArrayBuffer>
  triangles: Uint32Array<ArrayBuffer>
  hasRelief: boolean
  hasLabel: boolean
  backFaceZ: number
}

/** Converts the browser's antialiased samples to contours in right-handed plate coordinates. */
function traceMask({ CrossSection }: ManifoldToplevel, plate: Plate, { width, height, rgba }: ArtworkRaster) {
  const darkness = new Array<number>(width * height)
  for (let i = 0; i < darkness.length; i++) {
    const offset = i * 4
    darkness[i] = 255 - (0.2126 * rgba[offset] + 0.7152 * rgba[offset + 1] + 0.0722 * rgba[offset + 2])
  }

  const trace = contours().size([width, height]).contour(darkness, 127.5)
  const rings = trace.coordinates.flatMap(polygon => polygon.map(ring => ring.slice(0, -1).map(([x, y]): Vec2 => [
    (x - 1) * plate.width / (width - 2),
    plate.height - (y - 1) * plate.height / (height - 2),
  ])))

  if (!rings.length) return null
  const mask = new CrossSection(rings, 'EvenOdd')
  const simplified = mask.simplify(Math.min(0.06, plate.width / (width - 2) / 2))
  const rectangle = CrossSection.square([plate.width, plate.height])
  try {
    return simplified.intersect(rectangle)
  } finally {
    rectangle.delete()
    simplified.delete()
    mask.delete()
  }
}

/** Builds the vector frame independently of the sampled SVG so its widths are exact. */
function makeBorder({ CrossSection }: ManifoldToplevel, plate: Plate) {
  const { width, inset } = borderDimensions(plate)
  const sections: CrossSection[] = []
  const rectangle = (margin: number) => {
    const square = CrossSection.square([plate.width - margin * 2, plate.height - margin * 2])
    sections.push(square)
    const positioned = square.translate([margin, margin])
    sections.push(positioned)
    return positioned
  }
  try {
    return rectangle(inset).subtract(rectangle(inset + width))
  } finally {
    for (const section of sections.reverse()) section.delete()
  }
}

/** Joins relief to the top and engraves or embosses text underneath. The lowest point is z=0. */
export function buildPlateMesh(
  api: ManifoldToplevel,
  plate: Plate,
  raster: ArtworkRaster,
  back?: { label: BackLabel; raster: ArtworkRaster },
): PlateMesh {
  const owned: Manifold[] = []
  const keep = (solid: Manifold) => {
    owned.push(solid)
    return solid
  }
  let solid = keep(api.Manifold.cube([plate.width, plate.height, plate.base]))
  let hasRelief = false
  let hasLabel = false
  let backFaceZ = 0

  // Extend joined or cut geometry into the base to avoid coplanar contact alone.
  const overlap = Math.min(plate.base / 2, 0.1)
  try {
    if (plate.relief > 0) {
      const front = traceMask(api, plate, raster)
      const frame = plate.border.enabled ? makeBorder(api, plate) : null
      let combined: CrossSection | null = null
      try {
        if (front && frame) combined = front.add(frame)
        const relief = combined ?? front ?? frame
        if (relief && !relief.isEmpty()) {
          const extrusion = keep(relief.extrude(plate.relief + overlap))
          solid = keep(solid.add(keep(extrusion.translate([0, 0, plate.base - overlap]))))
          hasRelief = true
        }
      } finally {
        combined?.delete()
        front?.delete()
        frame?.delete()
      }
    }

    if (back) {
      const lettering = traceMask(api, plate, back.raster)
      try {
        if (lettering && !lettering.isEmpty()) {
          const depth = labelDepth(back.label, plate)
          const raised = back.label.mode === 'raised'
          const extrusion = keep(lettering.extrude(depth + overlap))
          const under = keep(extrusion.translate([0, 0, raised ? -depth : -overlap]))
          if (raised) {
            const joined = keep(solid.add(under))
            solid = keep(joined.translate([0, 0, depth]))
            backFaceZ = depth
          } else {
            solid = keep(solid.subtract(under))
          }
          hasLabel = true
        }
      } finally {
        lettering?.delete()
      }
    }

    if (solid.status() !== 'NoError') throw new Error('The plate geometry could not be built.')
    const mesh = solid.getMesh()
    return { vertices: mesh.vertProperties.slice(), triangles: mesh.triVerts.slice(), hasRelief, hasLabel, backFaceZ }
  } finally {
    for (const item of owned.reverse()) item.delete()
  }
}
