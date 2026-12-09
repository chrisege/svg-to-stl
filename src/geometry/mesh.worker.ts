/** @file Builds meshes off the UI thread and transfers the finished buffers back to the editor. */
import Module from 'manifold-3d'
import wasmUrl from 'manifold-3d/manifold.wasm?url'
import type { BackLabel, Plate } from '@/document/plate'
import { buildPlateMesh, type PlateMesh } from './plate-mesh'
import type { ArtworkRaster } from './raster'

export interface MeshRequest {
  id: number
  plate: Plate
  raster: ArtworkRaster
  back?: { label: BackLabel; raster: ArtworkRaster }
}

export type MeshResponse = { id: number; mesh: PlateMesh } | { id: number; error: string }

const api = Module({ locateFile: () => wasmUrl }).then(module => {
  module.setup()
  return module
})

self.onmessage = async ({ data }: MessageEvent<MeshRequest>) => {
  const { id, plate, raster, back } = data
  try {
    const mesh = buildPlateMesh(await api, plate, raster, back)
    self.postMessage({ id, mesh } satisfies MeshResponse, { transfer: [mesh.vertices.buffer, mesh.triangles.buffer] })
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : 'The plate geometry could not be built.',
    } satisfies MeshResponse)
  }
}
