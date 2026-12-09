/** @file Composes the editor workspace, file actions, and right-hand plate inspector. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Box, Download, FileUp, Layers3, ScanLine } from 'lucide-react'
import PlateLayout from '@/canvas/PlateLayout'
import PlatePreview from '@/canvas/PlatePreview'
import { Button } from '@/components/ui/button'
import { loadArtwork, loadSample, type Artwork } from '@/document/artwork'
import { defaultBackLabel, defaultPlacement, defaultPlate, fitArtwork } from '@/document/plate'
import { displayLength, type Unit } from '@/document/units'
import { downloadStl } from '@/geometry/stl'
import PlateInspector from './PlateInspector'
import { usePlateMesh } from './usePlateMesh'
import githubMark from './github-mark.svg'

function initialUnit(): Unit {
  try {
    const value = localStorage.getItem('relief-studio:unit')
    if (value === 'in' || value === 'mm' || value === 'cm') return value
  } catch {
    // The editor can run with browser storage disabled.
  }
  return 'in'
}

export default function Editor() {
  const [artwork, setArtwork] = useState<Artwork | null>(null)
  const [plate, setPlate] = useState(defaultPlate)
  const [placement, setPlacement] = useState(defaultPlacement)
  const [label, setLabel] = useState(defaultBackLabel)
  const [unit, setUnit] = useState(initialUnit)
  const [fileError, setFileError] = useState('')
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const importSequence = useRef(0)
  const livePlate = useRef(plate)
  livePlate.current = plate
  const { mesh, currentMesh, error, pending } = usePlateMesh(artwork, plate, placement, label)

  useEffect(() => {
    const id = ++importSequence.current
    loadSample().then(sample => {
      if (id === importSequence.current) setArtwork(sample)
      else URL.revokeObjectURL(sample.url)
    }).catch(() => {})
    return () => { importSequence.current++ }
  }, [])

  useEffect(() => {
    if (artwork) return () => URL.revokeObjectURL(artwork.url)
  }, [artwork])

  useEffect(() => {
    try { localStorage.setItem('relief-studio:unit', unit) } catch { /* Storage is optional. */ }
  }, [unit])

  async function importFile(file: File) {
    const id = ++importSequence.current
    setLoading(true)
    setFileError('')
    try {
      const next = await loadArtwork(await file.text(), file.name)
      if (id !== importSequence.current) {
        URL.revokeObjectURL(next.url)
        return
      }
      setArtwork(next)
      setPlacement(previous => fitArtwork(livePlate.current, next.aspect, previous.mirror))
    } catch (error) {
      if (id === importSequence.current) setFileError(error instanceof Error ? error.message : 'The SVG could not be opened.')
    } finally {
      if (id === importSequence.current) setLoading(false)
    }
  }

  const moveArtwork = useCallback((x: number, y: number) => {
    const round = (value: number) => Math.max(-750, Math.min(750, Math.round(value * 1000) / 1000))
    setPlacement(previous => ({ ...previous, x: round(x), y: round(y) }))
  }, [])

  let status = 'Open an SVG to get started'
  if (loading) status = 'Opening SVG…'
  else if (pending) status = 'Updating plate…'
  else if (currentMesh) {
    status = currentMesh.hasRelief || plate.relief === 0 ? 'Ready for export' : 'No raised artwork on the plate'
    if (label.text.trim() && !currentMesh.hasLabel) status = 'Back label is too fine to render'
  }
  if (error || fileError) status = fileError || error

  return (
    <div className="studio">
      <header className="app-header">
        <div className="brand"><span className="brand-mark"><Layers3 size={17} /></span>Relief Studio</div>
        <div className="app-context"><span className="title-divider" />SVG to STL</div>
        <div className="header-actions">
          <input hidden ref={input} type="file" accept=".svg,image/svg+xml" onChange={event => {
            const file = event.currentTarget.files?.[0]
            if (file) void importFile(file)
            event.currentTarget.value = ''
          }} />
          <Button variant="outline" size="sm" onClick={() => input.current?.click()}><FileUp /><span>Open SVG</span></Button>
          <Button size="sm" disabled={!artwork || !currentMesh || loading} onClick={() => {
            if (artwork && currentMesh) downloadStl(currentMesh, artwork.name)
          }}><Download /><span>Export STL</span></Button>
        </div>
      </header>
      <main className="editor">
        <section className="workspace" aria-label="Plate workspace">
          <div className="view-grid">
            <section className="view-pane" aria-labelledby="layout-heading">
              <header className="view-header"><ScanLine size={16} /><h2 id="layout-heading">2D layout</h2><span>Top view</span></header>
              <PlateLayout artwork={artwork} plate={plate} placement={placement} unit={unit} moveArtwork={moveArtwork}
                importArtwork={importFile} chooseFile={() => input.current?.click()} />
            </section>
            <section className="view-pane" aria-labelledby="preview-heading">
              <header className="view-header"><Box size={16} /><h2 id="preview-heading">3D preview</h2><span>Actual depth</span></header>
              <PlatePreview mesh={mesh ?? null} pending={pending} />
            </section>
          </div>
          <footer className="workspace-footer">
            <div className="workspace-credit">
              <span>© 2026 Chris Ege</span>
              <a href="https://github.com/chrisege/svg-to-stl" target="_blank" rel="noreferrer"
                aria-label="Relief Studio on GitHub (opens in a new tab)" title="View repository on GitHub">
                <img src={githubMark} width={16} height={16} alt="" />
              </a>
            </div>
            <span className="workspace-status" data-error={!!(error || fileError)} role="status"><i />{status}</span>
            <span className="workspace-measure">{displayLength(plate.width, unit)} × {displayLength(plate.height, unit)} {unit} plate</span>
          </footer>
        </section>
        <PlateInspector artwork={artwork} plate={plate} placement={placement} label={label} unit={unit} setUnit={setUnit}
          setPlate={patch => setPlate(current => ({ ...current, ...patch }))}
          setPlacement={patch => setPlacement(current => ({ ...current, ...patch }))}
          setLabel={patch => setLabel(current => ({ ...current, ...patch }))}
          fit={() => { if (artwork) setPlacement(fitArtwork(plate, artwork.aspect, placement.mirror)) }}
        />
      </main>
    </div>
  )
}
