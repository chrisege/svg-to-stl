/** @file Refreshes the shared preview and export mesh after artwork or plate edits settle. */
import { useEffect, useRef, useState } from 'react'
import type { Artwork } from '@/document/artwork'
import type { BackLabel, Placement, Plate } from '@/document/plate'
import type { MeshRequest, MeshResponse } from '@/geometry/mesh.worker'
import { rasterizeArtwork, rasterizeLabel } from '@/geometry/raster'

interface Result {
  artwork: Artwork
  plate: Plate
  placement: Placement
  label: BackLabel
  data: MeshResponse
}

export function usePlateMesh(artwork: Artwork | null, plate: Plate, placement: Placement, label: BackLabel) {
  const worker = useRef<Worker | null>(null)
  const request = useRef(0)
  const [result, setResult] = useState<Result>()
  const [failure, setFailure] = useState('')

  useEffect(() => {
    try {
      const instance = new Worker(new URL('../geometry/mesh.worker.ts', import.meta.url), { type: 'module' })
      worker.current = instance
      instance.onerror = () => setFailure('The mesh engine could not start. Reload the page to try again.')
      return () => {
        instance.terminate()
        worker.current = null
      }
    } catch {
      setFailure('The browser could not start the mesh engine.')
    }
  }, [])

  useEffect(() => {
    const instance = worker.current
    if (!artwork || !instance) return
    const id = ++request.current
    instance.onmessage = ({ data }: MessageEvent<MeshResponse>) => {
      if (data.id === id) setResult({ artwork, plate, placement, label, data })
    }

    const timer = window.setTimeout(() => {
      try {
        const raster = rasterizeArtwork(artwork, plate, placement)
        const text = label.text
        const back = text.trim() ? { label, raster: rasterizeLabel(plate, text, raster.width, raster.height) } : undefined
        const buffers = [raster.rgba.buffer]
        if (back) buffers.push(back.raster.rgba.buffer)
        instance.postMessage({ id, plate, raster, back } satisfies MeshRequest, buffers)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The SVG could not be sampled.'
        setResult({ artwork, plate, placement, label, data: { id, error: message } })
      }
    }, 125)

    return () => {
      window.clearTimeout(timer)
      instance.onmessage = null
    }
  }, [artwork, plate, placement, label])

  const current = result && result.artwork === artwork && result.plate === plate && result.placement === placement && result.label === label
  const mesh = result && 'mesh' in result.data ? result.data.mesh : null
  const error = failure || (current && 'error' in result.data ? result.data.error : '')
  return { mesh, currentMesh: current && !error ? mesh : null, error, pending: !!artwork && !current && !error }
}
