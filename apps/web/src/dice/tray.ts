import {
  AmbientLight,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import { nightRpgLightPalette, nightRpgPalette, type ColorMode } from '../sheet/theme-colors'
import { solid, track } from './solids'
import type { Solid } from './solids'

import { capacity, type Die } from './ordered'

function atlas() {
  const page = document.createElement('canvas')
  page.width = page.height = 1024
  const pen = page.getContext('2d')!
  pen.fillStyle = '#fff'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  for (let n = 1; n <= 20; n++) {
    const x = ((n % 5) + 0.5) * 200,
      y = (Math.floor(n / 5) + 0.5) * 200
    pen.font = 'bold 142px Georgia, serif'
    pen.fillText(String(n), x, y + 3, 164)
    if (n === 6 || n === 9) pen.fillRect(x - 30, y + 64, 60, 7)
  }
  const map = new CanvasTexture(page)
  map.colorSpace = SRGBColorSpace
  return map
}

// Inset the planar faces, bridge each pair of edges, then close the vertex fans.
function sculpt(model: Solid) {
  const positions: number[] = [],
    glyphs: number[] = [],
    uv: number[] = []
  const edges = new Map<string, Vector3[]>()
  const corners: Vector3[][] = model.vertices.map(() => [])
  const triangle = (a: Vector3, b: Vector3, c: Vector3) => {
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    positions.push(...a.toArray(), ...(normal.dot(a) > 0 ? [b, c] : [c, b]).flatMap((v) => v.toArray()))
  }
  function glyph(n: number, center: Vector3, vertical: Vector3, normal: Vector3, size: number) {
    const right = vertical.clone().cross(normal)
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const v = center
        .clone()
        .addScaledVector(normal, 0.003)
        .addScaledVector(right, x * size)
        .addScaledVector(vertical, y * size)
      glyphs.push(...v.toArray())
      uv.push((((n % 5) + 0.5) * 200 + x * 98) / 1024, 1 - ((Math.floor(n / 5) + 0.5) * 200 - y * 98) / 1024)
    }
  }
  for (const face of model.faces) {
    const { center, normal, vertical, vertices: ids } = face
    const points = ids.map((id) => model.vertices[id].clone().lerp(center, 0.065))
    points.forEach((v, i) => {
      const j = (i + 1) % points.length
      const w = points[j]
      triangle(center, v, w)
      corners[ids[i]].push(v)
      const key = [ids[i], ids[j]].sort((a, b) => a - b).join(',')
      const pair = edges.get(key)
      if (!pair) edges.set(key, [v, w])
      else {
        triangle(pair[0], pair[1], v)
        triangle(pair[0], v, w)
      }
    })
    if (model.sides === 4) {
      for (const id of ids) {
        const point = model.vertices[id]
        glyph(id + 1, center.clone().lerp(point, 0.44), point.clone().sub(center).normalize(), normal, face.radius * 0.69)
      }
    } else glyph(face.value, center, vertical, normal, face.radius * (model.sides === 10 ? 1.18 : 1.04))
  }
  corners.forEach((points, i) => {
    const axis = model.vertices[i].clone().normalize()
    const center = points.reduce((sum, v) => sum.add(v), new Vector3()).divideScalar(points.length)
    const a = points[0].clone().sub(center),
      b = axis.clone().cross(a)
    const angle = (v: Vector3) => Math.atan2(v.dot(b) - center.dot(b), v.dot(a) - center.dot(a))
    points.sort((p, q) => angle(p) - angle(q))
    points.forEach((p, j) => triangle(center, p, points[(j + 1) % points.length]))
  })
  const geometry = (array: number[]) => {
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(array, 3))
    mesh.computeVertexNormals()
    return mesh
  }
  const labels = geometry(glyphs)
  labels.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return { model, body: geometry(positions), labels }
}

