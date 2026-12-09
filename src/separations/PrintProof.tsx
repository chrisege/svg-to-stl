/** @file Composites physical ink masks in impression order and reverses the plate face onto paper. */
import { useEffect,useRef,useState } from 'react'
import type { ArtworkRaster } from '@/geometry/raster'
import type { Plate } from '@/document/plate'
import { activeInks,type Separations } from './settings'

export default function PrintProof({settings,masks,selected,plate}:{settings:Separations;masks?:Map<string,ArtworkRaster>;selected:string;plate:Plate}) {
  const ref=useRef<HTMLCanvasElement>(null)
  const [hidden,setHidden]=useState<string[]>([])
  const [solo,setSolo]=useState(false)
  const [shift,setShift]=useState(0)
  useEffect(()=>{
    const canvas=ref.current
    if(!canvas) return
    const ctx=canvas.getContext('2d')!
    canvas.width=600
    canvas.height=Math.max(1,Math.min(1200,Math.round(600*plate.height/plate.width)))
    ctx.fillStyle=settings.paper
    ctx.fillRect(0,0,canvas.width,canvas.height)
    if(!masks) return
    for(const ink of activeInks(settings)) {
      if((solo && ink.id!==selected) || hidden.includes(ink.id)) continue
      const r=masks.get(ink.id)
      if(!r) continue
      const layer=document.createElement('canvas')
      layer.width=r.width; layer.height=r.height
      const c=layer.getContext('2d')!
      const img=c.createImageData(r.width,r.height)
      const rgb=parseInt(ink.color.slice(1),16)
      for(let p=0;p<img.data.length;p+=4) {
        img.data[p]=rgb>>16; img.data[p+1]=(rgb>>8)&255; img.data[p+2]=rgb&255
        img.data[p+3]=plate.relief>0 && r.rgba[p]<128 ? 255 : 0
      }
      c.putImageData(img,0,0)
      ctx.save()
      ctx.translate(canvas.width+(ink.id===selected?shift*canvas.width/plate.width:0),0)
      ctx.scale(-1,1)
      ctx.globalAlpha=ink.opacity
      ctx.drawImage(layer,1,1,r.width-2,r.height-2,0,0,canvas.width,canvas.height)
      ctx.restore()
    }
  },[settings,masks,selected,plate,hidden,solo,shift])
  return <div className="proof-stage">
    <canvas ref={ref} aria-label="Composite print proof" style={{aspectRatio:plate.width/plate.height}}/>
    <div className="proof-options">
      {activeInks(settings).map(i=><label key={i.id}><input type="checkbox" checked={!hidden.includes(i.id)} onChange={()=>setHidden(hidden.includes(i.id)?hidden.filter(id=>id!==i.id):[...hidden,i.id])}/> {i.name}</label>)}
      <label><input type="checkbox" checked={solo} onChange={e=>setSolo(e.target.checked)}/> Solo selected ink</label>
      <label>Registration test (X, mm) <input type="number" step=".1" value={shift} onChange={e=>setShift(Number(e.target.value))}/></label>
    </div>
  </div>
}
