/** @file Manages the orthographic plate viewer and presents the same triangles written to STL. */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { PlateMesh } from '@/geometry/plate-mesh'

const baseColor = new THREE.Color('#76977e')
const reliefColor = new THREE.Color('#2f6549')
const sideColor = new THREE.Color('#527960')
const labelColor = new THREE.Color('#41684e')

/** Colors vertical and raised faces so shallow features stay legible without exaggerating their height. */
function geometryFor(mesh: PlateMesh, inkColor?: string) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(mesh.vertices, 3))
  geometry.setIndex(new THREE.BufferAttribute(mesh.triangles, 1))
  const flat = geometry.toNonIndexed()
  geometry.dispose()
  flat.computeBoundingBox()
  flat.computeVertexNormals()
  const box = flat.boundingBox!
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const positions = flat.getAttribute('position')
  const normals = flat.getAttribute('normal')
  const colors = new Float32Array(positions.count * 3)
  const raisedColor = inkColor ? new THREE.Color(inkColor) : reliefColor
  for (let i = 0; i < positions.count; i += 3) {
    const a = positions.getZ(i)
    const b = positions.getZ(i + 1)
    const c = positions.getZ(i + 2)
    const level = Math.max(a, b, c) - Math.min(a, b, c) < 0.00001
    const highest = mesh.hasRelief && a > box.max.z - 0.00001
    const label = mesh.hasLabel && normals.getZ(i) < -0.9 && Math.abs(a - mesh.backFaceZ) > 0.00001
    let color = sideColor
    if (level) color = label ? labelColor : highest ? raisedColor : baseColor
    for (let j = 0; j < 3; j++) color.toArray(colors, (i + j) * 3)
  }
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  flat.translate(-center.x, -center.y, -center.z)
  const scale = Math.max(size.x, size.y, size.z)
  flat.scale(1 / scale, 1 / scale, 1 / scale)
  return { geometry: flat, floor: -size.z / scale / 2 }
}

/** Attaches a freely orbiting camera with both the front and underside in its range. */
export function createPlateScene(host: HTMLDivElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  host.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 15)
  camera.up.set(0, 0, 1)
  camera.position.set(0.9, -1.36, 1.75)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minZoom = 0.45
  controls.maxZoom = 4
  controls.rotateSpeed = 0.8
  controls.update()
  controls.saveState()

  scene.add(new THREE.HemisphereLight('#fff7e5', '#b4c8b8', 2.05))
  const key = new THREE.DirectionalLight('#fff4e3', 2.3)
  key.position.set(-2, 3, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight('#e7f3ec', 1.1)
  fill.position.set(1, 1, -2)
  scene.add(fill)

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })
  const model = new THREE.Group()
  scene.add(model)

  function clearPlates() {
    for (const child of model.children) {
      if (child instanceof THREE.Mesh) child.geometry.dispose()
    }
    model.clear()
  }

  const grid = new THREE.GridHelper(2, 20, '#b2ad9d', '#c4bcad')
  grid.rotation.x = Math.PI / 2
  grid.material.transparent = true
  grid.material.opacity = 0.38
  grid.material.depthWrite = false
  scene.add(grid)

  function render() {
    grid.visible = camera.position.z > 0.08 && model.children.length > 0
    renderer.render(scene, camera)
  }

  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (!width || !height) return
    const ratio = width / height
    const halfHeight = 0.69 / Math.min(1, ratio)
    camera.left = -halfHeight * ratio
    camera.right = halfHeight * ratio
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    render()
  })
  resize.observe(host)
  controls.addEventListener('change', render)

  return {
    setPlates(plates: readonly { mesh: PlateMesh; color?: string }[]) {
      clearPlates()
      const columns = Math.max(1, Math.ceil(Math.sqrt(plates.length)))
      const rows = Math.ceil(plates.length / columns)
      const spacing = 1.12
      const scale = 1 / Math.max(1, columns * spacing - (spacing - 1))
      let floor = 0
      plates.forEach(({ mesh, color }, index) => {
        const next = geometryFor(mesh, color)
        const child = new THREE.Mesh(next.geometry, material)
        child.position.set((index % columns - (columns - 1) / 2) * spacing,
          ((rows - 1) / 2 - Math.floor(index / columns)) * spacing, 0)
        model.add(child)
        floor = Math.min(floor, next.floor)
      })
      model.scale.setScalar(scale)
      grid.position.z = floor * scale - 0.035
      render()
    },
    reset: () => controls.reset(),
    zoom(factor: number) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
      render()
    },
    orbit(horizontal: number, vertical: number) {
      const position = camera.position
      const azimuth = Math.atan2(position.y, position.x) + horizontal
      const elevation = THREE.MathUtils.clamp(Math.asin(position.z / position.length()) + vertical, -1.56, 1.56)
      const radius = position.length()
      position.set(radius * Math.cos(elevation) * Math.cos(azimuth), radius * Math.cos(elevation) * Math.sin(azimuth), radius * Math.sin(elevation))
      controls.update()
      render()
    },
    dispose() {
      resize.disconnect()
      controls.dispose()
      clearPlates()
      material.dispose()
      grid.geometry.dispose()
      grid.material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
