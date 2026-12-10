/** @file Checks plate assignments, per-ink borders, editable labels and project round trips. */
import {expect,test} from 'bun:test'
import {activeInks,combineInks,initialSeparations,passLabel,validSeparations} from '../settings'
import {defaultPlate,defaultPlacement,defaultBackLabel} from '@/document/plate'
import {parseProject,serializeProject} from '@/document/project'
test('keeps four distinct squares inks, independent frame settings and persistent press order',()=>{
  const colors=['#ffffff','#b21f33','#13443e','#441319','#62111c']
  const s=initialSeparations(colors,colors[0])
  expect(activeInks(s)).toHaveLength(4)
  const ink=s.inks[2]
  ink.name='Teal'
  ink.border.enabled=true
  ink.border.inset=8
  expect(s.inks[1].border.enabled).toBe(false)
  s.assignments[colors[3]]=colors[1]
  s.traps.push({from:colors[1],into:ink.id,mm:0.2})
  expect(activeInks(s)).toHaveLength(3)
  expect(passLabel('squares · 2026-12-09',ink,2,3)).toBe('squares · 2/3 · Teal · 2026-12-09')
  expect(passLabel('',ink,2,3)).toBe('')
  ink.label='Special edition'
  expect(passLabel('squares',ink,2,3)).toBe('Special edition')
  const p={artwork:{name:'squares.svg',source:'<svg/>'},plate:defaultPlate,placement:defaultPlacement,label:defaultBackLabel,unit:'in' as const,spots:s,spotMode:true}
  expect(parseProject(serializeProject(p))).toEqual(p)
})
test('rejects damaged ink settings and invalid trap destinations',()=>{
  const s=initialSeparations(['#111111'],'')
  expect(validSeparations(null)).toBe(false)
  expect(validSeparations({})).toBe(false)
  expect(validSeparations({...s,inks:[{}]})).toBe(false)
  expect(validSeparations({...s,traps:[{from:'#111111',into:'missing',mm:1}]})).toBe(false)
})

test('combines all paints in a pass while preserving the destination and original snapshot', () => {
  const colors = ['#111111', '#222222', '#333333', '#ffffff']
  const original = initialSeparations(colors, '#ffffff')
  original.inks[0].label = 'Edition 1\nBlue'
  const pair = combineInks(original, colors[1], colors[2])
  const result = combineInks(pair, colors[0], colors[1])
  expect(activeInks(result)).toEqual([original.inks[0]])
  expect(Object.values(result.assignments)).toEqual([colors[0], colors[0], colors[0], ''])
  expect(activeInks(original)).toHaveLength(3)
  expect(validSeparations(result)).toBe(true)
})
