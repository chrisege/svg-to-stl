/** @file Provides file inputs and explicit actions for artwork, editable projects, and STL export. */
import { useRef, type ChangeEvent } from 'react'
import { Download, FileUp, FolderOpen, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ProjectActionsProps {
  exportTitle?: string
  artworkInput: React.RefObject<HTMLInputElement | null>
  openArtwork: (file: File) => void
  openProject: (file: File) => void
  saveProject: () => void
  exportPlate: () => void
  canSave: boolean
  canExport: boolean
}

function takeFile(event: ChangeEvent<HTMLInputElement>, open: (file: File) => void) {
  const file = event.currentTarget.files?.[0]
  event.currentTarget.value = ''
  if (file) open(file)
}

export default function ProjectActions({ artworkInput, openArtwork, openProject, saveProject, exportPlate, canSave, canExport, exportTitle = "Export STL" }: ProjectActionsProps) {
  const projectInput = useRef<HTMLInputElement>(null)

  return (
    <div className="header-actions">
      <input hidden ref={artworkInput} type="file" accept=".svg,image/svg+xml" onChange={event => takeFile(event, openArtwork)} />
      <input hidden ref={projectInput} type="file" accept=".relief.json,.json,application/json" onChange={event => takeFile(event, openProject)} />
      <Button variant="outline" size="sm" aria-label="Open SVG" title="Open SVG" onClick={() => artworkInput.current?.click()}>
        <FileUp /><span>Open SVG</span>
      </Button>
      <Button variant="outline" size="sm" aria-label="Open project" title="Open project" onClick={() => projectInput.current?.click()}>
        <FolderOpen /><span>Open project</span>
      </Button>
      <Button variant="outline" size="sm" aria-label="Save project" title="Save project" disabled={!canSave} onClick={saveProject}>
        <Save /><span>Save project</span>
      </Button>
      <Button size="sm" aria-label={exportTitle} title={exportTitle} disabled={!canExport} onClick={exportPlate}>
        <Download /><span>{exportTitle}</span>
      </Button>
    </div>
  )
}
