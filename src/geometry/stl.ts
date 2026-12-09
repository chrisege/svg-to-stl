/** @file Encodes the shared preview mesh as a binary STL in millimeter coordinates. */
import type { PlateMesh } from './plate-mesh'

/** Writes one right-handed, outward-facing normal and three vertices per triangle. */
export function encodeStl({ vertices, triangles }: PlateMesh): ArrayBuffer {
  const faces = triangles.length / 3
  const buffer = new ArrayBuffer(84 + faces * 50)
  new Uint8Array(buffer).set(new TextEncoder().encode('Relief Studio | millimeters'))
  const stl = new DataView(buffer)
  stl.setUint32(80, faces, true)

  for (let face = 0; face < faces; face++) {
    const a = 3 * triangles[face * 3]
    const b = 3 * triangles[face * 3 + 1]
    const c = 3 * triangles[face * 3 + 2]
    const ux = vertices[b] - vertices[a]
    const uy = vertices[b + 1] - vertices[a + 1]
    const uz = vertices[b + 2] - vertices[a + 2]
    const vx = vertices[c] - vertices[a]
    const vy = vertices[c + 1] - vertices[a + 1]
    const vz = vertices[c + 2] - vertices[a + 2]
    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx
    const length = Math.hypot(nx, ny, nz) || 1
    let offset = 84 + face * 50
    for (const component of [nx / length, ny / length, nz / length]) {
      stl.setFloat32(offset, component, true)
      offset += 4
    }
    for (const vertex of [a, b, c]) {
      for (let axis = 0; axis < 3; axis++) {
        stl.setFloat32(offset, vertices[vertex + axis], true)
        offset += 4
      }
    }
  }
  return buffer
}

export function downloadStl(mesh: PlateMesh, artworkName: string) {
  const url = URL.createObjectURL(new Blob([encodeStl(mesh)], { type: 'model/stl' }))
  const link = document.createElement('a')
  link.href = url
  link.download = artworkName.replace(/\.svg$/i, '') + '-plate.stl'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
