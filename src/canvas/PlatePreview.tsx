/** @file Hosts the orbitable 3D plate and exposes reset and zoom actions. */
import { useEffect, useRef, useState } from 'react'
import { Box, Focus, Minus, Orbit, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PlateMesh } from '@/geometry/plate-mesh'
import { createPlateScene } from './plate-scene'

export default function PlatePreview({ mesh, plates, pending }: { mesh: PlateMesh | null; plates?: { mesh: PlateMesh; color: string }[]; pending: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const viewport = useRef<ReturnType<typeof createPlateScene> | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!host.current) return
    try {
      const scene = createPlateScene(host.current)
      viewport.current = scene
      return () => {
        scene.dispose()
        viewport.current = null
      }
    } catch {
      setUnavailable(true)
    }
  }, [])

  useEffect(() => viewport.current?.setPlates(plates ?? (mesh ? [{ mesh }] : [])), [mesh, plates])

  return (
    <div className="preview-stage" aria-busy={pending}>
      <div
        ref={host}
        className="mesh-view"
        tabIndex={0}
        aria-label="Orbit the 3D plate with arrow keys"
        onKeyDown={event => {
          const step = 0.12
          const directions: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step],
          }
          const direction = directions[event.key]
          if (!direction) return
          event.preventDefault()
          viewport.current?.orbit(...direction)
        }}
      />
      {(unavailable || !(plates ? plates.length : mesh)) && <div className="preview-empty"><Box size={22} />
        {unavailable ? '3D preview requires WebGL' : pending ? 'Building plate…' : '3D plate preview'}
      </div>}
      <div className="preview-tools" aria-label="Preview controls">
        <Button size="icon-sm" variant="ghost" aria-label="Reset 3D view" title="Reset 3D view" disabled={unavailable} onClick={() => viewport.current?.reset()}><Focus /></Button>
        <span />
        <Button size="icon-sm" variant="ghost" aria-label="Zoom out" title="Zoom out" disabled={unavailable} onClick={() => viewport.current?.zoom(0.85)}><Minus /></Button>
        <Button size="icon-sm" variant="ghost" aria-label="Zoom in" title="Zoom in" disabled={unavailable} onClick={() => viewport.current?.zoom(1 / 0.85)}><Plus /></Button>
      </div>
      <span className="stage-hint"><Orbit size={15} /> Drag to orbit · Scroll to zoom</span>
    </div>
  )
}
