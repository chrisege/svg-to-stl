/** @file Resolves flat SVG paints through groups and motif references while preserving definitions used as masks. */
import type { Separations } from './settings'

function paint(el: Element, key: string) {
  return (el as SVGElement).style?.getPropertyValue(key) || el.getAttribute(key)
}
function color(value: string, ctx: CanvasRenderingContext2D) {
  if (value === 'none' || value === 'transparent') return ''
  if (!CSS.supports('color', value) || /currentColor|var\(|inherit/i.test(value)) throw Error('Spot separation requires explicit, solid SVG colors.')
  ctx.fillStyle = value
  if (!/^#[\da-f]{6}$/i.test(ctx.fillStyle)) throw Error('Convert transparent or wide-gamut colors to solid sRGB inks first.')
  return ctx.fillStyle.toLowerCase()
}
const shapes = new Set(['path','polygon','polyline','circle','ellipse','rect','line','text','tspan'])
export function inspectPaints(source: string) {
  const doc = new DOMParser().parseFromString(source,'image/svg+xml')
  if (doc.querySelector('style,image,linearGradient,radialGradient,pattern,filter,foreignObject,symbol')) throw Error('Expand styles, gradients, symbols, filters and images into flat-color artwork before separating.')
  const ctx = document.createElement('canvas').getContext('2d')!
  const colors = new Set<string>()
  const root = doc.documentElement
  let background = ''
  function visit(el: Element, fill: string, stroke: string, refs: Set<Element>) {
    if (['defs','mask','clipPath','metadata','title','desc'].includes(el.localName) || paint(el,'display') === 'none') return
    if (['opacity','fill-opacity','stroke-opacity'].some(k => Number(paint(el,k) ?? 1) !== 1)) throw Error('Flatten translucent artwork before separating its inks.')
    fill = paint(el,'fill') ?? fill
    stroke = paint(el,'stroke') ?? stroke
    if (el.localName === 'use') {
      const href = el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink','href') || ''
      const ref = href.startsWith('#') && doc.getElementById(href.slice(1))
      if (!ref || refs.has(ref)) throw Error('Spot plates require resolvable local SVG references.')
      visit(ref,fill,stroke,new Set([...refs,ref]))
      return
    }
    if (shapes.has(el.localName)) {
      for (const v of [el.localName === 'line' ? 'none' : fill,stroke]) {
        const c = color(v,ctx)
        if (c) colors.add(c)
      }
      const vb = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number)
      if (el === root.firstElementChild && el.localName === 'rect' && vb &&
        Number(el.getAttribute('x')) === vb[0] && Number(el.getAttribute('y')) === vb[1] &&
        Number(el.getAttribute('width')) === vb[2] && Number(el.getAttribute('height')) === vb[3]) background = color(fill,ctx)
    }
    for (const child of el.children) visit(child,fill,stroke,refs)
  }
  visit(root,'black','none',new Set())
  return { colors: [...colors], background }
}
/** Other inks paint white knockout regions unless configured to overprint underlying artwork. */
export function maskSvg(source: string, settings: Separations, inkId: string) {
  const doc = new DOMParser().parseFromString(source,'image/svg+xml')
  const root = doc.documentElement
  const ctx = document.createElement('canvas').getContext('2d')!
  if (!paint(root,'fill')) root.setAttribute('fill','black')
  const over = new Set(settings.inks.filter(i => i.overprint).map(i => i.id))
  for (const el of [root,...root.querySelectorAll('*')]) {
    if (el.closest('mask,clipPath')) continue
    for (const key of ['fill','stroke']) {
      const value = paint(el,key)
      if (!value) continue
      const c = color(value,ctx)
      if (!c) continue
      const id = settings.assignments[c]
      const output = id === inkId ? '#000' : over.has(id) ? 'none' : '#fff'
      ;(el as SVGElement).style.setProperty(key,output)
    }
  }
  return new XMLSerializer().serializeToString(root)
}
