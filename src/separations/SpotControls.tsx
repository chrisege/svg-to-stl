/** @file Maps SVG paints to physical inks and edits the selected printing pass. */
import { useState } from 'react'
import { Palette } from 'lucide-react'
import Panel from '@/components/Panel'
import LengthField from '@/components/LengthField'
import { activeInks,combineInks,type Ink,type Separations } from './settings'
import type { Unit } from '@/document/units'

interface Props { s:Separations; change:(s:Separations)=>void; selected:string; select:(id:string)=>void; unit:Unit }
export default function SpotControls({s,change,selected,select,unit}:Props) {
  const inks=activeInks(s), ink=inks.find(i=>i.id===selected)
  const [mergeId, setMergeId] = useState('')
  const others = inks.filter(item => item !== ink)
  const source = others.find(item => item.id === mergeId)
  function edit(patch:Partial<Ink>) { change({...s,inks:s.inks.map(i=>i===ink?{...i,...patch}:i)}) }
  function move(direction:number) {
    const list=[...s.inks], other=inks[inks.findIndex(i=>i===ink)+direction]
    if(!ink || !other) return
    const a=list.indexOf(ink), b=list.indexOf(other)
    ;[list[a],list[b]]=[list[b],list[a]]
    change({...s,inks:list})
  }
  return <Panel title="Spot separations" icon={Palette}>
    <div className="spot-controls">
      {Object.entries(s.assignments).map(([source,id])=><label key={source}><span><i style={{background:source}}/>{source}</span>
        <select aria-label={'Assign '+source} value={id} onChange={e=>change({...s,assignments:{...s.assignments,[source]:e.target.value}})}>
          <option value="">Paper</option>{s.inks.map(i=><option key={i.id} value={i.id}>{i.name || i.id}</option>)}
        </select></label>)}
      <label>Paper color<input type="color" value={s.paper} onChange={e=>change({...s,paper:e.target.value})}/></label>
      <label>Registration crosses<input type="checkbox" checked={s.marks} onChange={e=>change({...s,marks:e.target.checked})}/></label>
      {ink && <>
        <label>Printing pass<select value={ink.id} onChange={e=>select(e.target.value)}>{inks.map((i,n)=><option key={i.id} value={i.id}>{n+1}. {i.name}</option>)}</select></label>
        {others.length > 0 && <>
          <label>Combine with<select value={source?.id ?? ''} onChange={event => setMergeId(event.target.value)}>
            <option value="">Choose ink</option>
            {others.map(item => <option key={item.id} value={item.id}>{item.name || item.id}</option>)}
          </select></label>
          <div className="spot-order">
            <button disabled={!source} onClick={() => {
              if (!source) return
              change(combineInks(s, ink.id, source.id))
              setMergeId('')
            }}>Combine into {ink.name || ink.id}</button>
          </div>
        </>}
        <div className="spot-order"><button disabled={ink===inks[0]} onClick={()=>move(-1)}>Print earlier</button><button disabled={ink===inks.at(-1)} onClick={()=>move(1)}>Print later</button></div>
        <label>Ink name<input maxLength={32} value={ink.name} onChange={e=>edit({name:e.target.value})}/></label>
        <label>Ink color<input type="color" value={ink.color} onChange={e=>edit({color:e.target.value})}/></label>
        <label>Proof opacity<input type="range" min="0" max="1" step=".01" value={ink.opacity} onChange={e=>edit({opacity:+e.target.value})}/></label>
        <label>Overlap<select value={ink.overprint?'overprint':'knockout'} onChange={e=>edit({overprint:e.target.value==='overprint'})}><option value="knockout">Knockout</option><option value="overprint">Overprint underlying ink</option></select></label>
        {inks.filter(i=>i!==ink).map(other=><LengthField key={other.id} label={'Spread into '+other.name} unit={unit} min={0} max={3}
          value={s.traps.find(t=>t.from===ink.id && t.into===other.id)?.mm || 0} onChange={mm=>{
            const traps=s.traps.filter(t=>t.from!==ink.id || t.into!==other.id)
            if(mm>0) traps.push({from:ink.id,into:other.id,mm})
            change({...s,traps})
          }}/>)}
      </>}
    </div>
  </Panel>
}
