/** @file Tests portable project round trips and rejects malformed or incompatible files. */
import { expect, test } from 'bun:test'
import { defaultBackLabel, defaultPlacement, defaultPlate } from '../plate'
import { parseProject, serializeProject, type Project } from '../project'

const project: Project = {
  artwork: {
    name: 'Workshop.svg',
    source: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg>',
  },
  plate: {
    ...defaultPlate, height: 120, invert: true,
    border: { enabled: true, width: 1.65, inset: 2.5 },
  },
  placement: { ...defaultPlacement, x: -8, y: 4, mirror: false },
  label: { ...defaultBackLabel, text: 'Workshop edition · 2026-12-08', depth: 0.5, mode: 'raised' },
  unit: 'cm',
}

test('embeds the artwork and restores editing settings without converting physical dimensions', () => {
  const saved = serializeProject(project)
  expect(JSON.parse(saved)).toMatchObject({ format: 'relief-studio', version: 1 })
  expect(parseProject(saved)).toEqual(project)
})

test('preserves a deliberately cleared back label', () => {
  const blank = { ...project, label: { ...project.label, text: '' } }
  expect(parseProject(serializeProject(blank)).label.text).toBe('')
})

test('rejects invalid or unrelated JSON and distinguishes future project versions', () => {
  expect(() => parseProject('{')).toThrow('Choose a valid Relief Studio project.')
  expect(() => parseProject('{"format":"another-app"}')).toThrow('Choose a valid Relief Studio project.')
  expect(() => parseProject('{"format":"relief-studio","version":2}')).toThrow('version is unsupported')
})

test('rejects settings outside the model bounds', () => {
  const saved = JSON.parse(serializeProject(project))
  for (const invalid of [
    { artwork: { name: project.artwork.name, source: '' } },
    { plate: { ...project.plate, width: -5 } },
    { plate: { ...project.plate, border: null } },
    { placement: { ...project.placement, mirror: 'false' } },
    { label: { ...project.label, depth: 50 } },
    { unit: 'meters' },
  ]) {
    expect(() => parseProject(JSON.stringify({ ...saved, ...invalid }))).toThrow('invalid settings')
  }
})
