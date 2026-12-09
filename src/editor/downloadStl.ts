/** @file Downloads a plate as an STL with a filename derived from the imported SVG. */
import type { PlateMesh } from '@/geometry/plate-mesh'
import { encodeStl } from '@/geometry/stl'
import { downloadFile } from './downloadFile'

export function downloadStl(mesh: PlateMesh, artworkName: string) {
  const filename = artworkName.replace(/\.svg$/i, '') + '-plate.stl'
  downloadFile(new Blob([encodeStl(mesh)], { type: 'model/stl' }), filename)
}
