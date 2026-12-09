/** @file Checks the fit and topology of relief plates and the exported binary STL. */
import { beforeAll, expect, test } from 'bun:test'
import Module, { type ManifoldToplevel } from 'manifold-3d'
import { defaultPlate, type BackLabel } from '@/document/plate'
import { displayLength, toMillimeters } from '@/document/units'
import { buildPlateMesh, type PlateMesh } from '../plate-mesh'
import { encodeStl } from '../stl'

let api: ManifoldToplevel

beforeAll(async () => {
  api = await Module()
  api.setup()
})

/** Produces a grayscale mask with the same one-pixel border as the browser sampler. */
function raster(isInk: (x: number, y: number) => boolean) {
  const width = 82
  const height = 82
  const rgba = new Uint8ClampedArray(width * height * 4).fill(255)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isInk(x, y)) rgba.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3)
    }
  }
  return { width, height, rgba }
}

function coordinates(mesh: PlateMesh, axis: number) {
  return [...mesh.vertices].filter((_, index) => index % 3 === axis)
}

/** Each triangle edge must be used once in both directions. */
function expectClosedMesh(mesh: PlateMesh) {
  const edges = new Map<string, number>()
  const ids = mesh.triangles
  for (let face = 0; face < ids.length; face += 3) {
    for (let edge = 0; edge < 3; edge++) {
      const a = ids[face + edge]
      const b = ids[face + ((edge + 1) % 3)]
      const key = `${a}:${b}`
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
  }
  for (const [edge, count] of edges) {
    expect(count).toBe(1)
    expect(edges.get(edge.split(':').reverse().join(':'))).toBe(1)
  }
}

test('inches and centimeters are just display units for millimeter geometry', () => {
  expect(displayLength(defaultPlate.width, 'in')).toBe('4')
  expect(displayLength(defaultPlate.width, 'mm')).toBe('101.6')
  expect(displayLength(defaultPlate.width, 'cm')).toBe('10.16')
  expect(toMillimeters(5.5, 'in')).toBeCloseTo(defaultPlate.height)
})

test('clipped relief with a hole joins a single closed base at the requested dimensions', () => {
  const front = raster((x, y) => x < 65 && y > 10 && y < 70 && !(x > 20 && x < 40 && y > 30 && y < 50))
  const mesh = buildPlateMesh(api, defaultPlate, front)
  expect(mesh.hasRelief).toBe(true)
  expectClosedMesh(mesh)
  expect(Math.min(...coordinates(mesh, 0))).toBe(0)
  expect(Math.min(...coordinates(mesh, 1))).toBe(0)
  expect(Math.min(...coordinates(mesh, 2))).toBe(0)
  expect(Math.max(...coordinates(mesh, 0))).toBeCloseTo(101.6, 4)
  expect(Math.max(...coordinates(mesh, 1))).toBeCloseTo(139.7, 4)
  expect(Math.max(...coordinates(mesh, 2))).toBeCloseTo(4.445, 4)
  const stl = new DataView(encodeStl(mesh))
  expect(stl.getUint32(80, true)).toBe(mesh.triangles.length / 3)
  expect(stl.byteLength).toBe(84 + stl.getUint32(80, true) * 50)
})

test.each(['recessed', 'raised'] as const)('builds watertight %s lettering on the underside', mode => {
  const label: BackLabel = { mode, text: 'L', depth: 0.4 }
  const mask = raster((x, y) => (x >= 30 && x <= 34 && y >= 20 && y <= 50) || (x < 45 && x >= 30 && y >= 45 && y <= 50))
  const mesh = buildPlateMesh(api, defaultPlate, raster(() => false), { label, raster: mask })
  const z = coordinates(mesh, 2)
  expect(mesh.hasRelief).toBe(false)
  expect(mesh.hasLabel).toBe(true)
  expectClosedMesh(mesh)
  expect(Math.min(...z)).toBe(0)
  expect(z.some(value => Math.abs(value - 0.4) < 0.00001)).toBe(true)
  expect(Math.max(...z)).toBeCloseTo(defaultPlate.base + (mode === 'raised' ? 0.4 : 0), 4)
})

test('keeps the rounded sampling grid out of a vector border and welds an edge-aligned frame', () => {
  const plate = { ...defaultPlate, border: { enabled: true, width: 1.5, inset: 0 } }
  const front = raster(() => false)
  const mesh = buildPlateMesh(api, plate, front)
  expect(mesh.hasRelief).toBe(true)
  expectClosedMesh(mesh)
  expect(coordinates(mesh, 0).some(x => Math.abs(x - 1.5) < 0.00001)).toBe(true)
  expect(coordinates(mesh, 1).some(y => Math.abs(y - 1.5) < 0.00001)).toBe(true)
  expect(Math.max(...coordinates(mesh, 2))).toBeCloseTo(4.445, 4)
})

test('keeps a plate-wide raised field closed around a recessed image', () => {
  const plate = { ...defaultPlate, invert: true }
  const front = raster((x, y) => x < 25 || x > 55 || y < 22 || y > 61)
  const mesh = buildPlateMesh(api, plate, front)
  expectClosedMesh(mesh)
  const rim = coordinates(mesh, 0).some((x, index) => x === 0 && mesh.vertices[index * 3 + 2] > plate.base)
  expect(rim).toBe(true)
})
