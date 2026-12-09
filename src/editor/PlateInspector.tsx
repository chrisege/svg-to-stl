/** @file Composes the extensible plate, front artwork, and back label inspector sections. */
import { ChevronDown, FlipHorizontal2, Image, Layers3, RectangleHorizontal, Move, ScanLine, Contrast, Type } from 'lucide-react'
import type { Artwork } from '@/document/artwork'
import { borderDimensions, labelDepth, type BackLabel, type Placement, type Plate } from '@/document/plate'
import { displayLength, type Unit } from '@/document/units'
import Panel from '@/components/Panel'
import LengthField from '@/components/LengthField'
import LengthSlider from '@/components/LengthSlider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

interface InspectorProps {
  children?: React.ReactNode
  inkName?: string
  artwork: Artwork | null
  plate: Plate
  placement: Placement
  label: BackLabel
  unit: Unit
  setUnit: (unit: Unit) => void
  setPlate: (patch: Partial<Plate>) => void
  setPlacement: (patch: Partial<Placement>) => void
  setLabel: (patch: Partial<BackLabel>) => void
  fit: () => void
}

export default function PlateInspector({
  artwork, plate, placement, label, unit, children, inkName, setUnit, setPlate, setPlacement, setLabel, fit,
}: InspectorProps) {
  const frame = borderDimensions(plate)
  const updateBorder = (patch: Partial<Plate['border']>) => setPlate({ border: { ...plate.border, ...patch } })
  const total = plate.base + plate.relief + (label.text.trim() && label.mode === 'raised' ? label.depth : 0)
  return (
    <aside className="inspector" aria-label="Plate settings">
      <div className="inspector-heading">
        <span className="inspector-heading-icon"><Layers3 size={17} /></span>
        <h1>Plate settings</h1>
        <label className="select-wrap" title="Units">
          <span className="sr-only">Units</span>
          <select value={unit} onChange={event => setUnit(event.target.value as Unit)}>
            <option value="in">Inches</option>
            <option value="mm">Millimeters</option>
            <option value="cm">Centimeters</option>
          </select>
          <ChevronDown size={13} />
        </label>
      </div>

      {children}
      <Panel title="Plate dimensions" icon={ScanLine}>
        <div className="field-pair">
          <LengthField label="Width" unit={unit} value={plate.width} min={5} onChange={width => setPlate({ width })} />
          <LengthField label="Height" unit={unit} value={plate.height} min={5} onChange={height => setPlate({ height })} />
        </div>
        <div className="field-pair">
          <LengthField label="Base depth" unit={unit} value={plate.base} min={0.25} max={75} onChange={base => setPlate({ base })} />
          <LengthField label="Relief depth" unit={unit} value={plate.relief} max={75} onChange={relief => setPlate({ relief })} />
        </div>
        <div className="mirror-row">
          <Contrast size={15} />
          <label htmlFor="invert-plate">Invert plate</label>
          <Switch id="invert-plate" checked={plate.invert} onCheckedChange={invert => setPlate({ invert })} />
        </div>
        <div className="total-depth"><span>Total depth</span><strong>{displayLength(total, unit)} {unit}</strong></div>
      </Panel>

      <Panel title="Front artwork" icon={Image}>
        {artwork && (
          <div className="source-file" title={artwork.name}>
            <Image size={15} />
            <span>{artwork.name}</span>
            {artwork.name === 'Botanical sample.svg' && <small>Sample</small>}
          </div>
        )}
        <fieldset className="placement-fields" disabled={!artwork}>
          <div className="width-row">
            <LengthField label="Artwork width" unit={unit} value={placement.width} min={0.001} max={500} onChange={width => setPlacement({ width })} />
            <Button variant="outline" size="sm" onClick={fit}><ScanLine /> Fit to plate</Button>
          </div>
          <div className="field-pair">
            <LengthField label="X offset" unit={unit} value={placement.x} min={-750} max={750} onChange={x => setPlacement({ x })} />
            <LengthField label="Y offset" unit={unit} value={placement.y} min={-750} max={750} onChange={y => setPlacement({ y })} />
          </div>
          <div className="mirror-row">
            <FlipHorizontal2 size={15} />
            <label htmlFor="mirror-artwork">Mirror for printing</label>
            <Switch id="mirror-artwork" checked={placement.mirror} onCheckedChange={mirror => setPlacement({ mirror })} />
          </div>
        </fieldset>
        <p className="section-note">{inkName ? "Placement applies to every printing pass." : plate.invert
          ? 'The plate face prints around the dark artwork.'
          : 'Dark areas print. White and transparent areas stay flat.'}</p>
      </Panel>

      <Panel title={inkName ? `Border · ${inkName}` : "Border"} icon={RectangleHorizontal}>
        <div className="mirror-row option-row">
          <label htmlFor="plate-border">Raised border</label>
          <Switch id="plate-border" checked={plate.border.enabled} onCheckedChange={enabled => updateBorder({ enabled })} />
        </div>
        {plate.border.enabled && <>
          <LengthSlider label="Border width" value={frame.width} min={0.25} max={frame.maxWidth}
            unit={unit} onChange={width => updateBorder({ width })} />
          <LengthSlider label="Border inset" value={frame.inset} min={0} max={frame.maxInset}
            unit={unit} onChange={inset => updateBorder({ inset })} />
        </>}
      </Panel>

      <Panel title={inkName ? `Back label · ${inkName}` : "Back label"} icon={Type}>
        <label className="text-field">
          <span>Label text</span>
          <Input value={label.text} maxLength={64} placeholder="Add text to the underside" onChange={event => setLabel({ text: event.target.value })} />
        </label>
        {label.text.trim() && <>
          <div className="field-pair">
            <label className="text-field">
              <span>Style</span>
              <span className="select-wrap select-field">
                <select value={label.mode} onChange={event => setLabel({ mode: event.target.value as BackLabel['mode'] })}>
                  <option value="recessed">Recessed</option>
                  <option value="raised">Raised</option>
                </select>
                <ChevronDown size={13} />
              </span>
            </label>
            <LengthField label="Label depth" unit={unit} value={labelDepth(label, plate)} min={0.05}
              max={label.mode === 'raised' ? 5 : Math.min(5, plate.base * 0.8)}
              onChange={depth => setLabel({ depth })} />
          </div>
          <p className="section-note">Orbit underneath the plate to inspect the label.</p>
        </>}
      </Panel>
      <div className="inspector-tip"><Move size={14} /> Offsets are measured from the center.</div>
    </aside>
  )
}
