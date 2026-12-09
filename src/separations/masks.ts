/** @file Produces registered physical masks, including neighboring-ink traps and common registration crosses. */
import { loadArtwork, type Artwork } from '@/document/artwork'
import { borderDimensions, type Plate, type Placement } from '@/document/plate'
import { rasterizeArtwork, type ArtworkRaster } from '@/geometry/raster'
import { activeInks, type Separations } from './settings'
import { maskSvg } from './paints'

/** Two-pass chamfer distance in millimeters; spread is restricted to the receiving ink. */
export function spreadInto(from: ArtworkRaster, into: ArtworkRaster, output: ArtworkRaster, plate: Plate, mm: number) {
  const { width:w,height:h } = from
  const dx = plate.width/(w-2), dy = plate.height/(h-2), diag = Math.hypot(dx,dy)
  const d = new Float32Array(w*h)
  for(let i=0;i<d.length;i++) d[i]=from.rgba[i*4]<128 ? 0 : Infinity
  for(const step of [1,-1]) {
    for(let y=step===1?0:h-1;y>=0 && y<h;y+=step) {
      for(let x=step===1?0:w-1;x>=0 && x<w;x+=step) {
        const i=y*w+x, prev=y-step
        if(x-step>=0 && x-step<w) d[i]=Math.min(d[i],d[i-step]+dx)
        if(prev>=0 && prev<h) {
          d[i]=Math.min(d[i],d[prev*w+x]+dy)
          if(x>0) d[i]=Math.min(d[i],d[prev*w+x-1]+diag)
          if(x+1<w) d[i]=Math.min(d[i],d[prev*w+x+1]+diag)
        }
      }
    }
  }
  for(let i=0;i<d.length;i++) if(d[i]<=mm && into.rgba[4*i]<128) output.rgba.fill(0,4*i,4*i+3)
}
export async function makeMasks(art: Artwork,plate: Plate,placement: Placement,s: Separations,signal: AbortSignal) {
  const originals = new Map<string,ArtworkRaster>()
  for(const ink of activeInks(s)) {
    signal.throwIfAborted()
    const mask = await loadArtwork(maskSvg(art.source,s,ink.id),art.name)
    try { originals.set(ink.id,rasterizeArtwork(mask,plate,placement)) }
    finally { URL.revokeObjectURL(mask.url) }
  }
  const result = new Map<string,ArtworkRaster>()
  for(const [id,r] of originals) {
    const out = {...r,rgba:r.rgba.slice()}
    for(const trap of s.traps) {
      const target = originals.get(trap.into)
      if(trap.from===id && target && trap.mm>0) spreadInto(r,target,out,plate,trap.mm)
    }
    const border = s.inks.find(ink => ink.id === id)!.border
    const frame = borderDimensions({...plate,border})
    for(let y=0;y<r.height;y++) for(let x=0;x<r.width;x++) {
      const px=(x-.5)*plate.width/(r.width-2), py=(y-.5)*plate.height/(r.height-2)
      const edge=Math.min(px,py,plate.width-px,plate.height-py)
      const markX=Math.abs(Math.min(px,plate.width-px)-3), markY=Math.abs(Math.min(py,plate.height-py)-3)
      const cross=s.marks && Math.min(markX,markY)<0.3 && Math.max(markX,markY)<1.5
      if(cross || (border.enabled && edge>=frame.inset && edge<frame.inset+frame.width)) {
        const offset=4*(y*r.width+x)
        out.rgba.fill(0,offset,offset+3)
      }
    }
    result.set(id,out)
  }
  return result
}
