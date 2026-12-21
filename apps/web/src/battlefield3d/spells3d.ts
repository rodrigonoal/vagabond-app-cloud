import * as THREE from 'three'
import type { SpellCast, StateMark } from '../battlefield/effects'
import { palettes, signatures } from '../battlefield/spellcraft'
import type { BattlefieldScene } from '../battlefield/scene'
import { options } from '../battlefield/view-options'
import { elevationY, plateLean } from './terrain3d'

const capacity = 2048
const turn = Math.PI * 2
const axis = new THREE.Vector3(0, 1, 0)
const neighbors = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function socket(scene: BattlefieldScene, point: SpellCast['source'], foot: number, out: THREE.Vector3) {
  const pitch = scene.pitch
  const slope = Math.sqrt(1 - pitch * pitch)
  const lift = elevationY(scene, point.x, foot / pitch)
  const down = plateLean(pitch)
  const height = foot - point.y
  const rise = slope ? (1 - down * pitch) / slope : 0
  return out.set(point.x, lift + height * rise + pitch * .14,
    (foot + lift * slope) / pitch - height * down + slope * .14)
}

export class Spells3D {
  private colors = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage)
  private material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `
      attribute vec4 ink;
      varying vec4 tint;
      varying float facing;
      void main() {
        tint = ink;
        mat3 axes = mat3(instanceMatrix);
        vec3 local = normal / vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
        facing = abs(normalize(normalMatrix * axes * local).z);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec4 tint;
      varying float facing;
      void main() {
        float glow = smoothstep(.03, .96, facing);
        gl_FragColor = vec4(tint.rgb, tint.a * glow * glow);
      }`,
  })
  readonly mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), this.material, capacity)
  private transform = new THREE.Object3D()
  private direction = new THREE.Vector3()
  private from = new THREE.Vector3()
  private to = new THREE.Vector3()
  private head = new THREE.Vector3()
  private last = new THREE.Vector3()
  private next = new THREE.Vector3()
  private tip = new THREE.Vector3()
  private branch = new THREE.Vector3()
  private fork = new THREE.Vector3()
  private glow = new THREE.Vector3()
  private strength = 0
  private intensity = 1
  private color = 0

  constructor() {
    this.mesh.raycast = () => {}
    this.mesh.geometry.setAttribute('ink', this.colors)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 199999
    this.mesh.visible = false
    this.mesh.count = 0
  }

  begin() {
    this.mesh.count = 0
    this.strength = 0
  }

  private shape(at: THREE.Vector3, width: number, color: number, alpha: number, end?: THREE.Vector3) {
    if (this.mesh.count >= capacity || width < .001 || alpha <= 0 || !Number.isFinite(at.x + at.y + at.z + width + alpha)) return
    const transform = this.transform
    if (end) {
      this.direction.subVectors(end, at)
      const length = this.direction.length()
      if (length < .001 || !Number.isFinite(length)) return
      transform.position.lerpVectors(at, end, .5)
      transform.quaternion.setFromUnitVectors(axis, this.direction.multiplyScalar(1 / length))
      transform.scale.set(width, length * .58 + width * .4, width)
    } else {
      transform.position.copy(at)
      transform.quaternion.identity()
      transform.scale.setScalar(width)
    }
    transform.updateMatrix()
    const index = this.mesh.count++
    this.mesh.setMatrixAt(index, transform.matrix)
    this.colors.setXYZW(index, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, alpha * this.intensity)
  }

  private core(center: THREE.Vector3, radius: number, palette: number[], alpha: number) {
    this.shape(center, radius * 2.4, palette[0], alpha * .26)
    this.shape(center, radius * 1.4, palette[0], alpha * .84)
    this.shape(center, radius, palette[1], alpha)
    this.shape(center, radius * .62, palette[2], alpha)
  }

  private illuminate(center: THREE.Vector3, color: number, strength: number) {
    if (!options.flashes || strength <= this.strength) return
    this.glow.copy(center)
    this.color = color
    this.strength = strength
  }

  private charge(cast: SpellCast, progress: number, palette: number[]) {
    const count = options.quality === 'low' ? 9 : 22
    const pull = 1 - progress
    const brightness = Math.min(1, progress * 4)
    const steps = options.quality === 'low' ? 6 : 12
    for (let side = 0; side < 2; side++) {
      for (let index = 0; index <= steps; index++) {
        const tail = index / steps
        const angle = side * Math.PI + progress * 4.6 - tail * 2.15
        const radius = .1 + pull * (.58 + tail * .62)
        this.tip.set(Math.cos(angle) * radius, Math.sin(angle) * radius, Math.cos(angle + .8) * radius * .54).add(this.from)
        if (!index) this.shape(this.tip, .048, palette[2], brightness)
        else {
          const width = .036 * (1 - tail * .82)
          this.shape(this.last, width * 2.1, palette[0], brightness * .48, this.tip)
          this.shape(this.last, width, palette[1], brightness, this.tip)
        }
        this.last.copy(this.tip)
      }
    }
    for (let index = 0; index < count; index++) {
      const seed = cast.seed + index
      const angle = index * 2.4 + progress * (2.1 + noise(seed) * 2.8)
      const radius = .085 + (.57 + .57 * noise(-seed)) * pull ** 1.15
      const pitch = (noise(seed * 3) - .5) * 2.2
      this.tip.set(Math.cos(angle) * radius, Math.sin(angle) * radius * Math.cos(pitch),
        Math.sin(angle) * radius * Math.sin(pitch))
      this.last.copy(this.tip).multiplyScalar(1.36).add(this.from)
      this.tip.add(this.from)
      this.shape(this.last, .018, palette[index % 2], brightness * .82, this.tip)
      this.shape(this.tip, .018 + .022 * noise(seed), palette[2], brightness)
    }
    this.core(this.from, .045 + .145 * progress ** 1.6, palette, brightness)
    this.illuminate(this.from, palette[0], 1.8 * progress)
  }

  private bolt(start: THREE.Vector3, end: THREE.Vector3, width: number, alpha: number) {
    const [outer, inner, white] = palettes.zap
    this.shape(start, width * 3, outer, .36 * alpha, end)
    this.shape(start, width * 1.45, inner, .94 * alpha, end)
    this.shape(start, width * .68, white, alpha, end)
  }

  private arc(cast: SpellCast, progress: number, age: number, alpha: number) {
    const length = this.from.distanceTo(this.to) * progress
    const steps = Math.min(38, Math.ceil(length * 5) + 4)
    const seed = cast.seed + Math.floor(age / 76) * 37
    const twitch = Math.floor(age / 38) * 19
    const spread = Math.min(1, length * .48)
    this.last.copy(this.from)
    for (let index = 1; index <= steps; index++) {
      const phase = index / steps * progress
      const jitter = Math.sin(index / steps * Math.PI) * spread
      const offset = seed + index * 7
      this.next.lerpVectors(this.from, this.to, phase)
      this.next.x += (Math.sin(seed + index * .71) * .24 + (noise(twitch + index) - .5) * .39) * jitter
      this.next.y += (.24 + Math.sin(index * .83 - seed) * .31 + (noise(offset) - .5) * .53) * jitter
      this.next.z += (Math.cos(index * .65 + seed) * .29 + (noise(-offset) - .5) * .46) * jitter
      const focus = Math.sin(index / steps * Math.PI)
      this.bolt(this.last, this.next, .031 + noise(offset) * .016 + focus * .012, alpha)
      if (index % 4 === 2 && options.quality !== 'low' && length > .7) {
        this.branch.copy(this.next)
        const angle = noise(offset) * turn
        const reach = (.15 + noise(-offset) * .18) * spread
        for (let part = 0; part < 4; part++) {
          const bend = angle + (noise(offset + part) - .5) * 1.9
          this.tip.copy(this.branch)
          this.tip.x += Math.cos(bend) * reach
          this.tip.y += Math.sin(bend) * reach
          this.tip.z += (noise(offset - part) - .5) * .43
          this.bolt(this.branch, this.tip, .021 - part * .004, alpha * (.91 - part * .18))
          if (part === 1) {
            this.fork.set(this.tip.x - Math.sin(bend) * reach, this.tip.y + Math.cos(bend) * reach, this.tip.z + .12)
            this.bolt(this.tip, this.fork, .011, alpha * .43)
          }
          this.branch.copy(this.tip)
        }
      }
      this.last.copy(this.next)
    }
    this.core(this.last, .09, palettes.zap, alpha)
    this.illuminate(this.last, palettes.zap[1], 2 * alpha)
  }

  private flight(cast: SpellCast, progress: number, age: number, wind: number) {
    const fire = cast.visual === 'burn'
    const palette = palettes[cast.visual]
    const steps = options.quality === 'low' || cast.darts > 8 ? 6 : 13
    const radius = fire ? .175 : cast.darts > 8 ? .055 : .09
    for (let dart = 0; dart < cast.darts && this.mesh.count < capacity; dart++) {
      const angle = turn * dart / cast.darts + .006 * age
      const spread = fire ? .09 : cast.darts > 1 ? .64 : .32
      for (let index = 0; index <= steps; index++) {
        const fade = 1 - index / steps
        const phase = Math.max(0, progress - (1 - fade) * (fire ? .28 : .38))
        const bow = Math.sin(phase * Math.PI)
        this.next.lerpVectors(this.from, this.to, phase)
        this.next.x += bow * Math.cos(angle) * spread
        this.next.y += bow * (.42 + Math.sin(angle) * spread)
        this.next.z += bow * Math.cos(angle + 1.1) * spread
        if (!index) this.head.copy(this.next)
        else {
          this.shape(this.last, radius * fade, palette[0], fade * .82, this.next)
          this.shape(this.last, radius * fade * .48, palette[1], fade, this.next)
          if (cast.darts <= 8) {
            const seed = index + dart * 17 + cast.seed
            this.tip.copy(this.next)
            this.tip.x += (noise(seed) - .5 + wind) * .45 * (1 - fade)
            this.tip.y += (.08 + noise(-seed) * .23) * (fire ? 1 : -1) * (1 - fade)
            this.tip.z += (noise(seed * 4) - .5) * .24
            this.shape(this.tip, .013 + noise(seed) * .025, palette[2], fade)
          }
        }
        this.last.copy(this.next)
        if (phase <= 0) break
      }
      if (cast.visual === 'pierce' || cast.visual === 'cold') {
        this.direction.subVectors(this.to, this.from).normalize()
        this.next.copy(this.head).addScaledVector(this.direction, .21)
        this.last.copy(this.head).addScaledVector(this.direction, -.21)
        this.shape(this.last, .072, palette[1], 1, this.next)
        this.shape(this.last, .032, palette[2], 1, this.next)
      } else if (cast.visual === 'slash') {
        this.ring(this.head, .26, palette, 1, true, age * .012, .44)
      } else {
        this.core(this.head, cast.visual === 'blunt' ? .18 : radius, palette, 1)
      }
      this.illuminate(this.head, palette[0], fire ? 2.8 : 1.4)
    }
  }

  private explosion(scene: BattlefieldScene, cast: SpellCast, scale: number, phase: number, wind: number) {
    const fade = 1 - phase
    const burst = 1 - fade ** 5
    const low = options.quality === 'low' || cast.crowded
    const [red, orange, gold] = palettes.burn
    const ground = elevationY(scene, cast.target.x, cast.foot / scene.pitch)
    const depth = (cast.foot + ground * Math.sqrt(1 - scene.pitch ** 2)) / scene.pitch
    const drift = wind * phase * phase * .8
    const radius = scale * (.105 + burst * .42) * fade
    this.head.copy(this.to)
    this.head.y += phase * phase * .65 - .14 * scale
    this.head.x += drift
    this.illuminate(this.head, orange, 3.2 * fade * fade)
    const plumes = low ? 6 : 14
    for (let index = 0; index < plumes; index++) {
      const seed = cast.seed + index
      const angle = index * 2.4 + phase * .9
      const span = (.21 + noise(seed) * .37) * burst * scale
      this.tip.set(this.head.x + Math.cos(angle) * span, this.head.y + (.9 * noise(-seed) - .24) * burst * scale,
        this.head.z + Math.sin(angle) * span)
      const size = radius * (.4 + noise(seed * 3) * .56)
      this.shape(this.tip, size * 1.4, 0x4c3537, phase * fade * 1.8)
      this.shape(this.tip, size, red, Math.min(1, fade * 2))
      this.shape(this.tip, size * .7, orange, fade)
      this.last.copy(this.tip)
      this.last.y += size * (1.2 + noise(seed) * 1.6)
      this.last.x += drift + Math.sin(seed + phase * 9) * .13
      this.shape(this.tip, size * .53, orange, fade, this.last)
    }
    this.core(this.head, radius * .72, palettes.burn, fade * .82)
    const sparks = low ? 18 : 64
    for (let index = 0; index < sparks; index++) {
      const seed = cast.seed + index
      const angle = index * 2.4
      const rise = noise(seed) * 2 - 1
      const speed = (.6 + noise(-seed) * 1.15) * scale
      const span = speed * (burst * .52 + phase * .48) * Math.sqrt(1 - rise * rise)
      this.tip.set(Math.cos(angle) * span + drift, speed * (rise * burst + phase * .83) - phase ** 2 * .89, Math.sin(angle) * span)
      this.last.copy(this.tip).multiplyScalar(1 - .43 * fade ** 2).add(this.to)
      this.tip.add(this.to)
      if (this.tip.y < ground) continue
      this.shape(this.last, .032 * scale * fade, orange, fade, this.tip)
      this.shape(this.tip, (.018 + .029 * noise(seed * 4)) * scale, index % 3 ? gold : red, Math.min(1, fade * 2.2))
    }
    if (low) return
    const wave = scale * (.18 + burst * 1.17 + phase * .34)
    for (let index = 0; index <= 36; index++) {
      const angle = index * turn / 36
      this.next.set(this.to.x + wave * Math.cos(angle), ground + .04, depth + wave * Math.sin(angle))
      if (index) this.shape(this.last, .063 * fade, gold, fade ** 2, this.next)
      this.last.copy(this.next)
    }
  }

  private ring(center: THREE.Vector3, radius: number, palette: number[], alpha: number,
    upright = false, rotation = 0, fraction = 1, steps = 22) {
    for (let index = 0; index <= steps; index++) {
      const angle = rotation + index / steps * turn * fraction
      const height = Math.sin(angle) * radius
      this.next.set(center.x + Math.cos(angle) * radius, center.y + (upright ? height : 0),
        center.z + height * (upright ? -.42 : 1))
      if (index) {
        const width = fraction === 1 ? .03 : .014 + .055 * Math.sin(Math.PI * index / steps)
        this.shape(this.last, width, palette[1], alpha, this.next)
        if (upright) this.shape(this.last, width * .44, palette[2], alpha, this.next)
      }
      this.last.copy(this.next)
    }
  }

  private strike(visual: SpellCast['visual'], seed: number, phase: number, scale: number, compact: boolean) {
    const palette = palettes[visual]
    const fade = 1 - phase
    const reach = scale * (1 - fade ** 4)
    const opacity = Math.min(1, fade * 2.4)
    const small = compact || options.quality === 'low'
    if (visual === 'burn') {
      this.core(this.head, .28 * scale * opacity, palette, opacity)
      for (let index = 0; index < 6; index++) {
        const angle = index * 2.4 + seed
        const height = (.65 + noise(index + seed) * 1.17) * scale * Math.sin(phase * Math.PI)
        this.last.set(this.head.x + .18 * Math.cos(angle), this.head.y, this.head.z + .18 * Math.sin(angle))
        this.tip.copy(this.last)
        this.tip.x += Math.sin(angle + phase * 8) * .17
        this.tip.y += height
        this.shape(this.last, .16 * scale * fade, palette[0], opacity, this.tip)
        this.shape(this.last, .08 * scale * fade, palette[1], opacity, this.tip)
        this.tip.y += .17 * noise(index + seed)
        this.shape(this.tip, .032, palette[2], opacity)
      }
      return
    }
    if (visual === 'slash') {
      this.ring(this.head, scale * (.24 + .28 * phase), palette, opacity, true, seed + phase * 3, .46, small ? 7 : 18)
      if (!small) this.ring(this.head, scale * .39, palette, fade, true, seed - phase * 4, .39)
      return
    }
    if (visual === 'blunt') {
      this.ring(this.head, reach * .67, palette, fade, false, 0, 1, small ? 9 : 22)
      this.core(this.head, .23 * scale * fade, palette, opacity)
    }
    const count = small ? 4 : visual === 'poison' ? 15 : 11
    for (let index = 0; index < count; index++) {
      const random = noise(seed + index)
      const angle = index * 2.4 + seed + (visual === 'poison' ? phase * 2 : 0)
      const radius = reach * (.23 + random * .41)
      const dx = Math.cos(angle) * radius
      const dz = Math.sin(angle) * radius
      this.tip.set(this.head.x + dx, this.head.y, this.head.z + dz)
      if (visual === 'poison') {
        this.tip.y += phase * scale * (.48 + random)
        const size = (.18 + random * .22) * scale * (.55 + phase)
        this.shape(this.tip, size, palette[index % 2], fade * .67)
        this.tip.y += size * .56
        this.shape(this.tip, .032 * scale, palette[2], opacity)
      } else if (visual === 'acid') {
        this.shape(this.tip, scale * .18 * fade, palette[0], opacity)
        this.last.copy(this.tip)
        this.tip.y += Math.sin(phase * Math.PI) * (.24 + random * .67) * scale
        this.next.lerpVectors(this.last, this.tip, .58)
        this.shape(this.next, .042 * scale, palette[0], opacity, this.tip)
        this.shape(this.tip, scale * (.068 + random * .078), palette[1], opacity)
        this.tip.y += .033 * scale
        this.shape(this.tip, scale * .028, palette[2], opacity)
      } else if (visual === 'cold' || visual === 'pierce') {
        const ice = visual === 'cold'
        this.last.copy(this.tip)
        this.last.y += ice ? 0 : scale * fade
        this.tip.x += ice ? dx * .45 : scale * .28
        this.tip.y += ice ? reach * (.46 + random * .72) * fade ** .4 : 0
        const width = (ice ? .12 : .044) * scale * Math.sqrt(fade)
        this.shape(this.last, width, palette[0], opacity, this.tip)
        this.next.lerpVectors(this.last, this.tip, .28)
        this.shape(this.next, width * .76, palette[1], opacity, this.tip)
        this.shape(this.next, width * .3, palette[2], opacity, this.tip)
      } else if (visual === 'zap') {
        this.tip.y += scale * random * .7
        this.next.lerpVectors(this.head, this.tip, .5)
        this.next.x += .15 * Math.sin(seed + 34 * phase + index)
        this.bolt(this.head, this.next, .022, opacity)
        this.bolt(this.next, this.tip, .015, opacity)
      } else {
        this.tip.y += scale * random * .64 * Math.sin(phase * Math.PI)
        this.shape(this.head, scale * .038 * fade, palette[index % 2], opacity, this.tip)
        this.shape(this.tip, .044 * scale * fade, palette[2], opacity)
      }
    }
  }

  private area(scene: BattlefieldScene, cast: SpellCast, field: NonNullable<SpellCast['field']>, elapsed: number) {
    const { shape, tiles, offsetX, offsetY } = field
    const palette = palettes[cast.visual]
    if (shape === 'line' && cast.visual === 'zap') {
      const progress = Math.min(1, elapsed / 240)
      const alpha = 1 - THREE.MathUtils.smoothstep(elapsed, 350, 670)
      if (alpha > 0) this.arc(cast, progress, cast.release + elapsed, alpha)
      return
    }
    const slope = Math.sqrt(1 - scene.pitch ** 2)
    const stride = Math.max(1, Math.ceil(tiles.length / (options.quality === 'low' ? 16 : 48)))
    for (let index = 0; index < tiles.length; index += stride) {
      const tile = tiles[index]
      const phase = (elapsed - tile.delay) / (shape === 'aura' || shape === 'glyph' ? 700 : 460)
      if (phase < 0 || phase >= 1) continue
      this.intensity = tile.intensity
      const across = tile.x + offsetX
      const down = tile.y + offsetY
      const lift = elevationY(scene, across, down / scene.pitch)
      const bias = shape === 'glyph' ? 1.05 : .48
      this.head.set(across, lift + .075 + scene.pitch * bias, (down + lift * slope) / scene.pitch + slope * bias)
      const fade = Math.sin(phase * Math.PI)
      const dx = tile.x - cast.target.x
      const dz = (tile.y - cast.target.y) / scene.pitch
      if (shape === 'glyph') {
        this.head.y += .55 * fade
        this.ring(this.head, .46, palette, fade, true)
        this.ring(this.head, .38, palette, fade, true, phase * 2, 1, 3)
        this.ring(this.head, .38, palette, fade, true, phase * 2 + Math.PI, 1, 3)
      } else if (shape === 'cube' || shape === 'wall') {
        for (const [sideX, sideZ] of tile.sides) {
          this.last.set(across + sideX * .48, this.head.y, this.head.z + sideZ * .48)
          this.next.copy(this.last)
          this.next.y += fade * (shape === 'wall' ? 1.6 : .9)
          this.shape(this.last, .052, palette[1], fade, this.next)
          this.last.copy(this.next)
          this.last.x += sideZ * .5
          this.last.z += sideX * .5
          this.next.x -= sideZ * .5
          this.next.z -= sideX * .5
          this.shape(this.last, .025, palette[2], fade, this.next)
        }
        this.head.y += .63 * fade
      } else if (shape === 'aura') {
        const angle = Math.atan2(dz, dx) + phase * turn
        this.head.x += Math.cos(angle) * .28
        this.head.z += Math.sin(angle) * .28
        this.head.y += fade * .46
      } else if (shape === 'sphere') {
        this.head.y += fade * (.24 + .8 * (1 - tile.delay / 170))
      } else if (shape === 'line') {
        this.head.y += .37
        for (const [sideX, sideZ] of neighbors) {
          if (tile.sides.some(([edgeX, edgeZ]) => sideX === edgeX && sideZ === edgeZ)) continue
          this.last.set(this.head.x + sideX * .5, this.head.y, this.head.z + sideZ * .5)
          this.shape(this.last, .08, palette[1], fade, this.head)
        }
      } else {
        const length = Math.hypot(dx, dz) || 1
        this.head.x += dx / length * (phase - .5) * .54
        this.head.z += dz / length * (phase - .5) * .54
        this.head.y += .16 * fade
        this.last.set(this.head.x - dx / length * .52, this.head.y, this.head.z - dz / length * .52)
        this.shape(this.last, .045, palette[1], fade, this.head)
      }
      const size = shape === 'glyph' ? .96 : .58 + .53 * tile.intensity
      this.shape(this.head, size * (.12 + .12 * fade), palette[1], .56 * fade)
      if (shape === 'aura' || shape === 'sphere') this.ring(this.head, .18 + .22 * phase, palette, fade * .5, false, phase, 1, 6)
      this.illuminate(this.head, palette[1], 1.8 * fade * tile.intensity)
    }
    this.intensity = 1
  }

  private sign(center: THREE.Vector3, radius: number, alpha: number) {
    for (const side of [-1, 1]) {
      this.last.set(side * radius, radius * .72, 0).add(center)
      this.tip.set(side * radius * .34, radius * .15, 0).add(center)
      this.next.set(0, -radius, 0).add(center)
      this.shape(this.last, .034, 0xffbf46, alpha, this.tip)
      this.shape(this.tip, .027, 0xfff3ab, alpha, this.next)
    }
    this.shape(center, .036, 0xfff9dd, alpha)
  }

  mark(scene: BattlefieldScene, mark: StateMark) {
    const center = socket(scene, mark.at, mark.foot, this.head)
    const radius = mark.size * .46
    if (mark.kind === 'hunter') return this.sign(center, radius, 1)
    if (mark.kind === 'hex') return this.ring(center, radius, palettes.dusk, .9, true, .7, .68, 7)
    if (mark.kind === 'ward') return this.ring(center, radius, palettes.cold, .8, true, Math.PI / 2, 1, 5)
    if (mark.kind === 'focus') {
      const palette = palettes[mark.spell ? signatures[mark.spell][0] : 'wind']
      this.ring(center, radius * .68, palette, .82, true, 0, 1, 4)
      return
    }
    const palette = mark.kind === 'frostburn' ? palettes.cold : mark.kind === 'rage' ? palettes.slash : palettes.burn
    for (let index = -1; index <= 1; index++) {
      this.tip.set(index * radius * .52, radius * (index ? .7 : 1.4), 0).add(center)
      this.shape(center, .047, palette[index ? 0 : 1], .88, this.tip)
    }
  }

  private signature(cast: SpellCast, center: THREE.Vector3, phase: number, gathering: boolean) {
    if (!cast.spell) return
    const [element, gather, finish, count, spin] = signatures[cast.spell]
    const motif = gathering ? gather : finish
    const palette = palettes[element]
    const time = gathering ? 1 - phase : phase
    const size = gathering ? .84 : cast.size * (cast.wave ? .64 : 1)
    const radius = size * (.12 + .48 * Math.sqrt(time))
    const alpha = Math.min(1, (1 - time) * 4)
    const rotation = spin * phase * (1.3 + count * .22)
    const segments = options.quality === 'low' || cast.wave ? 4 : 8
    const strands = motif === 'helix' || motif === 'spiral' || motif === 'crest' ? Math.min(count, 3) : count
    for (let index = 0; index < strands; index++) {
      const fraction = index / strands
      const angle = fraction * turn + rotation
      const random = noise(cast.seed + index)
      const across = Math.cos(angle) * radius
      const depth = Math.sin(angle) * radius
      const color = cast.spell === 'color' ? [0xff6066,0xffb84e,0xffe669,0x77ecaa,0x73cbff,0x8176ef,0xe89bf9][index] : palette[1]
      this.last.set(across, depth, 0).add(center)
      this.tip.set(across * .48, depth * .48, 0).add(center)
      switch (motif) {
        case 'wave': case 'halo': case 'crescent': case 'orbit': case 'link': case 'gate': {
          const gate = motif === 'gate'
          const wave = motif === 'wave'
          const arc = motif === 'crescent' || motif === 'orbit' || motif === 'halo'
          this.head.copy(center)
          if (gate || motif === 'link') this.head.x += (index % 2 ? 1 : -1) * radius * (gate ? .42 : .54)
          if (wave) this.head.y += size * (fraction - .5) * .65
          if (motif === 'orbit') this.head.y += depth * .63
          this.ring(this.head, radius * (wave ? .55 + fraction : 1), palette, alpha,
            !wave && motif !== 'halo', angle, arc ? .65 / count : gate ? .37 : 1, arc ? 5 : 12)
          continue
        }
        case 'helix': case 'spiral': case 'crest': case 'veil': case 'flame': {
          for (let step = 0; step <= segments; step++) {
            const portion = step / segments
            const flame = motif === 'flame'
            const path = angle + spin * portion * (flame ? 1.5 : 4.1)
            const span = radius * (flame ? 1 - portion * .86 : motif === 'veil' ? .8 : .48 + .52 * portion)
            const height = motif === 'crest' ? Math.sin(portion * Math.PI) : portion - .41
            const ice = cast.spell === 'frostburn' && index % 2 === 1
            this.tip.set(Math.cos(path) * span, height * radius * (ice ? -2 : 2), Math.sin(path) * span).add(center)
            if (step) this.shape(this.last, (flame ? .088 : .04) * (1.1 - .77 * portion),
              ice ? palettes.cold[2] : cast.spell === 'frostburn' ? 0x6875ff : palette[step === segments ? 2 : 1], alpha, this.tip)
            this.last.copy(this.tip)
          }
          continue
        }
        case 'web': case 'bind': case 'break': case 'sprout': {
          if (motif === 'sprout') this.last.y = center.y + Math.abs(depth) + time * size * .38
          this.next.copy(this.tip)
          this.next.x += (random - .5) * radius * .72
          this.next.z += depth * .45
          this.shape(this.last, .027, color, alpha, this.next)
          this.tip.copy(center)
          if (motif === 'web') {
            this.tip.x += Math.cos(angle + turn / count) * radius
            this.tip.y += Math.sin(angle + turn / count) * radius
          }
          if (motif === 'bind') this.tip.set(-across, depth * .82, radius * .46).add(center)
          if (motif === 'break') this.tip.copy(this.last).multiplyScalar(2).sub(this.next)
          this.last.copy(this.next)
          break
        }
        case 'pool': case 'cloud': {
          const low = cast.spell === 'fog' || motif === 'pool'
          this.tip.set(across, radius * (low ? -.64 + .28 * random : random) + (motif === 'pool' ? .32 * (1 - time) : 0), depth).add(center)
          this.shape(this.tip, motif === 'cloud' ? radius * .77 : .056 + .084 * random, color, alpha * (motif === 'cloud' ? .38 : .9))
          this.tip.y += .07
          this.shape(this.tip, .032, palette[2], alpha)
          continue
        }
        case 'cage': case 'ward': case 'hand': case 'rise': case 'threads': case 'seam': {
          const finger = motif === 'hand'
          const height = finger ? .44 + Math.sin(fraction * Math.PI) : motif === 'rise' ? .62 + random + time : .93
          this.last.set(finger ? (fraction - .5) * radius : across, -radius * .68, depth).add(center)
          this.tip.copy(this.last)
          this.tip.y += radius * height * 1.57
          if (motif === 'threads' || motif === 'seam') this.tip.x = center.x
          if (finger || motif === 'rise') this.tip.x += (random - .5) * radius * .43
          if (motif === 'ward' || motif === 'cage') {
            this.next.set(Math.cos(angle + turn / count) * radius, radius * .78, Math.sin(angle + turn / count) * radius).add(center)
            this.shape(this.tip, .026, palette[2], alpha, this.next)
          }
          break
        }
        case 'fan': this.last.set((fraction - .43) * radius * 2.4, radius * (.5 + Math.sin(fraction * Math.PI)), 0).add(center); this.tip.copy(center); break
        case 'runes': this.ring(this.last, .08, palette, alpha, true, angle, 1, 3 + index % 3); continue
        case 'ticks': this.tip.lerp(this.last, .58); break
        case 'rays': this.tip.copy(center); break
        case 'crystal': this.last.y += radius * .86; this.tip.z += depth; break
        case 'bolt': this.tip.y -= radius * .87; this.tip.x += spin * radius * .62; break
        case 'shards': this.last.y += radius * (random - .5) * 1.6; this.tip.z += depth; break
      }
      const thick = motif === 'crystal' || motif === 'shards' || motif === 'hand' || motif === 'bolt'
      this.shape(this.last, thick ? .085 : .034, color, alpha, this.tip)
      this.shape(this.last, .023, palette[2], alpha)
    }
    if (gathering) {
      this.core(center, .035 + .085 * phase, palette, alpha)
      this.illuminate(center, palette[1], phase * 1.25)
    }
  }

  private feedback(cast: SpellCast, phase: number) {
    const cues = cast.cues
    const fade = 1 - phase
    const radius = (.32 + .31 * Math.sqrt(phase)) * cast.size
    if (cast.result === 'immune') this.ring(this.to, radius, palettes.pierce, fade, true, Math.PI / 2, 1, 6)
    if (cast.result === 'absorb') {
      const palette = palettes[cast.visual]
      for (let index = 0; index < 6; index++) {
        const angle = index * turn / 6 + phase
        this.tip.set(Math.cos(angle) * fade, Math.sin(angle) * fade, 0).multiplyScalar(.69 * cast.size).add(this.to)
        this.shape(this.tip, .054, palette[1], fade, this.last.lerpVectors(this.tip,this.to,.36))
      }
      this.ring(this.to, .38 * fade, palette, fade, true, phase, 1, 8)
    }
    if (cast.result === 'resist') this.ring(this.to, radius, palettes.wind, fade, true, phase * 2, .72)
    if (cues?.includes('save')) {
      for (const side of [-1,1]) {
        this.last.set(side * radius * .54, radius * .07, 0).add(this.to)
        this.tip.set(0, radius * .58, 0).add(this.to)
        this.shape(this.last, .052, palettes.wind[2], fade, this.tip)
      }
    }
    if (cast.guard || cues?.includes('armor')) this.ring(this.to, radius * .85, palettes.blunt, fade, true, .4, .48, 3)
    if (cues?.includes('hunters-mark') || cues?.includes('precision')) this.sign(this.to, radius * (1.4 - phase), fade)
    if (cues?.includes('sneak-attack')) this.ring(this.to, radius, palettes.dusk, fade, true, 2.3 - phase * 3, .42)
    if (cues?.includes('bully')) this.ring(this.to, radius * 1.25, palettes.blunt, fade, false, phase, .72, 7)
    if (cues?.includes('breath')) {
      for (let plume = 1; plume <= 4; plume++) {
        this.head.lerpVectors(this.from, this.to, plume / 5)
        this.ring(this.head, plume * .09 * (1 + phase), palettes[cast.visual], fade, true, phase + plume, .58, 6)
      }
    }
    if (cues?.includes('condition') && !cast.spell) this.ring(this.to, radius, palettes.dusk, fade, true, phase, 1, 5)
    if (cues?.includes('feral-shift')) this.signature({...cast,spell:'polymorph'}, this.to, phase, false)
    if (cues?.includes('hex')) this.signature({...cast,spell:'doom'}, this.to, phase, false)
    if (cues?.includes('step-up')) this.signature({...cast,spell:'gust'}, this.to, phase, false)
    if (cues?.includes('revelator-lay-on-hands')) this.signature({...cast,spell:'bless'}, this.to, phase, false)
    if (cues?.includes('inspiration') || cues?.includes('resolve') || cues?.includes('valor')) {
      const beats = cues.includes('resolve') ? 2 : cues.includes('valor') ? 3 : 1
      for (let beat = 0; beat < beats; beat++) {
        this.head.copy(this.to)
        this.head.y += beat * .13
        this.ring(this.head, radius, beats === 1 ? palettes.grove : beats === 2 ? palettes.wind : palettes.dawn,
          fade, beats === 3, phase * 4 + beat, .78, beats === 2 ? 6 : 13)
      }
    }
    if (cues?.includes('cleanse') || cast.heal) {
      this.head.copy(this.to)
      this.head.y += phase * .8
      const bands = cast.heal ? Math.min(3, 1 + Math.floor(Math.sqrt(cast.heal) / 2)) : 1
      for (let index = 0; index < bands; index++) {
        this.ring(this.head, radius * .76, cast.heal ? palettes.grove : palettes.wind, fade, false, phase * 6 + index, .7, 14)
        this.head.y += .14
      }
      if (cues?.includes('cleanse')) {
        for (let index = 0; index < 5; index++) {
          this.tip.copy(this.to)
          this.tip.x += (index - 2) * radius * .39
          this.tip.y += phase * .83 + (index % 2) * .18
          this.last.copy(this.tip)
          this.last.y -= .23 * fade
          this.shape(this.last, .044, palettes.wind[2], fade, this.tip)
        }
      }
      if (cast.heal) {
        this.head.x += Math.min(.46, cast.size * .28)
        this.head.y += .16
        for (const width of [.065,.036]) {
          const color = width > .05 ? palettes.grove[0] : 0xf4ffdc
          for (const vertical of [false,true]) {
            this.last.set(vertical ? 0 : -.14, vertical ? -.18 : 0, 0).add(this.head)
            this.tip.set(vertical ? 0 : .14, vertical ? .18 : 0, 0).add(this.head)
            this.shape(this.last, width, color, Math.min(1, fade * 1.6), this.tip)
          }
        }
      }
    }
    if (cues?.includes('defeat') || cues?.includes('down')) {
      this.head.copy(this.to)
      this.head.y -= phase * .46
      this.ring(this.head, radius, cues.includes('defeat') ? palettes.dusk : palettes.blunt, fade, false, 0, 1, cues.includes('defeat') ? 8 : 3)
      if (cues.includes('defeat')) for (let index = 0; index < 8; index++) {
        const angle = index * turn / 8
        this.tip.set(Math.cos(angle) * radius * .82, Math.sin(angle) * radius * .55, 0).add(this.head)
        this.last.copy(this.tip)
        this.last.y += .22 * fade
        this.shape(this.last, .053, index % 2 ? palettes.dusk[2] : palettes.dusk[0], fade, this.tip)
      }
    }
    if (cast.result === 'weak' || cues?.includes('flank')) {
      for (const side of [-1, 1]) {
        this.head.copy(this.to)
        this.head.x += side * radius * phase
        this.ring(this.head, radius, palettes.slash, fade, true, side > 0 ? -.94 : 2.2, .3, 2)
      }
    }
    if (cast.critical) for (let index = 0; index < 8; index++) {
      const angle = index * Math.PI / 4
      const reach = radius * (index % 2 ? .81 : 1.52)
      this.tip.set(Math.cos(angle) * reach, Math.sin(angle) * reach, 0).add(this.to)
      this.shape(this.to, .042, palettes.dawn[index % 2 + 1], fade, this.tip)
    }
  }

  draw(scene: BattlefieldScene, cast: SpellCast, age: number) {
    if (this.mesh.count >= capacity) return
    if (cast.wave && age < cast.delay) return
    socket(scene, cast.source, cast.sourceFoot, this.from)
    socket(scene, cast.target, cast.foot, this.to)
    const palette = palettes[cast.visual]
    const wind = (scene.atmosphere?.wind ?? 0) / 100
    const phase = cast.reduced ? .37 : (age - cast.delay) / cast.duration
    if (cast.spell === 'raise') this.from.copy(this.to)
    if (age < cast.release) {
      if (cast.lead && cast.method === 'imbue') {
        if (cast.cues?.includes('magus-arcane-surge')) {
          this.ring(this.from, .32, palettes.wind, .94, true, age * .012, .78, 5)
          this.ring(this.from, .23, palettes.dawn, .9, true, -age * .009, .65, 5)
        }
        this.last.copy(this.from)
        this.last.y += .57
        this.last.x += Math.sign(this.to.x - this.from.x) * .43
        this.shape(this.from, .095, palette[1], .88, this.last)
        this.core(this.from, .11, palette, 1)
      } else if (cast.lead && cast.cues?.includes('sneak-attack')) {
        const pull = 1 - age / cast.release
        this.head.copy(this.from)
        this.head.y -= .24
        this.head.z -= .19
        this.ring(this.head, .31 + .26 * pull, palettes.dusk, .93, true, 3.4 + pull, .42)
        for (let index = 0; index < 7; index++) {
          this.tip.set(Math.cos(index) * .53 * pull, noise(index) * .51, Math.sin(index) * .34).add(this.head)
          this.shape(this.tip, .061, palettes.dusk[0], .91)
        }
      } else if (cast.lead && cast.spell) {
        this.signature(cast, this.from, age / cast.release, true)
        if (cast.cues?.includes('tap')) this.ring(this.from, .28, palettes.slash, .8, true, age * .01, .7, 5)
        if (cast.cues?.includes('sorcerer-quickening')) this.ring(this.from, .23 + .14 * Math.sin(age * .048), palettes.wind, .94, true, age * .015, .65, 9)
      } else if (cast.lead && cast.gesture === 'cast') this.charge(cast, age / cast.release, palette)
      return
    }
    if (cast.result === 'miss') {
      if (phase < 0) return
      this.head.copy(cast.spell && !cast.wave ? this.from : this.to)
      if (cast.spell) {
        this.ring(this.head, .37 * (1 - phase), palette, 1 - phase, true, phase * 2, .62, 8)
      } else {
        const side = this.to.x >= this.from.x ? 1 : -1
        this.head.x += side * Math.min(.83, cast.size * .48)
        this.head.y += .24 * phase
        for (const offset of [0,.12]) {
          this.last.copy(this.head)
          this.last.y += offset
          this.tip.copy(this.last)
          this.tip.x -= side * .27
          this.tip.y -= .15
          this.shape(this.last, .043, palettes.wind[2], 1 - phase, this.tip)
        }
      }
      return
    }
    if (cast.field) return this.area(scene, cast, cast.field, cast.reduced ? 320 : age - cast.release)
    const travel = cast.delay - cast.release
    if (cast.method === 'imbue' && phase < 0) {
      this.head.lerpVectors(this.from, this.to, (age - cast.release) / travel)
      this.core(this.head, .115, palette, 1)
      return
    }
    if (!cast.reduced && cast.visual === 'zap' && travel && !cast.wave && phase < .53) {
      this.arc(cast, Math.min(1, (age - cast.release) / travel), age, Math.min(1, (1 - phase / .53) * 1.6))
    } else if (phase < 0 && travel > 0 && (cast.spell || cast.physical)) this.flight(cast, (age - cast.release) / travel, age, wind)
    if (phase < 0) return

    const blocked = cast.result === 'immune' || cast.result === 'absorb'
    this.feedback(cast, phase)
    if (cast.drain === 'return') {
      this.head.lerpVectors(this.to, this.from, phase)
      this.head.y += .52 * Math.sin(phase * Math.PI)
      this.core(this.head, .079, palettes.grove, 1 - phase * phase)
    }
    if (cast.spell && !blocked && cast.mode !== 'damage' && !['cure','hymn'].includes(cast.spell) &&
        (!['zap','burn','frostburn','fear','charm','apoplex','confuse','color'].includes(cast.spell) || cast.cues?.includes('condition'))) {
      this.signature(cast, this.to, phase, false)
    }
    if (blocked || cast.heal || cast.result === 'contact') return
    const scale = Math.min(cast.size, cast.crowded ? .73 : 1.12) * (cast.result === 'resist' ? .67 : cast.critical || cast.result === 'weak' ? 1.28 : 1)
    const fade = 1 - phase
    if (cast.method === 'touch') this.ring(this.to, .15 + phase * .56, palette, fade, true)
    if (cast.method === 'imbue') this.ring(this.to, .52, palette, fade, true, phase * 3, .41)
    if (cast.wave || !['burn','zap','missile'].includes(cast.visual)) {
      this.head.copy(this.to)
      if (cast.visual === 'cold' || cast.visual === 'pierce' || cast.visual === 'acid') {
        const lift = elevationY(scene, cast.target.x, cast.foot / scene.pitch)
        this.head.y = lift + .065
        this.head.z = (cast.foot + lift * Math.sqrt(1 - scene.pitch ** 2)) / scene.pitch
      }
      this.strike(cast.visual, cast.seed, phase, cast.wave ? scale * .54 : scale, !!cast.wave)
      this.illuminate(this.head, palette[1], fade * 2.5)
      return
    }
    if (cast.visual === 'burn') {
      this.explosion(scene, cast, scale, phase, wind)
      return
    }
    const radius = .19 * scale * (.5 + Math.sin(phase * Math.PI)) * fade
    this.core(this.to, radius, palette, fade)
    this.illuminate(this.to, palette[0], 4 * fade * fade)
    const count = options.quality === 'low' ? 12 : 26
    for (let index = 0; index < count; index++) {
      const seed = index + cast.seed
      const angle = index * 2.4
      const rise = noise(seed) * 2 - 1
      const speed = (.3 + .58 * noise(-seed)) * scale
      const span = speed * Math.sqrt(phase) * Math.sqrt(1 - rise * rise)
      this.tip.set(Math.cos(angle) * span, speed * rise * phase, Math.sin(angle) * span)
      this.next.copy(this.tip).multiplyScalar(.73).add(this.to)
      this.tip.add(this.to)
      const color = palette[index % 3]
      this.shape(this.next, .034 * scale * fade, color, Math.min(1, fade * 2), this.tip)
    }
  }

  finish(light: THREE.PointLight) {
    const count = this.mesh.count
    this.mesh.visible = count > 0
    if (!count) return
    for (const attribute of [this.mesh.instanceMatrix, this.colors]) {
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0, count * attribute.itemSize)
      attribute.needsUpdate = true
    }
    if (this.strength) {
      light.position.copy(this.glow)
      light.color.setHex(this.color)
      light.intensity = this.strength
      light.distance = 4
    }
  }

  destroy() {
    this.mesh.removeFromParent()
    this.mesh.dispose()
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}