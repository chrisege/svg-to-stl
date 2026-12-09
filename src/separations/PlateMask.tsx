/** @file Draws the selected ink's final plate-side mask beneath the placement handles. */
import { useEffect, useRef } from 'react'
import type { ArtworkRaster } from '@/geometry/raster'
import type { Plate } from '@/document/plate'

export default function PlateMask({ raster, plate, color }: { raster: ArtworkRaster; plate: Plate; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    canvas.width = raster.width - 2
    canvas.height = raster.height - 2
    const ctx = canvas.getContext('2d')!
    const pixels = ctx.createImageData(raster.width, raster.height)
    const rgb = parseInt(color.slice(1), 16)
    for (let p = 0; p < pixels.data.length; p += 4) {
      const ink = plate.relief > 0 && raster.rgba[p] < 128
      pixels.data[p] = ink ? rgb >> 16 : 253
      pixels.data[p + 1] = ink ? (rgb >> 8) & 255 : 251
      pixels.data[p + 2] = ink ? rgb & 255 : 246
      pixels.data[p + 3] = 255
    }
    ctx.putImageData(pixels, -1, -1)
  }, [raster, color, plate.relief])
  return <foreignObject width={plate.width} height={plate.height} pointerEvents="none">
    <canvas ref={ref} style={{ width: '100%', height: '100%', display: 'block' }} />
  </foreignObject>
}
