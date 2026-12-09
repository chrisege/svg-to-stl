/** @file Builds each spot plate from the same final mask used by the composite proof. */
import { useEffect, useState } from 'react'
import type { Artwork } from '@/document/artwork'
import type { BackLabel, Placement, Plate } from '@/document/plate'
import { rasterizeLabel, type ArtworkRaster } from '@/geometry/raster'
import type { MeshResponse } from '@/geometry/mesh.worker'
import type { PlateMesh } from '@/geometry/plate-mesh'
import { makeMasks } from './masks'
import { activeInks, passLabel, type Separations } from './settings'

interface Batch { masks: Map<string,ArtworkRaster>; meshes: Map<string,PlateMesh> }
export function useSpotPlates(art: Artwork|null,plate: Plate,placement: Placement,label: BackLabel,s: Separations|null) {
  const [result,setResult] = useState<{art: Artwork; plate: Plate; placement: Placement; label: BackLabel; s: Separations; batch?: Batch; error?: string}>()
  useEffect(()=>{
    if(!art || !s) return
    const controller = new AbortController()
    let worker: Worker | undefined
    const timer = window.setTimeout(async ()=>{
      try {
        const masks = await makeMasks(art,plate,placement,s,controller.signal)
        controller.signal.throwIfAborted()
        const inks=activeInks(s)
        const meshes=new Map<string,PlateMesh>()
        worker=new Worker(new URL('../geometry/mesh.worker.ts',import.meta.url),{type:'module'})
        for(const [index,ink] of inks.entries()) {
          const raster=masks.get(ink.id)!
          const text=passLabel(label.text,ink,index+1,inks.length)
          const back=text.trim() ? {label,raster:rasterizeLabel(plate,text,raster.width,raster.height)} : undefined
          const engine=worker
          const mesh=await new Promise<PlateMesh>((resolve,reject)=>{
            engine.onerror=()=>reject(Error('Could not build the spot plate.'))
            engine.onmessage=({data}:MessageEvent<MeshResponse>)=>'mesh' in data ? resolve(data.mesh) : reject(Error(data.error))
            engine.postMessage({id:index,plate:{...plate,border:{...plate.border,enabled:false}},raster,back})
          })
          controller.signal.throwIfAborted()
          meshes.set(ink.id,mesh)
        }
        setResult({art,plate,placement,label,s,batch:{masks,meshes}})
      } catch(e) {
        if(!controller.signal.aborted) setResult({art,plate,placement,label,s,error:e instanceof Error?e.message:String(e)})
      } finally { worker?.terminate() }
    },150)
    return ()=>{ clearTimeout(timer); controller.abort(); worker?.terminate() }
  },[art,plate,placement,label,s])
  return result && result.art===art && result.plate===plate && result.placement===placement && result.label===label && result.s===s ? result : undefined
}
