/** @file Loads SVG files as browser images so the page never runs imported markup. */
import sample from './sample.svg?raw'

export interface Artwork {
  name: string
  source: string
  url: string
  aspect: number
  image: HTMLImageElement
}

/** Decodes self-contained SVG artwork, giving viewBox-only exports an explicit intrinsic size. */
export async function loadArtwork(source: string, name: string): Promise<Artwork> {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const root = doc.documentElement
  if (doc.querySelector('parsererror') || root.localName !== 'svg') {
    throw new Error('Choose a valid SVG file.')
  }
  if (!root.namespaceURI) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  const viewBox = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number)
  if (viewBox?.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0) {
    const absolute = (attribute: string) => /^(?:\d*\.)?\d+(?:[eE][+-]?\d+)?(?:px|in|cm|mm|pt|pc)?$/.test(root.getAttribute(attribute)?.trim() ?? '')
    if (!absolute('width') || !absolute('height')) {
      const scale = 1000 / Math.max(viewBox[2], viewBox[3])
      root.setAttribute('width', String(viewBox[2] * scale))
      root.setAttribute('height', String(viewBox[3] * scale))
    }
  }

  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }))
  const image = new Image()
  image.src = url
  try {
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight) throw new Error()
    const aspect = image.naturalWidth / image.naturalHeight
    if (aspect < 0.002 || aspect > 500) throw new Error()
    return { name, source, url, image, aspect }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('This SVG could not be rendered. Check its dimensions and try again.')
  }
}

export function loadSample() {
  return loadArtwork(sample, 'Botanical sample.svg')
}