type Finish = { mode?: ColorMode; tilt?: number; duration?: number; bounce?: number }
export function tray(canvas: HTMLCanvasElement, finish: Finish = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  const scene = new Scene()
  const camera = new OrthographicCamera(-3, 3, 1, -1, 0.1, 80)
  const tilt = finish.tilt ?? 0.32
  camera.position.set(0, -tilt * 200, 200)
  camera.far = 400
  camera.lookAt(0, 0, 0)
  const light = new DirectionalLight(0xf6faff, 2.4)
  light.position.set(-4, 5, 7)
  const rim = new DirectionalLight(0xbddcff, 1.3)
  rim.position.set(4, -3, 2)
  scene.add(light, rim, new AmbientLight(0xffffff, 1.25))
  const map = atlas()
  const clay = new MeshStandardMaterial({ roughness: 0.36 })
  const ink = new MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const shadePage = document.createElement('canvas')
  shadePage.width = shadePage.height = 128
  const pen = shadePage.getContext('2d')!
  const shadeGradient = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
  shadeGradient.addColorStop(0, '#000b')
  shadeGradient.addColorStop(0.52, '#0007')
  shadeGradient.addColorStop(1, '#0000')
  pen.fillStyle = shadeGradient
  pen.fillRect(0, 0, 128, 128)
  const shadeMap = new CanvasTexture(shadePage)
  const shadow = new MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false })
  const disk = new CircleGeometry(1, 36)
  const cache = new Map<number, ReturnType<typeof sculpt>>()
  // Subdue side numerals by surface angle while retaining the fixed atlas.
  ink.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float facing;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n facing = normalize(mat3(modelMatrix)*normal).z;',
      )
    shader.fragmentShader =
      'varying float facing;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'diffuseColor.a *= mix(0.56,1.0,max(1.0-smoothstep(0.34,0.40,abs(facing)),smoothstep(0.85,0.98,facing)));\n#include <opaque_fragment>',
      )
  }
  const slots = Array.from({ length: capacity }, () => {
    const body = new Mesh<BufferGeometry>(disk, clay),
      label = new Mesh<BufferGeometry>(disk, ink),
      shade = new Mesh(disk, shadow)
    scene.add(body, label, shade)
    return { body, label, shade }
  })
  let frame = 0
  let final: (() => void) | undefined
  function setTheme(mode: ColorMode) {
    const dark = mode === 'dark'
    clay.color.set(dark ? nightRpgPalette.ink : nightRpgLightPalette.accent)
    ink.color.set(dark ? nightRpgPalette.background : nightRpgPalette.actionInk)
    shadow.opacity = dark ? 0.95 : 0.62
    if (!frame) final?.()
  }
  setTheme(finish.mode ?? 'light')
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }
  function play(
    dice: readonly Die[],
    seed: number,
    done: () => void,
    failed: () => void,
    still = false,
  ) {
    stop()
    if (!dice.length || dice.length > capacity) throw Error('Use numeric result')
    const plans = dice.map(({ sides, value }, index) => {
      let shape = cache.get(sides)
      if (!shape) {
        shape = sculpt(solid(sides))
        cache.set(sides, shape)
      }
      const { body, label } = slots[index]
      body.geometry = shape.body
      label.geometry = shape.labels
      return track(shape.model, value, seed, index)
    })
    slots.forEach(({ body, label, shade }, i) => {
      body.visible = label.visible = shade.visible = i < dice.length
    })
    const draw = (progress: number) => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h || renderer.getContext().isContextLost()) throw Error('Graphics unavailable')
      if (camera.right !== w / 2 || camera.top !== h / 2) {
        renderer.setSize(w, h, false)
        camera.left = -w / 2
        camera.right = w / 2
        camera.top = h / 2
        camera.bottom = -h / 2
        camera.updateProjectionMatrix()
      }
      const cols = dice.length > 3 ? Math.ceil(dice.length / 2) : dice.length
      const rows = Math.ceil(dice.length / cols)
      const cell = Math.min(w / cols, h / rows)
      const r = cell * 0.385
      plans.forEach((plan, i) => {
        const { body, label, shade } = slots[i]
        const row = Math.floor(i / cols)
        const n = Math.min(cols, dice.length - row * cols)
        const sample = plan[Math.round(progress * 96)]
        const x = ((i % cols) - (n - 1) / 2) * cell + sample.x * (n === 1 ? Math.max(0, w * 0.42 - r) : cell * 0.085)
        const lift = (sample.z + sample.bounce * ((finish.bounce ?? 1) - 1)) * r
        // Reserve one projected slot per die, even at the apex of its bounce.
        const y =
          (((rows - 1) / 2 - row) * cell + sample.y * cell * 0.035) * Math.hypot(1, tilt) -
          tilt * lift +
          sample.bounce * 0.064 * cell
        body.scale.setScalar(r)
        body.position.set(x, y, lift)
        body.quaternion.copy(sample.rotation)
        label.scale.copy(body.scale)
        label.position.copy(body.position)
        label.quaternion.copy(body.quaternion)
        shade.position.set(x + r * 0.09, y - r * 0.07, 0.001)
        shade.scale.setScalar(r * (1.13 - 0.25 * sample.bounce))
      })
      renderer.render(scene, camera)
    }
    const start = performance.now()
    final = () => draw(1)
    function tick() {
      frame = 0
      try {
        const progress = still ? 1 : Math.min(1, (performance.now() - start) / (finish.duration ?? 800))
        draw(progress)
        if (progress === 1) done()
        else frame = requestAnimationFrame(tick)
      } catch {
        failed()
      }
    }
    tick()
  }
  return {
    stats() {
      const { memory, programs } = renderer.info
      return { ...memory, programs: programs?.length, scheduled: !!frame }
    },
    play,
    setTheme,
    stop,
    settle() {
      stop()
      final?.()
    },
    dispose() {
      stop()
      for (const { body, labels } of cache.values()) {
        body.dispose()
        labels.dispose()
      }
      map.dispose()
      shadeMap.dispose()
      clay.dispose()
      ink.dispose()
      disk.dispose()
      shadow.dispose()
      renderer.dispose()
      if (!canvas.isConnected && !renderer.getContext().isContextLost()) renderer.forceContextLoss()
    },
  }
}
