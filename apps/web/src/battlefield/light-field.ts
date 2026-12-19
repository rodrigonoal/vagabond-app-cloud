import { marginX, marginY } from '../sheet/gm-perimeter'
import { Mesh, MeshGeometry, Shader, Texture } from 'pixi.js'
import { floorLightKey, LampVisibility, type Film } from '../sheet/gm-light-film'
import { routeClocks, sampleRoute, type Trip } from './motion'
import type { Textures } from './textures'
import { renderLight } from './lighting'

// The sampled light film has independent, premultiplied RGBA. Cross-fade it
// before blending over the painted floor to avoid double darkening.
const vertex = `
  in vec2 aPosition;
  in vec2 aUV;
  out vec2 vUV;
  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;
  void main(){
    vUV=aUV;
    vec3 position=uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(aPosition,1.);
    gl_Position=vec4(position.xy,0.,1.);
  }`
const fragment = `
  in vec2 vUV;
  out vec4 finalColor;
  uniform sampler2D uStart;
  uniform sampler2D uEnd;
  uniform float uWeight;
  void main(){
    finalColor=mix(texture(uStart,vUV),texture(uEnd,vUV),uWeight);
  }`

function filmAt(film: Film, trips: Trip[], progress: (trip: Trip) => number): Film {
  const offsets = new Map(film.offsets)
  const lights = film.lights?.map((lamp) => {
    const route = trips.find((t) => t.id === lamp.id)
    if (!route) return lamp
    const sample = sampleRoute(route.samples, progress(route))
    const point = offsets.get(lamp.index)
    const dy = sample.y / film.ground.pitch
    if (point) offsets.set(lamp.index, { x: point.x + sample.x, y: point.y + dy })
    const end = route.samples.at(-1)!
    // The projected Y includes relief. Recover the support row for ray tests.
    const delta = sample.row - end.row
    const y = lamp.y + delta
    const x = lamp.x + sample.x
    const level = film.ground.shift({ x: Math.floor(x), y: Math.floor(y) })
    const old = film.ground.shift({ x: Math.floor(lamp.x), y: Math.floor(lamp.y) })
    return { ...lamp, x, y: y + level - old }
  })
  return { ...film, lights, offsets }
}

export class LightField {
  private visibility = new LampVisibility()
  private shader = Shader.from({
    gl: { vertex, fragment },
    resources: {
      uStart: Texture.EMPTY.source,
      uEnd: Texture.EMPTY.source,
      mixControl: { uWeight: { value: 0, type: 'f32' } },
    },
  })
  private geometry = new MeshGeometry({
    positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  })
  mesh = new Mesh({ geometry: this.geometry, shader: this.shader })
  private frames: Texture[] = []
  private timeline?: Animation
  private start = 0
  private generation = 0
  private last?: Texture
  private lastKey = ''
  builds = 0

  constructor() {
    this.mesh.zIndex = -2
    this.mesh.visible = false
  }

  async sync(
    input: { film: Film; smooth: boolean; extended?: boolean } | undefined,
    travel: Trip[],
    textures: Textures,
  ) {
    const generation = ++this.generation
    if (!input) {
      this.visibility.reset()
      this.mesh.visible = false
      this.last = undefined
      this.frames = []
      return
    }
    const { film, smooth, extended } = input
    const mx = extended ? marginX : 0,
      my = extended ? marginY : 0
    const trips = travel.filter((t) => film.lights?.some((l) => l.id === t.id))
    const clocks = routeClocks(trips)
    const count =
      trips.length && smooth
        ? Math.min(6, Math.max(trips.length > 1 ? 3 : 1, ...trips.map((t) => t.samples.length - 1)))
        : 0
    const endKey = 'film' + mx + film.lighting.profile + floorLightKey(film)
    const load = (key: string, state: Film) =>
      textures.image(
        key,
        () => {
          this.builds++
          return renderLight({ ...state, visibility: this.visibility }, smooth, extended)
        },
        true,
      ).ready
    const frames = await Promise.all(
      Array.from({ length: count + 1 }, (_, i) => {
        if (i === count) return load(endKey, film)
        if (!i && !clocks.continuing && this.last && !this.last.destroyed && this.lastKey !== endKey) {
          return textures.retain(this.lastKey) ?? load(endKey, film)
        }
        const sample = filmAt(film, trips, (t) => clocks.sample(t, i / count))
        return load('film' + mx + film.lighting.profile + floorLightKey(sample), sample)
      }),
    )
    if (this.generation !== generation || this.mesh.destroyed) return
    this.timeline = clocks.timeline
    this.start = clocks.start
    this.frames = frames
    this.last = frames.at(-1)
    this.lastKey = endKey
    this.mesh.visible = true
    this.mesh.position.set(-mx, -my * film.ground.pitch)
    this.mesh.scale.set(film.columns + 2 * mx, (film.rows + 2 * my) * film.ground.pitch)
    this.update()
  }

  update() {
    if (!this.frames.length) return
    const progress = this.timeline?.effect?.getComputedTiming().progress ?? 1
    const phase = this.start === 1 ? 1 : Math.max(0, (progress - this.start) / (1 - this.start))
    const f = phase * (this.frames.length - 1),
      index = Math.floor(f)
    this.shader.resources.uStart = this.frames[index].source
    this.shader.resources.uEnd = this.frames[Math.ceil(f)].source
    this.shader.resources.mixControl.uniforms.uWeight = f - index
    if (phase >= 1) this.timeline = undefined
  }
  destroy() {
    this.generation++
    this.visibility.reset()
    this.mesh.destroy()
    this.geometry.destroy()
    this.shader.destroy()
  }
}
