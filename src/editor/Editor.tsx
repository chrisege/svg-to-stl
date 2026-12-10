/** @file Composes the editor workspace, file actions, and right-hand plate inspector. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, Layers3, ScanLine } from 'lucide-react'
import PlateLayout from '@/canvas/PlateLayout'
import PlatePreview from '@/canvas/PlatePreview'
import { loadArtwork, loadSample, type Artwork } from '@/document/artwork'
import { labelForArtwork } from '@/document/back-label'
import { parseProject, serializeProject } from '@/document/project'
import { defaultBackLabel, defaultPlacement, defaultPlate, fitArtwork } from '@/document/plate'
import { displayLength, type Unit } from '@/document/units'
import { downloadFile } from './downloadFile'
import { downloadStl } from './downloadStl'
import PlateInspector from './PlateInspector'
import ProjectActions from './ProjectActions'
import { usePlateMesh } from './usePlateMesh'
import { inspectPaints } from '@/separations/paints'
import { activeInks, initialSeparations, passLabel, type Separations } from '@/separations/settings'
import { useSpotPlates } from '@/separations/useSpotPlates'
import PrintProof from '@/separations/PrintProof'
import SpotControls from '@/separations/SpotControls'
import { encodeStl } from '@/geometry/stl'
import { useEditHistory } from './useEditHistory'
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
  const [loading, setLoading] = useState<'SVG' | 'project' | null>(null)
  const [projectName, setProjectName] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const importSequence = useRef(0)
  const livePlate = useRef(plate)
  livePlate.current = plate
  const [spots,setSpots] = useState<Separations|null>(null)
  const [spotMode,setSpotMode] = useState(false)
  const [spotIssue,setSpotIssue] = useState('')
  const [selection,select] = useState('')
  const [preview,setPreview] = useState('Print proof')
  const history = useEditHistory(artwork, { plate, placement, label, spots, spotMode, unit }, state => {
    setPlate(state.plate)
    setPlacement(state.placement)
    setLabel(state.label)
    setSpots(state.spots)
    setSpotMode(state.spotMode)
    setUnit(state.unit)
  })
  const separated = spotMode && spots !== null
  const single = usePlateMesh(separated ? null : artwork, plate, placement, label)
  const result = useSpotPlates(artwork,plate,placement,label,separated ? spots : null)
  const inks = spots ? activeInks(spots) : []
  const ink = inks.find(i=>i.id===selection) ?? inks[0]
  const allPlates = useMemo(() => {
    if (preview !== 'All plates' || !spots || !result?.batch) return undefined
    const { meshes } = result.batch
    return activeInks(spots).flatMap(pass => {
      const mesh = meshes.get(pass.id)
      return mesh ? [{mesh, color: pass.color}] : []
    })
  }, [preview, spots, result])
  const selectedMesh = ink && result?.batch?.meshes.get(ink.id)
  const mesh = separated ? selectedMesh : single.mesh
  const currentMesh = separated ? selectedMesh : single.currentMesh
  const pending = separated ? !result : single.pending
  const error = separated ? result?.error : single.error

  function detect(art: Artwork, auto: boolean) {
    try {
      const {colors,background}=inspectPaints(art.source)
      const settings=initialSeparations(colors,background)
      setSpots(settings)
      setSpotMode(auto && activeInks(settings).length>1)
      setSpotIssue('')
    } catch(e) {
      setSpots(null)
      setSpotMode(false)
      setSpotIssue(e instanceof Error?e.message:String(e))
    }
    select('')
    setPreview('Print proof')
  }

  async function exportPlates() {
    if (!artwork || !result?.batch) return
    try {
      const {zipSync}=await import('three/addons/libs/fflate.module.js')
      const files: Record<string,Uint8Array>={}
      for(const [index,pass] of inks.entries()) {
        const name=(pass.name || pass.id).replace(/[^a-z0-9_-]+/gi,'-')
        files[`${String(index+1).padStart(2,'0')}-${name}.stl`]=new Uint8Array(encodeStl(result.batch.meshes.get(pass.id)!))
      }
      const zip=new Uint8Array(zipSync(files,{level:0}))
      downloadFile(new Blob([zip],{type:'application/zip'}),artwork.name.replace(/\.svg$/i,'')+'-plates.zip')
    } catch(e) { setFileError(e instanceof Error?e.message:'Could not export plates.') }
  }

  useEffect(() => {
    const id = ++importSequence.current
    loadSample().then(sample => {
      if (id === importSequence.current) {
        detect(sample,true)
        setPlacement(fitArtwork(livePlate.current, sample.aspect, true))
        setArtwork(sample)
        setLabel(labelForArtwork(sample.name))
      } else {
        URL.revokeObjectURL(sample.url)
      }
    }).catch(() => {})
    return () => { importSequence.current++ }
  }, [])

  useEffect(() => {
    if (artwork) return () => URL.revokeObjectURL(artwork.url)
  }, [artwork])

  useEffect(() => {
    try { localStorage.setItem('relief-studio:unit', unit) } catch { /* Storage is optional. */ }
  }, [unit])

  async function openFile(file: File, kind: 'SVG' | 'project') {
    const id = ++importSequence.current
    setLoading(kind)
    setFileError('')
    try {
      const source = await file.text()
      const project = kind === 'project' ? parseProject(source) : null
      const next = await loadArtwork(project?.artwork.source ?? source, project?.artwork.name ?? file.name)
      if (id !== importSequence.current) {
        URL.revokeObjectURL(next.url)
        return
      }
      detect(next,!project)
      setArtwork(next)
      if (project) {
        if (project.spots) { setSpots(project.spots); setSpotMode(project.spotMode !== false) }
        setPlate(project.plate)
        setPlacement(project.placement)
        setLabel(project.label)
        setUnit(project.unit)
        setProjectName(file.name.replace(/(?:\.relief)?\.json$/i, ''))
      } else {
        setPlacement(previous => fitArtwork(livePlate.current, next.aspect, previous.mirror))
        setLabel(labelForArtwork(next.name))
        setProjectName('')
      }
    } catch (error) {
      if (id === importSequence.current) setFileError(error instanceof Error ? error.message : `The ${kind} could not be opened.`)
    } finally {
      if (id === importSequence.current) setLoading(null)
    }
  }

  function saveProject() {
    if (!artwork) return
    const { name, source } = artwork
    const filename = (projectName || name.replace(/\.svg$/i, '') || 'plate') + '.relief.json'
    const contents = serializeProject({ artwork: { name, source }, plate, placement, label, unit, ...(spots ? {spots,spotMode} : {}) })
    downloadFile(new Blob([contents], { type: 'application/json' }), filename)
  }

  const moveArtwork = useCallback((x: number, y: number) => {
    const round = (value: number) => Math.max(-750, Math.min(750, Math.round(value * 1000) / 1000))
    setPlacement(previous => ({ ...previous, x: round(x), y: round(y) }))
  }, [])

  let status = 'Open an SVG to get started'
  if (loading) status = `Opening ${loading}…`
  else if (pending) status = 'Updating plate…'
  else if (currentMesh) {
    status = currentMesh.hasRelief || plate.relief === 0 ? 'Ready for export' : 'No raised artwork on the plate'
    if (label.text.trim() && !currentMesh.hasLabel) status = 'Back label is too fine to render'
  }
  if (separated && inks.length===0) status = 'Assign a source color to an ink to create a plate'
  if (error || fileError) status = fileError || error || ''

  return (
    <div className="studio" onPointerDownCapture={history.boundary} onFocusCapture={history.boundary} onBlurCapture={history.boundary}>
      <header className="app-header">
        <div className="brand"><span className="brand-mark"><Layers3 size={17} /></span>Relief Studio</div>
        <div className="app-context"><span className="title-divider" />SVG to STL</div>
        <ProjectActions history={history} artworkInput={input} openArtwork={file => openFile(file, 'SVG')}
          openProject={file => openFile(file, 'project')} saveProject={saveProject}
          canSave={!!artwork && !loading} canExport={!!artwork && !!currentMesh && !loading}
          exportTitle={separated ? 'Export plates (.zip)' : 'Export STL'}
          exportPlate={() => { if (separated) { void exportPlates(); return } if (artwork && currentMesh) downloadStl(currentMesh, artwork.name) }} />
      </header>
      <main className="editor">
        <section className="workspace" aria-label="Plate workspace">
          <div className="view-grid">
            <section className="view-pane" aria-labelledby="layout-heading">
              <header className="view-header"><ScanLine size={16} /><h2 id="layout-heading">2D layout</h2><span>Top view</span></header>
              <PlateLayout raster={ink && result?.batch?.masks.get(ink.id)} inkColor={ink?.color} spot={separated} artwork={artwork} plate={separated && ink ? {...plate,border:ink.border} : plate} placement={placement} unit={unit} moveArtwork={moveArtwork}
                importArtwork={file => openFile(file, 'SVG')} chooseFile={() => input.current?.click()} />
            </section>
            <section className="view-pane" aria-labelledby="preview-heading">
              <header className="view-header"><Box size={16} /><h2 id="preview-heading">Preview</h2>{separated ? <select className="proof-toggle" aria-label="Preview mode" value={preview} onChange={event => setPreview(event.target.value)}>
                <option>Print proof</option><option>3D plate</option><option>All plates</option>
              </select> : <span>Actual depth</span>}</header>
              {separated && preview === 'Print proof' ? <PrintProof settings={spots} selected={ink?.id ?? ''} masks={result?.batch?.masks} plate={plate}/> : <PlatePreview plates={separated ? allPlates : undefined} mesh={mesh ?? null} pending={pending} />}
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
        <PlateInspector artwork={artwork} inkName={separated && ink ? ink.name : undefined} plate={separated && ink ? {...plate,border:ink.border} : plate} placement={placement}
          label={separated && ink ? {...label,text:passLabel(label.text,ink,inks.indexOf(ink)+1,inks.length)} : label} unit={unit} setUnit={setUnit}
          setPlate={patch => {
            if (separated && ink && patch.border) {
              const border=patch.border
              setSpots({...spots,inks:spots.inks.map(i=>i===ink?{...i,border}:i)})
            } else setPlate(current => ({ ...current, ...patch }))
          }}
          setPlacement={patch => setPlacement(current => ({ ...current, ...patch }))}
          setLabel={patch => {
            if (separated && ink && patch.text!==undefined) setSpots({...spots,inks:spots.inks.map(i=>i===ink?{...i,label:patch.text}:i)})
            else setLabel(current => ({ ...current, ...patch }))
          }}
          fit={() => { if (artwork) setPlacement(fitArtwork(plate, artwork.aspect, placement.mirror)) }}
        >
          <div className="spot-mode"><label><input type="checkbox" disabled={!spots} checked={separated} onChange={e=>setSpotMode(e.target.checked)}/> Spot separations</label>
            {spotIssue && <p>{spotIssue}</p>}
          </div>
          {separated && <SpotControls s={spots} change={setSpots} selected={ink?.id ?? ''} select={select} unit={unit}/>}
        </PlateInspector>
      </main>
    </div>
  )
}
