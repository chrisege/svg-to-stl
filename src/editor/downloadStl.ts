/** @file Downloads a plate as an STL with a filename derived from the imported SVG. */
import type { PlateMesh } from '@/geometry/plate-mesh'
import { encodeStl } from '@/geometry/stl'

export function downloadStl(mesh: PlateMesh, artworkName: string) {
  const url = URL.createObjectURL(new Blob([encodeStl(mesh)], { type: 'model/stl' }))
  const link = document.createElement('a')
  link.href = url
  link.download = artworkName.replace(/\.svg$/i, '') + '-plate.stl'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
