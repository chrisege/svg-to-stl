/** @file Renders the top-down plate and translates pointer and keyboard input into SVG placement. */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { FileUp, Move } from 'lucide-react'
import type { Artwork } from '@/document/artwork'
import { artworkBounds, borderDimensions, type Placement, type Plate } from '@/document/plate'
import { displayLength, toMillimeters, type Unit, units } from '@/document/units'

import PlateMask from '@/separations/PlateMask'
import type { ArtworkRaster } from '@/geometry/raster'

interface LayoutProps {
  raster?: ArtworkRaster
  inkColor?: string
  spot?: boolean
  artwork: Artwork | null
  plate: Plate
  placement: Placement
  unit: Unit
  moveArtwork: (x: number, y: number) => void
  importArtwork: (file: File) => void
  chooseFile: () => void
}

export default function PlateLayout({ artwork, plate, placement, unit, moveArtwork, importArtwork, chooseFile, spot, raster, inkColor }: LayoutProps) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; startX: number; startY: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const clipId = useId()
  const filterId = useId()
  const bounds = artwork ? artworkBounds(plate, placement, artwork.aspect) : null
  const frame = borderDimensions(plate)
  const borderCenter = frame.inset + frame.width / 2
  const label = `${displayLength(plate.width, unit)} × ${displayLength(plate.height, unit)} ${unit}`

  function point(event: PointerEvent<SVGRectElement>) {
    const matrix = svg.current?.getScreenCTM()
    return matrix && new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  }

  function start(event: PointerEvent<SVGRectElement>) {
    if (event.button !== 0 || drag.current) return
    const start = point(event)
    if (!start) return
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    drag.current = { id: event.pointerId, x: start.x, y: start.y, startX: placement.x, startY: placement.y }
  }

  function move(event: PointerEvent<SVGRectElement>) {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const position = point(event)
    if (!position) return
    const matrix = svg.current?.getScreenCTM()
    if (!matrix) return
    // Offsets are measured from the plate center. Keep the catch distance in screen pixels.
    const x = current.startX + position.x - current.x
    const y = current.startY + position.y - current.y
    const threshold = event.altKey ? 0 : 6
    moveArtwork(Math.abs(x * matrix.a) <= threshold ? 0 : x, Math.abs(y * matrix.d) <= threshold ? 0 : y)
  }

  function nudge(event: KeyboardEvent<SVGRectElement>) {
    const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    const delta = toMillimeters(units[unit].step, unit) * (event.shiftKey ? 10 : 1)
    moveArtwork(placement.x + direction[0] * delta, placement.y + direction[1] * delta)
  }

  return (
    <div
      className="layout-stage"
      onDragOver={event => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault()
      }}
      onDrop={event => {
        event.preventDefault()
        const file = event.dataTransfer.files[0]
        if (file) importArtwork(file)
      }}
    >
      <div className="layout-center">
        <div className="layout-sheet" style={{ '--ratio': plate.width / plate.height } as React.CSSProperties}>
          <svg ref={svg} viewBox={`0 0 ${plate.width} ${plate.height}`} aria-label="Plate layout">
            <defs>
              <clipPath id={clipId}><rect width={plate.width} height={plate.height} /></clipPath>
              <filter id={filterId} colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"
                x={0} y={0} width={plate.width} height={plate.height}>
                <feColorMatrix type="matrix" values={`0 0 0 0 .10  0 0 0 0 .24  0 0 0 0 .17  ${
                  plate.invert ? '.2126 .7152 .0722 0 0' : '-.2126 -.7152 -.0722 0 1'
                }`} />
                <feComponentTransfer><feFuncA type="discrete" tableValues="0 1" /></feComponentTransfer>
              </filter>
            </defs>
            {artwork && bounds && <g clipPath={`url(#${clipId})`}>
              <g filter={spot ? undefined : `url(#${filterId})`}>
                <rect width={plate.width} height={plate.height} fill="white" />
                <image
                  href={artwork.url}
                  x={bounds.x}
                  y={bounds.y}
                  width={bounds.width}
                  height={bounds.height}
                  preserveAspectRatio="none"
                  transform={placement.mirror ? `translate(${2 * bounds.x + bounds.width} 0) scale(-1 1)` : undefined}
                />
              </g>
              {plate.border.enabled && (
                <rect x={borderCenter} y={borderCenter}
                  width={plate.width - borderCenter * 2} height={plate.height - borderCenter * 2}
                  fill="none" stroke="#193d2b" strokeWidth={frame.width} pointerEvents="none" />
              )}
              {raster && inkColor && <PlateMask raster={raster} color={inkColor} plate={plate} />}
              <g className="center-guides" data-invert={plate.invert} aria-hidden="true">
                <path data-snapped={dragging && placement.y === 0} d={`M0 ${plate.height / 2}H${plate.width}`} vectorEffect="non-scaling-stroke" />
                <path data-snapped={dragging && placement.x === 0} d={`M${plate.width / 2} 0V${plate.height}`} vectorEffect="non-scaling-stroke" />
              </g>
              <rect
                className="artwork-hit"
                {...bounds}
                tabIndex={0}
                role="group"
                aria-label="Artwork position. Use arrow keys to nudge."
                vectorEffect="non-scaling-stroke"
                onKeyDown={nudge}
                onPointerDown={start}
                onPointerMove={move}
                onLostPointerCapture={() => { drag.current = null; setDragging(false) }}
              />
            </g>}
          </svg>
          {!artwork && <button className="layout-empty" onClick={chooseFile}><FileUp size={21} /> Open SVG</button>}
          <div className="layout-dimension"><span>{label}</span></div>
        </div>
      </div>
      <span className="stage-hint"><Move size={14} /> Drag artwork to position</span>
    </div>
  )
}
