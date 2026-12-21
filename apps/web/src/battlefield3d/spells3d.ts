import * as THREE from 'three'
import type { SpellCast, StateMark } from '../battlefield/effects'
import { palettes, signatures } from '../battlefield/spellcraft'
import type { BattlefieldScene } from '../battlefield/scene'
import { options } from '../battlefield/view-options'
import { elevationY, plateLean } from './terrain3d'
import { SpellMotifs } from './spell-motifs'

const capacity = 2048
const turn = Math.PI * 2
const axis = new THREE.Vector3(0, 1, 0)
const fiery = (element: SpellCast['visual']) => element === 'burn' || element === 'frostfire'
function elementalWall() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: {
      base: {value:new THREE.Color()}, glow: {value:new THREE.Color()}, hot: {value:new THREE.Color()},
      span: {value:1}, time: {value:0}, opacity: {value:1}, element: {value:0},
    },
    vertexShader: `
      uniform float span, time, element;
      varying vec3 surface;
      void main() {
        float along = (position.x + .5) * span;
        float height = position.y + .5;
        float crest = .86 + .05 * sin(along * 6. + time) + .04 * cos(along * 12. - time);
        if (element == 1.) crest = .58 + .39 * pow(abs(sin(along * 4. + sin(along * 9. - time))), 3.) + .15 * sin(along*13. + time);
        if (element == 2.) crest += .22 * abs(fract(along * 2.7) * 2. - 1.);
        if (element == 3.) crest = .94;
        if (element == 4.) crest = .48 + .13 * sin(along * 4. + time * 2.) + .07 * sin(along * 8. - time);
        if (element >= 5.) crest = .45 + .37 * fract(sin(floor(along*3.3)) * 417.);
        surface = vec3(along, height, position.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, height * crest, position.z, 1.);
      }`,
    fragmentShader: `
      uniform vec3 base, glow, hot;
      uniform float time, element, opacity;
      varying vec3 surface;
      float hash(vec2 cell) {
        return fract(sin(dot(cell, vec2(41.71, 83.13))) * 4185.13);
      }
      float turbulenceAt(vec2 point) {
        vec2 cell = floor(point);
        vec2 weight = smoothstep(vec2(0.), vec2(1.), fract(point));
        return mix(mix(hash(cell), hash(cell + vec2(1.,0.)), weight.x),
          mix(hash(cell + vec2(0.,1.)), hash(cell + 1.), weight.x), weight.y);
      }
      void main() {
        float along = surface.x;
        float height = surface.y;
        float edge = abs(surface.z) * 2.;
        vec2 flow = vec2(along * 4., height * 2.6 - time);
        float swirl = turbulenceAt(flow + turbulenceAt(flow * 1.6));
        float strand = turbulenceAt(flow * vec2(2.9,1.) + swirl * 2.);
        float strength = .87 - height * .78 + .6 * (swirl - .5) + .34 * (strand - .5);
        float light = 1. - smoothstep(.0, .115, height);
        if (element >= 5.) {
          vec2 rock = vec2(along * 3.3, height * 3. + swirl * .42);
          rock.x += floor(rock.y) * .47 + strand * .18;
          float facet = hash(floor(rock));
          float seams = smoothstep(.41,.5,max(abs(fract(rock.x)-.5),abs(fract(rock.y)-.5)));
          strength = .18 + .62 * facet + .12 * fract(rock.y);
          if (element == 5.) {
            strength = .08 * facet + seams * .87;
            light = seams * (.3 + .42 * swirl);
          } else {
            strength *= 1. - seams;
            light = .21 * step(.82,fract(rock.y));
          }
        } else if (element == 4.) {
          strength = .25 + .51 * swirl + .27 * height;
          light = smoothstep(.68,.99,height + .21 * strand) + .14 * sin(height * 16. + time);
        } else if (element == 3.) {
          vec2 grid = vec2(along, height * 1.44) * 2.5;
          vec2 repeatSize = vec2(1., 1.732);
          vec2 first = mod(grid,repeatSize) - repeatSize * .5;
          vec2 second = mod(grid + repeatSize * .5,repeatSize) - repeatSize * .5;
          vec2 cell = abs(dot(first,first) < dot(second,second) ? first : second);
          float border = max(cell.x,dot(cell,vec2(.5,.866)));
          strength = .14 + .42 * swirl;
          light += .58 * smoothstep(.45,.5,border) + .36 * pow(abs(sin(height * 4. - time)),12.);
        } else if (element == 2.) {
          vec2 bevel = vec2(along * 2.7 + height * .6, height * 2. - along * .8);
          vec2 facet = abs(fract(bevel) - .5);
          strength = .24 + .42 * hash(floor(bevel)) + .4 * facet.x;
          light += smoothstep(.44,.5,max(facet.x,facet.y)) * .7;
        } else if (element == 1.) {
          strength += .19 * sin(along * 14. + swirl * 6. + height * 4.);
          light += smoothstep(.81,1.1,strength);
        }
        if (element < 5.) light += smoothstep(.94,1.,height) * (.35 + .5 * edge);
        vec3 ink = mix(base,glow,clamp(strength,0.,1.));
        float alpha = .54 + .32 * strength + .25 * light;
        if (element == 1.) alpha *= 1. - smoothstep(.52,1.,height + .36 * (strand-.5));
        float contact = smoothstep(0.,.11,height + .05 * swirl);
        gl_FragColor = vec4(mix(ink,hot,clamp(light,0.,1.)),opacity * clamp(alpha,0.,1.) * contact);
      }`,
  })
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1,1,1,128,1,1),material)
  wall.renderOrder = 199998
  wall.frustumCulled = false
  wall.raycast = () => {}
  return wall
}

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
  private walls: ReturnType<typeof elementalWall>[] = []
  private crags = new THREE.InstancedMesh(new THREE.CylinderGeometry(.78,1,1,6,1),
    new THREE.MeshStandardMaterial({flatShading:true,roughness:1,emissive:0x382c27,vertexColors:true}),192)
  private slab = new THREE.Object3D()
  private stoneColor = new THREE.Color()
  private wallCount = 0
  private transform = new THREE.Matrix4()
  private midpoint = new THREE.Vector3()
  private orientation = new THREE.Quaternion()
  private dimensions = new THREE.Vector3()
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
  private bed = new THREE.Vector3()
  private floorLayer?:number
  private flatStart=new THREE.Vector3()
  private flatEnd=new THREE.Vector3()
  private motifs = new SpellMotifs()
  private paint = this.shape.bind(this)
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
    this.crags.count = 0
    this.crags.frustumCulled = false
    this.crags.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    const normals=this.crags.geometry.getAttribute('normal')
    const strata=new THREE.BufferAttribute(new Float32Array(normals.count*3),3)
    for(let vertex=0;vertex<normals.count;vertex++) {
      const top=normals.getY(vertex)>.8
      const side=.72+.31*normals.getX(vertex)
      strata.setXYZ(vertex,top?2.5:side,top?2.65:side,top?3.15:side)
    }
    this.crags.geometry.setAttribute('color',strata)
    this.mesh.add(this.crags)
  }

  begin() {
    for (let index=0; index<this.wallCount; index++) this.walls[index].visible = false
    this.crags.count = 0
    this.wallCount = 0
    this.mesh.count = 0
    this.strength = 0
  }

  private shape(at: THREE.Vector3, width: number, color: number, alpha: number, end?: THREE.Vector3) {
    if (this.mesh.count >= capacity || width < .001 || alpha <= 0 || !Number.isFinite(at.x + at.y + at.z + width + alpha)) return
    if(this.floorLayer!==undefined) {
      const level=this.floorLayer
      at=this.flatStart.set(at.x,level+(at.y-level)*.19,at.z)
      if(end) end=this.flatEnd.set(end.x,level+(end.y-level)*.19,end.z)
      width=Math.min(width,.17)
    }
    const transform = this.transform
    if (end) {
      this.direction.subVectors(end, at)
      const length = this.direction.length()
      if (length < .001 || !Number.isFinite(length)) return
      this.midpoint.lerpVectors(at, end, .5)
      this.orientation.setFromUnitVectors(axis, this.direction.multiplyScalar(1 / length))
      this.dimensions.set(width, length * .58 + width * .4, width)
      transform.compose(this.midpoint, this.orientation, this.dimensions)
    } else {
      transform.makeScale(width, width, width).setPosition(at)
    }
    const index = this.mesh.count++
    this.mesh.setMatrixAt(index, transform)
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
    if(cast.spell==='hymn' || cast.spell==='cure') {
      this.bed.lerpVectors(this.from,this.to,progress)
      this.bed.y+=.24*Math.sin(progress*Math.PI)-.16
      this.motif(cast,this.bed,.36+.18*progress,.62)
      this.illuminate(this.bed,palettes[cast.visual][1],1.1)
      return
    }
    if (cast.visual==='water' || cast.visual==='earth') {
      const water=cast.visual==='water'
      for(let part=0;part<=(water?22:4);part++) {
        const tail=part/(water?22:4)
        const travel=Math.max(0,progress-tail*(water?.65:.27))
        const arc=Math.sin(travel*Math.PI)
        this.next.lerpVectors(this.from,this.to,travel)
        this.next.y+=arc*(water?.72+.37*Math.cos(travel*7):1.15)
        this.next.z+=water?arc*.81*Math.sin(travel*7):.11*tail
        if (water && part) this.foam(this.last,this.next,.17*(1-tail*.9),1-tail*.65)
        if (!water) this.stone(this.next,.26*(1-tail*.85),.46*(1-tail*.82),cast.seed+part,travel*5)
        this.last.copy(this.next)
      }
      this.shape(this.last,.065,palettes[cast.visual][1],.8)
      return
    }
    const fire = fiery(cast.visual)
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
    const [red, orange, gold] = palettes[cast.visual]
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
    this.core(this.head, radius * .72, palettes[cast.visual], fade * .82)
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
    if (fiery(visual)) {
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

  private motif(cast:SpellCast, center:THREE.Vector3, phase:number, size:number) {
    const compact = options.quality==='low' || cast.crowded || cast.reduced
    const visible=this.motifs.draw(cast,center,this.from,phase,size,!!compact,this.paint)
    if(visible && !cast.reduced) this.illuminate(center,palettes[cast.visual][1],1.46*Math.sin(Math.PI*phase))
    return visible
  }

  private stone(at:THREE.Vector3, radius:number, height:number, seed:number, tilt:number) {
    if(this.crags.count>=this.crags.instanceMatrix.count || height<.008) return
    this.slab.position.copy(at)
    if(this.floorLayer!==undefined) {
      this.slab.position.y=this.floorLayer+(at.y-this.floorLayer)*.19
      height*=.19
      radius*=.62
    }
    this.slab.rotation.set(tilt,seed,tilt*.64)
    this.slab.scale.set(radius,height,radius*(.61+.46*noise(seed)))
    this.slab.updateMatrix()
    const index=this.crags.count++
    this.crags.setMatrixAt(index,this.slab.matrix)
    this.stoneColor.setHex(0xa5a1a4).lerp(this.colorStoneTop,noise(seed+22)*.74).multiplyScalar(1.43)
    this.crags.setColorAt(index,this.stoneColor)
  }

  private colorStoneTop = new THREE.Color(0xe1b989)

  private foam(start:THREE.Vector3,end:THREE.Vector3,size:number,alpha:number) {
    this.shape(start,size,0x12547c,alpha*.9,end)
    this.branch.copy(start).y+=size*.39
    this.fork.copy(end).y+=size*.39
    this.shape(this.branch,size*.76,0x25becb,alpha,this.fork)
    this.branch.y+=size*.58
    this.fork.y+=size*.58
    this.shape(this.branch,size*.25,0xd9fffb,alpha,this.fork)
  }

  private surface(cast: SpellCast, center: THREE.Vector3, phase: number, reach: number, width=reach, heading=0) {
    const material = cast.visual
    const magma = material === 'magma', rock = material === 'earth', water = material === 'water'
    const flame = fiery(material), cloud = material === 'mist' || material === 'miasma' || material === 'abyss'
    const slime = cast.spell === 'goop'
    const root = material === 'root'
    if (!magma && !rock && !water && !flame && !cloud && !slime && !root) return false
    const palette = palettes[material]
    const low = options.quality === 'low' || cast.crowded || cast.reduced
    const alpha = THREE.MathUtils.smoothstep(phase,0,.13) * (1-THREE.MathUtils.smoothstep(phase,.58,1))
    const open = 1 - Math.max(0,1-phase*2.1)**3
    const directed = cast.field?.shape==='cone' || cast.field?.shape==='line'
    const cone = cast.field?.shape==='cone'
    const alongX=Math.cos(heading), alongZ=Math.sin(heading)
    const place=(out: THREE.Vector3, distance:number, side:number, height:number)=>{
      const along = distance * reach
      const across = side * width * (cone ? distance : 1)
      return out.set(alongX*along-alongZ*across,height,alongZ*along+alongX*across).add(center)
    }
    const small=cast.crowded || (cast.field?.tiles.length ?? 0)>3 && !directed && cast.field?.shape==='cube'
    if(material==='miasma') {
      for(let index=0; index<(small?5:14); index++) {
        const angle=index*2.4+phase*2
        const age=(noise(index+cast.seed)+phase*.94)%1
        const distance=.84+.46*age
        place(this.head,directed?noise(index+2):distance*Math.cos(angle),Math.sin(angle)*distance,.18+age*1.24)
        const size=.077+.061*Math.sin(age*Math.PI)
        this.shape(this.head,size,0x294325,alpha)
        this.head.y+=size*.46
        this.shape(this.head,size*.74,0xd1fa59,alpha)
        this.head.y+=size*.26
        this.shape(this.head,size*.35,0xf5ffbc,alpha)
      }
    }
    if (water) {
      const streams=small?1:cone?3:directed?1:2
      const steps=small?9:low?14:32
      for(let stream=0;stream<streams;stream++) {
        for(let step=0;step<=steps;step++) {
          const progress=step/steps
          const angle=phase*5.8+progress*4.4+stream*Math.PI
          const radius=(.42+.52*progress)*open
          const crest=Math.sin(progress*Math.PI)**1.4
          const up=directed && !cone?1.28+.23*Math.sin(angle*2):
            (.12+crest*(.84+.34*Math.sin(angle+stream)))*Math.min(1.38,.59+width*.55)*alpha
          if(directed) place(this.next,progress*open,(cone?(stream-1)*.72:0)+.24*Math.sin(angle*2),up)
          else place(this.next,Math.cos(angle)*radius,Math.sin(angle)*radius,up*(1-.58*Math.max(0,Math.sin(angle))))
          const size=(.035+.17*crest)*Math.min(1.55,.64+width*.62)
          if(step) this.foam(this.last,this.next,size,alpha)
          if(!low && step%3===1) {
            this.tip.copy(this.next)
            this.tip.y+=size*(1.4+noise(step)*1.9)
            this.tip.x+=size*Math.sin(angle)*1.7
            this.shape(this.tip,size*.26,palette[2],alpha)
          }
          this.last.copy(this.next)
        }
      }
    }
    if (rock) {
      const total=small?3:directed?Math.min(32,Math.ceil(reach*(cone?4:2))):Math.min(18,Math.ceil(reach*6)+2)
      for(let index=0;index<total;index++) {
        const seed=cast.seed+index*17
        const angle=index*2.4+cast.seed
        const distance=(index+.5)/total
        const out=directed?distance:.6+.23*noise(seed)
        const growth=THREE.MathUtils.smoothstep(phase,.19*distance,.19*distance+.23)
        const lift=growth*(1-THREE.MathUtils.smoothstep(phase,.62,1))
        const radius=Math.min(.55,.11+.27*width)*(.79+noise(seed+2)*.46)
        const height=(.58+1.1*noise(seed+3))*lift*(directed?(cone?.82:1.09):.89-.42*Math.max(0,Math.sin(angle)))
        place(this.head,directed?distance:Math.cos(angle)*out,directed?(cone?noise(seed)*1.7-.85:0):Math.sin(angle)*out,.035)
        this.shape(this.head,radius*1.08,0x2c1e21,alpha*.68)
        this.head.y+=height*.43
        this.stone(this.head,radius,height,seed,.32*(noise(seed+5)-.5))
        this.tip.copy(this.head)
        this.tip.y+=height*.6+.42*Math.sin(Math.PI*phase)
        this.tip.x+=radius*Math.cos(angle)
        this.stone(this.tip,radius*.29*lift,.21*lift,seed+1,phase*6)
      }
    }
    const count = rock||water ? (small?3:12) : Math.min(low?32:105, Math.ceil(20 + reach*width*16))
    const scale = Math.min(1.5,.68 + .36 * width)
    for(let index=0;index<count;index++) {
      const seed=cast.seed+index*31
      const angle=index*2.4+noise(cast.seed)
      const distance=Math.sqrt((index+.5)/count)
      const depth=directed ? (cone ? distance*open : distance) : Math.cos(angle)*distance*open
      const side=directed ? (noise(seed+8)*2-1) : Math.sin(angle)*distance*open
      const age=(noise(seed)+phase*1.38)%1
      const size=(.12+.19*noise(seed+2))*scale
      place(this.head,depth,side,.015)
      const front=!directed && Math.abs(this.head.x-center.x)<.38
      if(rock) {
        this.head.y+=age*.38
        this.shape(this.head,size*.76,0xbb9670,alpha*.25*(1-age))
        continue
      }
      if (cloud) {
        this.head.y += .065+age*(front?.13:.44)
        this.head.x += .16*Math.sin(seed+phase*6)
        this.shape(this.head,size*(front?1.04:1.56),palette[index%2],alpha*(.14+.26*Math.sin(Math.PI*age)))
        if (material==='miasma' && index%3===0) {
          this.head.y+=age*.36
          this.shape(this.head,.063,palette[0],alpha)
          this.head.y+=.027
          this.shape(this.head,.032,palette[2],alpha)
        }
        continue
      }
      if (flame) {
        const height=(.45+.91*noise(seed+4))*(1-age*.62)*open*(front?.56:1)
        this.last.copy(this.head)
        const steps=low?3:5
        for(let step=1;step<=steps;step++) {
          const up=step/steps
          this.tip.copy(this.head)
          this.tip.y+=height*up
          this.tip.x+=.16*up*Math.sin(seed+phase*12+up*4)
          this.tip.z+=.075*up*Math.cos(seed+up*3)
          const radius=size*(1.04-up*.93)*(1-age*.46)
          this.shape(this.last,radius,palette[0],alpha*.85,this.tip)
          this.shape(this.last,radius*.64,palette[1],alpha,this.tip)
          if(up<.56) this.shape(this.last,radius*.29,palette[2],alpha,this.tip)
          this.last.copy(this.tip)
        }
        continue
      }
      if (root) {
        this.tip.copy(this.head)
        this.tip.y+=open*(.24+.71*noise(seed+3))*(front?.46:1)
        this.tip.x+=.14*Math.sin(seed+phase*3)
        this.shape(this.head,.055,palette[0],alpha,this.tip)
        this.next.copy(this.tip)
        this.next.x+=index%2?.16:-.16
        this.next.y+=.11
        this.shape(this.tip,.075,palette[1],alpha,this.next)
        continue
      }
      if (water || slime) {
        this.next.copy(this.head)
        this.next.x+=size*Math.cos(angle+1.57)
        this.next.z+=size*Math.sin(angle+1.57)
        this.next.y+=water?.05*Math.sin(seed+phase*14):0
        this.shape(this.head,size*.84,palette[0],alpha*.55,this.next)
        this.head.y+=.045
        this.shape(this.head,size*.48,palette[1],alpha*.64,this.next)
        this.tip.copy(this.head)
        this.tip.y+=(water?.62:.22)*Math.sin(age*Math.PI)*distance
        this.tip.x+=age*.12
        this.shape(this.tip,slime?.088:.043,palette[2],alpha*(1-age))
        continue
      }
      const lift = open * (.09 + noise(seed+1) * (rock?.62:.17))
      this.next.copy(this.head)
      this.next.y+=lift
      this.next.x+=.13*Math.cos(angle)
      this.shape(this.head,size*1.15,0x271b22,.65*alpha,this.next)
      this.shape(this.head,size,palette[0],alpha,this.next)
      this.tip.copy(this.next)
      this.tip.x+=size*Math.cos(angle)
      this.tip.z+=size*Math.sin(angle)
      this.shape(this.next,rock?size*.56:.055,palette[1],alpha,this.tip)
      if (magma) {
        this.shape(this.next,.023,palette[2],alpha,this.tip)
        this.next.y+=.92*Math.sin(age*Math.PI)*noise(seed+8)
        this.shape(this.next,size*.21,palette[1],alpha*(1-age))
      }
    }
    if (!directed && water && !small) {
      for(let ring=0;ring<3;ring++) {
        const progress=(phase+ring/3)%1
        const radius=reach*(1-(1-progress)**2)
        for(let step=0;step<=32;step++) {
          const angle=step*turn/32+ring*2.1
          const wave=1+.06*Math.sin(5*angle+phase*6)
          this.next.set(radius*Math.cos(angle)*wave,.08+.14*Math.sin(progress*Math.PI),radius*Math.sin(angle)*wave).add(center)
          if(step && step<30) {
            this.shape(this.last,.105*(1-progress),palette[0],alpha,this.next)
            this.shape(this.last,.042*(1-progress),palette[2],alpha,this.next)
          }
          this.last.copy(this.next)
        }
      }
    }
    if (!directed && (rock || magma) && !small) {
      for(let fissure=0;fissure<9;fissure++) {
        const angle=fissure*2.4+cast.seed
        this.last.copy(center)
        this.last.y+=.24
        for(let part=1;part<=6;part++) {
          const path=angle+.32*noise(part+fissure*7)
          const radius=reach*part*open/6
          this.next.set(Math.cos(path)*radius,.24+.09*noise(part+angle),Math.sin(path)*radius).add(center)
          this.shape(this.last,.091*(1-part/8),palette[0],alpha,this.next)
          if(magma) this.shape(this.last,.048*(1-part/8),palette[phase<.5?2:1],alpha,this.next)
          this.last.copy(this.next)
        }
      }
    }
    if (magma || flame) this.illuminate(center,palette[1],2*alpha)
    return true
  }

  private torrent(cast: SpellCast, field: NonNullable<SpellCast['field']>, phase: number, wind: number) {
    const fire = fiery(cast.visual), ice = cast.visual === 'cold', lightning = cast.visual === 'zap'
    const palette = palettes[cast.visual]
    const low = options.quality === 'low'
    const reach = 1 - (1 - Math.min(1, phase / .74)) ** 1.45
    const tail = THREE.MathUtils.smoothstep(phase, .57, 1)
    const power = (.12 + .88 * THREE.MathUtils.smoothstep(phase, 0, .43)) * (1 - tail)
    const alongX = Math.cos(field.heading), alongZ = Math.sin(field.heading)
    const length = field.extent + .18
    const breadth = field.halfWidth
    const size = Math.min(1.55, .48 + length * .115) * Math.sqrt(power)
    const time = cast.reduced ? 0 : phase
    const point = (out: THREE.Vector3, depth: number, side: number, lift: number) => {
      out.lerpVectors(this.from, this.to, depth)
      out.x += depth * (alongX * length - alongZ * side * breadth + wind * depth * .32)
      out.z += depth * (alongZ * length + alongX * side * breadth)
      out.y += depth * (.42 + lift * size)
    }
    const jets = low ? 26 : 62
    for (let index = 0; index < jets; index++) {
      const seed = cast.seed + 37 * index
      const lane = noise(seed) * 2 - 1
      const edge = Math.abs(lane)
      const pulse = Math.sin(time * 18 + seed)
      const stop = reach * (.72 + .24 * noise(seed + 1) + .05 * pulse)
      const start = stop * (tail + (1 - tail) * .36 * noise(seed + 2))
      const width = size * (.12 + .22 * noise(seed + 3)) * (1 - edge * .31)
      const lift = noise(-seed) * .76 - .35
      const curl = Math.sin(seed + time * 13) * .21
      point(this.last, start, lane * .62, lift)
      point(this.head, start + (stop - start) * .61, lane + curl, lift + pulse * .29)
      point(this.next, stop, lane - curl * .52, lift + (fire ? noise(seed + 4) * .78 : .08))
      const shade = cast.visual === 'burn' && edge > .78 ? 0xad2611 : palette[0]
      this.shape(this.last, width * 1.62, shade, power * (lightning ? .16 : .46), this.head)
      this.shape(this.head, width * 1.23, shade, power * (lightning ? .18 : .62), this.next)
      if (lightning) continue
      this.shape(this.last, width * .78, palette[1], .85 * power, this.head)
      this.shape(this.head, width * .59, palette[1], .72 * power, this.next)
      if (fire) {
        this.tip.copy(this.next)
        this.tip.y += (.22 + .72 * noise(seed + 5)) * size
        this.tip.x += (curl + wind * .15) * 1.8
        this.shape(this.next, width * .65, palette[0], .91 * power, this.tip)
      }
    }
    const forks = low ? 6 : 13
    for (let index = 0; index < forks; index++) {
      const seed = cast.seed + index * 79
      const lane = (noise(seed + 7) * 2 - 1) * (lightning ? 1 : .64)
      const end = reach * (.56 + noise(seed + 11) * .44)
      point(this.last, tail * end, lane, 0)
      const parts = lightning ? 9 : 4
      for (let part = 1; part <= parts; part++) {
        const offset = seed + part * 13
        const depth = end * (tail + (1 - tail) * part / parts)
        const jag = lightning ? (noise(offset + Math.floor(time * 17)) - .5) * .36 : Math.sin(offset + time * 15) * .096
        point(this.next, depth, lane + jag, .31 + jag * 2)
        const width = size * (1.22 - part / parts)
        if (lightning) {
          this.bolt(this.last, this.next, .065 * width, power)
          if (part > 3 && noise(offset) > .56) {
            point(this.fork, Math.min(reach, depth + .16), lane - jag * 2, noise(-offset))
            this.bolt(this.next, this.fork, .021 * width, power)
          }
        } else {
          this.shape(this.last, .23 * width, palette[1], .91 * power, this.next)
          this.shape(this.last, .12 * width, palette[2], power, this.next)
          this.shape(this.last, .043 * width, 0xffffff, power, this.next)
        }
        this.last.copy(this.next)
      }
    }
    const fragments = low ? 46 : 135
    for (let index = 0; index < fragments; index++) {
      const seed = cast.seed + index * 53
      const age = (noise(seed) + time * (1.4 + noise(seed + 1))) % 1
      const depth = reach * (.17 + .83 * age)
      const lane = (noise(-seed) - .5) * 2.17 + Math.sin(seed + time * 16) * .13
      const lift = noise(seed + 2) * (fire ? 1.76 : 1.16) - .34
      const alpha = power * Math.sin(Math.PI * age) ** .44
      const width = (.012 + noise(seed + 3) ** 3 * (ice ? .096 : .057)) * size
      point(this.tip, depth, lane, lift)
      point(this.branch, depth * (ice ? .65 : .86), lane + Math.cos(seed) * .09, lift - Math.sin(seed) * .27)
      const debris = index % 7 === 0
      this.shape(this.branch, width, debris ? 0x382e32 : palette[2], alpha, this.tip)
      if (!debris && ice) {
        this.branch.y -= width
        this.shape(this.branch, width * .65, palette[0], alpha, this.tip)
      } else if (!debris) this.shape(this.tip, width * 1.5, palette[1], alpha)
    }
    this.core(this.from, .19 * size, palette, power)
    point(this.head, reach * .59, 0, .12)
    this.illuminate(this.head, palette[1], 3.7 * power)
  }

  private storm(cast: SpellCast, radius: number, phase: number, fade: number) {
    const low = options.quality === 'low'
    const channels = low ? 6 : 10
    const segments = low ? 7 : 11
    const pulse = Math.floor(phase * 12)
    const seed = cast.seed + pulse * 71
    const height = .14
    this.head.copy(this.to)
    this.head.y += height + .032 * Math.sin(phase * 19)
    const charge = .082 + .023 * noise(seed)
    this.shape(this.head, charge * 3.2, 0x185bff, .46 * fade)
    this.illuminate(this.head, palettes.zap[1], 3.35 * fade)
    const orbit = noise(cast.seed) * turn + phase * .55
    const reach = THREE.MathUtils.smoothstep(phase, .03, .24)
    for (let channel = 0; channel < channels; channel++) {
      const key = seed + channel * 41
      const angle = orbit + channel * turn / channels
      const dx = Math.cos(angle), dz = Math.sin(angle)
      const width = channel % 3 === 0 ? .064 : .024 + noise(key) * .016
      this.last.copy(this.head)
      for (let part = 1; part <= segments; part++) {
        const unit = part / segments * reach
        const jitter = Math.sin(unit * Math.PI)
        const offset = key + part * 7
        const span = radius * (unit ** 1.24 + jitter * (noise(offset) - .5) * .21)
        const kink = jitter * ((noise(-offset) - .5) * .47 - (dz > .78 ? Math.sign(dx) * .41 : 0))
        this.next.set(dx * span - dz * kink, height * (1 - unit) + jitter * (noise(offset + 1) - .5) * .32,
          dz * span + dx * kink).add(this.to)
        this.bolt(this.last, this.next, width * (.81 + noise(offset + 3) * .44), fade * (dz > .78 ? .69 : 1))
        if (part === 2 || part === segments - 2) {
          this.tip.set(dx * .34 - dz * .27, .08, dz * .34 + dx * .27).add(this.last)
          this.bolt(this.last, this.tip, .024, fade)
          this.fork.set(dx * .28 + dz * .13, noise(offset) * .46 - .19, dz * .28 - dx * .13).add(this.tip)
          this.bolt(this.tip, this.fork, .014, fade)
        }
        this.last.copy(this.next)
      }
      if (reach < 1) continue
      this.core(this.last, .083, palettes.zap, fade)
      for (let part = 1; part <= segments; part++) {
        const unit = part / segments
        const at = angle + unit * turn / channels
        const offset = key + part
        const span = radius * (1 + (noise(offset) - .5) * .15 * Math.sin(unit * Math.PI))
        this.next.set(Math.cos(at) * span, Math.sin(unit * Math.PI) * noise(-offset) * .26, Math.sin(at) * span).add(this.to)
        this.bolt(this.last, this.next, .042 + noise(offset + 7) * .026, fade)
        if (part === 3) {
          this.tip.set(dx * .27, .29, dz * .27).add(this.next)
          this.fork.set(dx * .32 - dz * .16, .14, dz * .32 + dx * .16).add(this.tip)
          this.bolt(this.next, this.tip, .028, fade)
          this.bolt(this.tip, this.fork, .014, fade)
        }
        this.last.copy(this.next)
      }
    }
    this.core(this.head, charge, palettes.zap, fade)
    this.shape(this.head, charge * .95, 0xffffff, fade)
  }

  private aura(cast: SpellCast, field: NonNullable<SpellCast['field']>, phase: number) {
    const palette = palettes[cast.visual]
    const flame = fiery(cast.visual), ice = cast.spell === 'freeze'
    const petals = cast.visual === 'grove' || cast.visual === 'poison'
    const low = options.quality === 'low'
    const opening = 1 - (1 - Math.min(1, phase / .39)) ** 3
    const fade = THREE.MathUtils.smoothstep(phase, 0, .13) * (1 - THREE.MathUtils.smoothstep(phase, .71, 1))
    const radius = (field.extent + .12) * (.23 + .77 * opening)
    if (cast.visual === 'zap') return this.storm(cast, radius, phase, fade)
    const spin = phase * .94 + noise(cast.seed) * turn
    const thickness = Math.min(1.45, .6 + radius * .24)
    const polar = (out: THREE.Vector3, angle: number, distance: number, height = 0) =>
      out.set(Math.cos(angle) * radius * distance, height, Math.sin(angle) * radius * distance).add(this.to)
    const sides = ice ? 6 : petals ? 8 : 12
    const step = turn / sides
    const segments = low ? 5 : 10
    this.ring(this.to, radius * .71, palette, .78 * fade, false, -spin, 1, 48)
    this.ring(this.to, radius * .41, palette, .26 * fade, false, spin, 1, 36)
    for (let sector = 0; sector < sides; sector++) {
      const angle = spin + sector * step
      polar(this.head, angle, .71)
      this.core(this.head, .054 * thickness, palette, fade)
      polar(this.tip, angle + step / 2, ice ? .29 : .43)
      this.shape(this.head, .025 * thickness, palette[2], fade * .84, this.tip)
      polar(this.next, angle + step, .71)
      this.shape(this.next, .025 * thickness, palette[2], fade * .84, this.tip)
      polar(this.last, angle, .71)
      polar(this.branch, angle, .98)
      for (let index = 1; index <= segments; index++) {
        const unit = index / segments
        const curl = unit * Math.PI
        const arch = Math.sin(curl)
        const position = unit + (flame ? .18 : petals ? -.23 : 0) * Math.sin(2 * curl)
        const distance = ice ? .71 + .24 * (1 - Math.abs(unit * 2 - 1)) :
          flame ? .71 + .17 * arch + .065 * Math.sin(4 * curl) : .71 + .22 * arch
        polar(this.next, angle + position * step, distance, flame ? .12 * arch : 0)
        this.shape(this.last, (.03 + arch * .036) * thickness, palette[1], fade, this.next)
        if (!low) this.shape(this.last, .017 * thickness, palette[2], fade, this.next)
        this.last.copy(this.next)
        const azimuth = angle + unit * step
        polar(this.head, azimuth, .98)
        this.shape(this.branch, .21 * thickness, palette[0], .38 * fade, this.head)
        this.shape(this.branch, .061 * thickness, palette[1], .89 * fade, this.head)
        this.shape(this.branch, .022 * thickness, palette[2], fade, this.head)
        this.branch.copy(this.head)
        const seed = cast.seed + sector * segments + index
        const lift = (.24 + .76 * noise(seed)) * opening * (.81 + .19 * Math.sin(19 * phase + seed))
        if (flame || ice) {
          const height = lift * (ice ? .28 : .21)
          polar(this.fork, azimuth + (flame ? .14 : 0), 1, height)
          this.shape(this.head, .12 * thickness, palette[0], fade, this.fork)
          this.shape(this.head, .059 * thickness, palette[1], fade, this.fork)
          if (ice) {
            polar(this.tip, azimuth + .045, .91, height * .22)
            this.shape(this.tip, .04 * thickness, palette[2], fade, this.fork)
          }
        }
        if (index % 2 === 0) {
          const age = (phase * 1.4 + noise(-seed)) % 1
          polar(this.tip, azimuth, .97 + .12 * noise(seed), lift*.18 + age * .12)
          this.shape(this.tip, .037 * thickness, palette[2], fade * (1 - age))
        }
      }
    }
    for (const side of [0, Math.PI]) {
      const angle = spin + phase * turn + side
      for (let index = 0; index <= 21; index++) {
        const age = index / 21
        const height = .08 + .045 * Math.sin(angle * 2 - age * 3)
        polar(this.next, angle - age * 1.28, .77 + .075 * Math.cos(age * 4), height)
        if (!index) this.core(this.next, .101 * thickness, palette, fade)
        else {
          this.shape(this.last, .14 * (1 - age), palette[0], fade * .74, this.next)
          this.shape(this.last, .054 * (1 - age), palette[2], fade, this.next)
        }
        this.last.copy(this.next)
      }
    }
    this.illuminate(this.to, palette[1], 2.7 * fade)
  }

  private spread(scene: BattlefieldScene, cast: SpellCast, field: NonNullable<SpellCast['field']>, elapsed: number) {
    const fire = fiery(cast.visual)
    const lightning = cast.visual === 'zap'
    const palette = palettes[cast.visual]
    const wind = (scene.atmosphere?.wind ?? 0) / 100
    this.to.x += field.offsetX
    this.to.z += field.offsetY / scene.pitch
    this.to.y += .12
    const travel = field.shape === 'sphere' && !cast.reduced && this.from.distanceTo(this.to) > .45 ? (lightning ? 105 : 195) : 0
    if (travel && lightning && elapsed < travel + 155)
      this.arc(cast, Math.min(1, elapsed / travel), elapsed, 1 - THREE.MathUtils.smoothstep(elapsed, travel, travel + 155))
    if (elapsed < travel) {
      if (!lightning) this.flight(cast, elapsed / travel, elapsed, wind)
      return
    }
    const phase = cast.reduced ? .48 : (elapsed - travel) / (cast.duration - travel)
    if (field.shape === 'cone') {
      const distance=field.extent*.68*THREE.MathUtils.smoothstep(phase,0,.49)
      this.bed.set(distance*Math.cos(field.heading),.03,distance*Math.sin(field.heading)).add(this.to)
      if(this.motif(cast,this.bed,phase,Math.min(1.7,field.halfWidth))) {
        this.intensity=.28
        this.torrent(cast,field,phase,wind)
        this.intensity=1
        return
      }
      if (!fire && this.surface(cast,this.to,phase,field.extent,field.halfWidth,field.heading)) return
      return this.torrent(cast, field, phase, wind)
    }
    if (field.shape === 'aura') {
      this.bed.copy(this.to)
      this.bed.z+=Math.min(field.extent*.36,.92)
      const marked=this.motif(cast,this.bed,phase,Math.min(1.12,field.extent*.43))
      if (!marked && !fire) {
        this.floorLayer=this.to.y
        this.surface(cast,this.to,phase,field.extent*.85)
        this.floorLayer=undefined
      }
      if (marked) {
        const radius=field.extent*THREE.MathUtils.smoothstep(phase,0,.32)
        const fade=1-THREE.MathUtils.smoothstep(phase,.68,1)
        this.ring(this.to,radius,palette,.88*fade,false,phase,1,64)
        this.ring(this.to,radius*.94,palette,.56*fade,false,-phase,1,48)
        for(let petal=0;petal<8;petal++) {
          const azimuth=petal*turn/8+phase*.35
          for(let part=0;part<=12;part++) {
            const angle=azimuth+part*turn/96
            const distance=radius*(.94-.12*Math.sin(part*Math.PI/12)**2)
            this.next.set(Math.cos(angle)*distance,.028,Math.sin(angle)*distance).add(this.to)
            if(part) this.shape(this.last,.049,palette[1],.82*fade,this.next)
            if(part===6) this.core(this.next,.064,palette,fade)
            this.last.copy(this.next)
          }
        }
        this.illuminate(this.bed,palette[1],1.26*fade)
        return
      }
      return this.aura(cast, field, phase)
    }
    if(cast.spell==='shade' && cast.mode!=='damage') {
      this.floorLayer=this.to.y
      this.motif(cast,this.to,phase,Math.min(2.1,field.extent))
      this.floorLayer=undefined
      this.ring(this.to,field.extent*(1-(1-phase)**3),palette,1-phase,false,phase,1,44)
      return
    }
    if (this.motif(cast,this.to,phase,Math.min(1.6,field.extent))) {
      this.ring(this.to,field.extent*(1-(1-phase)**3),palette,1-phase,false,phase,1,44)
      return
    }
    if (!fire && this.surface(cast,this.to,phase,field.extent)) return
    const progress = 1 - (1 - Math.min(1, phase / .79)) ** 2.2
    const fade = 1 - THREE.MathUtils.smoothstep(phase, .62, 1)
    const extent = field.extent + .18
    const radius = progress * extent
    if (fire) {
      this.floorLayer=this.to.y
      this.explosion(scene, cast, Math.min(1.85, extent * .69), phase, wind)
      this.floorLayer=undefined
      for (let index = 0; index < 2; index++) {
        const seed = cast.seed + index * 7
        const age = (phase - .19 - index * .19 - noise(seed) * .08) / .43
        if (age <= 0 || age >= 1) continue
        const angle = noise(cast.seed) * turn + index * 2.63
        const distance = (.43 + .28 * noise(-seed)) * extent
        this.tip.set(Math.cos(angle) * distance, .52 * age, Math.sin(angle) * distance).add(this.to)
        this.core(this.tip, Math.min(.39, extent * .16) * Math.sin(Math.PI * age), palette, (1 - age) * .86)
      }
    } else this.core(this.to, .26 * (1 - phase), palette, fade)

    const low = options.quality === 'low'
    const strands = lightning ? (low ? 6 : 11) : (low ? 22 : 52)
    const segments = lightning ? (low ? 5 : 9) : 1
    for (let index = 0; index <= strands; index++) {
      const seed = cast.seed + index * 17
      const unit = index / strands
      const angle = turn * unit + (lightning ? noise(seed) * .25 : 0)
      const dx = Math.cos(angle), dz = Math.sin(angle)
      if (lightning) {
        if (index === strands) break
        this.last.copy(this.to)
        for (let part = 1; part <= segments; part++) {
          const step = part / segments
          const offset = seed + part + Math.floor(elapsed / 67) * 83
          const jitter = (noise(offset) - .5) * Math.min(.49, radius * .25) * Math.sin(Math.PI * step)
          this.next.set(dx * radius * step - dz * jitter, noise(-offset) * .09, dz * radius * step + dx * jitter).add(this.to)
          this.bolt(this.last, this.next, (.034 - .021 * step) * fade, fade)
          if (part === segments - 2) {
            this.fork.set(dx * .17 - dz * .16, .04, dz * .17 + dx * .16).multiplyScalar(radius).add(this.next)
            this.bolt(this.next, this.fork, .012, fade * .78)
          }
          this.last.copy(this.next)
        }
        continue
      }
      const ripple = Math.sin(unit * turn * 3 + phase * 9) * .025 * progress
      const reach = radius * (1 + ripple)
      this.next.set(reach * dx, .07, reach * dz).add(this.to)
      if (index) {
        this.shape(this.last, .078 * fade, palette[0], .52 * fade, this.next)
        this.shape(this.last, .031 * fade, palette[2], .88 * fade, this.next)
      }
      this.last.copy(this.next)
      const streak = .08 + noise(seed) * .32
      this.tip.lerpVectors(this.next, this.to, streak * (1 - phase * .7))
      this.tip.y += (fire ? .45 : .23) * noise(-seed) * progress * (1 - streak)
      this.shape(this.tip, (.041 + .074 * noise(seed + 2)) * fade, palette[1], .72 * fade, this.next)
      this.tip.y += Math.sin(phase * Math.PI) * noise(seed + 3) * .41
      this.shape(this.tip, (.017 + .033 * noise(seed)) * fade, palette[2], fade)
    }
    this.illuminate(this.to, palette[1], 2.1 * fade)
  }

  private area(scene: BattlefieldScene, cast: SpellCast, field: NonNullable<SpellCast['field']>, elapsed: number) {
    const { shape, tiles, offsetX, offsetY } = field
    if (shape === 'sphere' || shape === 'aura' || shape === 'cone') return this.spread(scene, cast, field, elapsed)
    const palette = palettes[cast.visual]
    if (shape === 'line' && cast.visual === 'zap') {
      const progress = Math.min(1, elapsed / 240)
      const alpha = 1 - THREE.MathUtils.smoothstep(elapsed, 350, 670)
      if (alpha > 0) this.arc(cast, progress, cast.release + elapsed, alpha)
      return
    }
    if (shape === 'line') {
      const phase = cast.reduced ? .46 : THREE.MathUtils.clamp(elapsed / cast.duration, 0, 1)
      const rise = THREE.MathUtils.smoothstep(phase, 0, .34)
      const fade = 1 - THREE.MathUtils.smoothstep(phase, .63, 1)
      if (!rise || !fade) return
      const length = field.extent + .05
      const alongX = Math.cos(field.heading), alongZ = Math.sin(field.heading)
      const height = (.05 + rise * (cast.visual==='cold'?.58:.76)) * (.72 + .28 * fade)
      const wall = this.walls[this.wallCount] ?? elementalWall()
      if (!wall.parent) {
        this.mesh.add(wall)
        this.walls.push(wall)
      }
      this.wallCount++
      wall.visible = true
      this.last.set(alongX * .43, .02, alongZ * .43).add(this.to)
      this.next.set(alongX * length, 0, alongZ * length).add(this.last)
      wall.position.lerpVectors(this.last,this.next,.5)
      wall.rotation.y = -field.heading
      wall.scale.set(length,height,.44)
      const uniforms = wall.material.uniforms
      uniforms.span.value = length
      uniforms.time.value = cast.seed % 19 + phase * 4.8
      uniforms.opacity.value = fade * (cast.reduced ? .64 : 1)
      uniforms.element.value = cast.spell==='ward' ? 3 : fiery(cast.visual) ? 1 : cast.visual==='cold' ? 2 :
        cast.visual==='water'?4:cast.visual==='magma'?5:cast.visual==='earth'?6:0
      uniforms.base.value.setHex(palette[0],THREE.LinearSRGBColorSpace)
      uniforms.glow.value.setHex(palette[1],THREE.LinearSRGBColorSpace)
      uniforms.hot.value.setHex(palette[2],THREE.LinearSRGBColorSpace)
      this.illuminate(wall.position,palette[1],2.3*fade)
      this.shape(this.last,.085,palette[0],.55*fade,this.next)
      this.shape(this.last,.028,palette[1],.8*fade,this.next)
      this.surface(cast,this.to,phase,length,.25,field.heading)
      this.bed.copy(wall.position)
      this.bed.y+=cast.spell==='adhere'?.04:height*.82
      this.bed.z+=.34
      this.motif(cast,this.bed,phase,Math.min(1.17,length*.45))
      if (cast.reduced) return
      const count = Math.min(options.quality==='low' ? 28 : 96, Math.ceil(length * 11))
      for (let index=0; index<count; index++) {
        const seed = cast.seed + index * 17
        const lift = (noise(seed) + phase * 1.7) % 1
        const along=length*(noise(seed+7)-.5)
        this.tip.set(alongX*along,0,alongZ*along).add(wall.position)
        this.tip.y += height * (.72 + .64 * lift)
        this.branch.copy(this.tip)
        this.branch.y += .03 + noise(seed+8) * .12
        this.shape(this.tip,.012 + noise(seed+4) * .026,palette[1+index%2],fade*(1-lift),this.branch)
      }
      return
    }
    const slope = Math.sqrt(1 - scene.pitch ** 2)
    const stride = Math.max(1, Math.ceil(tiles.length / (options.quality === 'low' ? 16 : 48)))
    for (let index = 0; index < tiles.length; index += stride) {
      const tile = tiles[index]
      const phase = (elapsed - tile.delay) / (shape === 'glyph' ? 700 : 460)
      if (phase < 0 || phase >= 1) continue
      this.intensity = tile.intensity
      const across = tile.x + offsetX
      const down = tile.y + offsetY
      const lift = elevationY(scene, across, down / scene.pitch)
      const bias = .14
      this.head.set(across, lift + .075 + scene.pitch * bias, (down + lift * slope) / scene.pitch + slope * bias)
      this.bed.copy(this.head)
      const fade = Math.sin(phase * Math.PI)
      if(shape==='cube' || shape==='glyph') {
        if(shape==='cube') {
          for (const [sideX,sideZ] of tile.sides) {
            for (let step=0;step<=6;step++) {
              const cross=step/6-.5
              const edge=.49-.06*cross**2
              this.next.set(sideX*edge+sideZ*cross,.05+fade*.08,sideZ*edge+sideX*cross).add(this.bed)
              if(step) {
                this.shape(this.last,.066,palette[0],fade*.76,this.next)
                this.shape(this.last,.031,palette[2],fade*.92,this.next)
              }
              if(step===0||step===6) this.core(this.next,.063,palette,fade)
              this.last.copy(this.next)
            }
          }
        }
        if(shape==='cube' && (cast.spell==='freeze'||cast.spell==='zap')) {
          const ice=cast.spell==='freeze'
          for(let arm=0;arm<6;arm++) {
            const angle=arm*turn/6+cast.seed
            const height=(.55+noise(arm+cast.seed)*.92)*Math.sqrt(fade)
            this.last.set(.21*Math.cos(angle),0,.21*Math.sin(angle)).add(this.bed)
            for(let step=1;step<=6;step++) {
              const up=step/6
              const twist=ice?angle:angle+1.8*noise(arm+step*5+Math.floor(phase*9))
              const width=ice?.153*(1.14-up):.04
              this.next.set((.21+.36*up)*Math.cos(twist),height*up,(.21+.36*up)*Math.sin(twist)).add(this.bed)
              this.shape(this.last,width*1.43,palette[0],fade,this.next)
              this.shape(this.last,width*.69,palette[2],fade,this.next)
              this.last.copy(this.next)
            }
          }
        }
      }
      if (shape === 'glyph') {
        this.ring(this.head,.49,palette,fade,false,phase,1,32)
        this.bed.z+=.78
        this.ring(this.bed,.82,palette,.75*fade,false,phase,1,8)
        this.illuminate(this.bed,palette[1],1.35*fade)
      } else if (shape === 'wall') {
        for (const [sideX, sideZ] of tile.sides) {
          this.last.set(across + sideX * .48, this.head.y, this.head.z + sideZ * .48)
          this.next.copy(this.last)
          this.next.y += fade * 1.6
          this.shape(this.last, .052, palette[1], fade, this.next)
          this.last.copy(this.next)
          this.last.x += sideZ * .5
          this.last.z += sideX * .5
          this.next.x -= sideZ * .5
          this.next.z -= sideX * .5
          this.shape(this.last, .025, palette[2], fade, this.next)
        }
        this.head.y += .63 * fade
      }
      const singleCube=shape==='cube' && tiles.length===1
      if (shape==='cube') this.bed.z+=singleCube?.47:.31
      if (shape!=='wall' && (this.motif(cast,this.bed,phase,singleCube?1.14:shape==='glyph'?1.02:.87) || this.surface(cast,this.bed,phase,singleCube?.56:.44))) continue
      const size = shape === 'glyph' ? .96 : .58 + .53 * tile.intensity
      this.shape(this.head, size * (.12 + .12 * fade), palette[1], .56 * fade)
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
    if (mark.aura) {
      const palette = palettes[mark.aura.tone]
      const spin = mark.id * 2.4
      this.ring(center, mark.aura.radius, palette, .47, false, spin, 1, 48)
      this.ring(center, .55, palette, .93, false, spin, 1, 20)
      for (let index=0; index<8; index++) {
        const angle = spin + turn * index / 8
        this.tip.set(.55 * Math.cos(angle), .01, .55 * Math.sin(angle)).add(center)
        this.branch.set(.62 * Math.cos(angle + .19), index%2 ? .12 : .23, .62 * Math.sin(angle + .19)).add(center)
        this.shape(this.tip, .044, palette[0], .84, this.branch)
        this.shape(this.branch, .031, palette[2], .93)
      }
      return
    }
    if (mark.kind === 'hunter') return this.sign(center, radius, 1)
    if (mark.kind === 'hex') return this.ring(center, radius, palettes.dusk, .9, true, .7, .68, 7)
    if (mark.kind === 'ward') return this.ring(center, radius, palettes.cold, .8, false, Math.PI / 2, 1, 5)
    if (mark.kind === 'focus') {
      const palette = palettes[mark.spell ? signatures[mark.spell][0] : 'wind']
      this.ring(center, radius * .68, palette, .82, false, 0, 1, 4)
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
            this.tip.set(Math.cos(path) * span, height * radius * 2, Math.sin(path) * span).add(center)
            if (step) this.shape(this.last, (flame ? .088 : .04) * (1.1 - .77 * portion),
              palette[step === segments ? 2 : 1], alpha, this.tip)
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

  private activation(cast: SpellCast, phase:number) {
    const {pattern,tone}=cast.flourish!
    const palette=palettes[signatures[tone][0]]
    const fade=1-phase
    const size=cast.size
    const radius=size*(.39+.28*phase)
    this.signature({...cast,spell:tone},this.to,phase,false)
    if (pattern==='aim') {
      this.sign(this.to,size*(.45+.42*fade),fade)
    } else if (pattern==='guard' || pattern==='craft') {
      const sides=pattern==='guard'?6:4
      this.ring(this.to,radius,palette,fade,true,phase*2,1,sides)
      this.ring(this.to,radius*.78,palette,fade,true,-phase*2,.84,sides)
    } else if (pattern==='bind') {
      for (const side of [-1,1]) {
        this.head.copy(this.to)
        this.head.y+=side*size*.32*fade
        this.ring(this.head,size*(.36+.25*fade),palette,fade,false,side*phase*3,1,9)
      }
    } else if (pattern==='rush' || pattern==='strike') {
      for (const lane of [-1,0,1]) {
        const tilt=pattern==='rush'?.17:.86
        this.tip.set(phase*.88-.72,lane*.21-.36*tilt,.18).multiplyScalar(size).add(this.to)
        this.last.copy(this.tip)
        this.last.x+=size*.78*fade
        this.last.y+=size*tilt*fade
        this.shape(this.tip,.047*size,palette[lane+1],fade,this.last)
      }
    } else {
      for (const beat of [0,1]) {
        this.head.copy(this.to)
        this.head.y+=pattern==='rally' ? size*(phase-.35+beat*.25) : 0
        this.ring(this.head,radius*(1+beat*.35),palette,fade,false,phase*2,1,12)
      }
    }
  }

  private feedback(cast: SpellCast, phase: number) {
    const cues = cast.cues
    const fade = 1 - phase
    const radius = (.32 + .31 * Math.sqrt(phase)) * cast.size
    if (cast.result === 'immune') this.ring(this.to, radius, palettes.pierce, fade, true, Math.PI / 2, 1, 6)
    if (cast.result === 'absorb' && cast.spell !== 'cure' && cast.spell !== 'hymn') {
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
    if ((cues?.includes('cleanse') || cast.heal) && cast.spell!=='cure' && cast.spell!=='hymn') {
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

  private floorPoint(scene:BattlefieldScene,across:number,foot:number,out:THREE.Vector3) {
    const ground=elevationY(scene,across,foot/scene.pitch)
    return out.set(across,ground+.07,(foot+ground*Math.sqrt(1-scene.pitch**2))/scene.pitch-.12)
  }

  private contact(cast:SpellCast,phase:number) {
    if(cast.reduced || cast.wave || phase>=.72) return
    const palette=palettes[cast.visual]
    const fade=1-THREE.MathUtils.smoothstep(phase,.28,.72)
    if(cast.method==='touch') {
      this.head.copy(this.to)
      this.head.y-=.23
      this.head.z+=.26
      const radius=.12+.48*Math.sqrt(phase)
      for(const side of [-1,1]) {
        this.ring(this.head,radius,palette,fade,true,side*1.57+phase,.32,12)
        for(let ray=-1;ray<=1;ray++) {
          this.tip.set(side*radius,.14*ray,.02).add(this.head)
          this.next.set(.19*side*fade,.13*ray*fade,0).add(this.tip)
          this.shape(this.tip,.042,palette[2],fade,this.next)
        }
      }
      this.core(this.head,.093,palette,fade)
    } else if(cast.method==='remote' && cast.visual!=='zap' && !cast.drain && cast.delay>cast.release) {
      const distance=this.from.distanceTo(this.to)
      if(distance<.4) return
      const reach=Math.min(.85,2.7/distance)*fade
      for(let part=0;part<=16;part++) {
        const tail=part/16
        const portion=tail*reach
        this.next.lerpVectors(this.to,this.from,portion)
        this.next.y+=.36*Math.sin(portion*Math.PI)-.16
        this.next.x+=.32*Math.sin(portion*turn)
        if(part) {
          const opacity=fade*(1-tail)
          this.shape(this.last,.082,palette[1],opacity*.52,this.next)
          this.shape(this.last,.032,palette[2],opacity,this.next)
          if(part%3===0) {
            this.tip.copy(this.next)
            this.tip.x+=.23*Math.sin(part*5+phase*7)
            this.tip.y+=.14*Math.cos(part+phase*4)
            this.shape(this.tip,.048,palette[2],opacity)
          }
        }
        this.last.copy(this.next)
      }
    }
  }

  draw(scene: BattlefieldScene, cast: SpellCast, age: number) {
    if (this.mesh.count >= capacity) return
    if (cast.wave && age < cast.delay) return
    socket(scene, cast.source, cast.sourceFoot, this.from)
    socket(scene, cast.target, cast.foot, this.to)
    if(cast.method==='imbue') {
      this.floorPoint(scene,cast.source.x,cast.sourceFoot,this.from)
      this.floorPoint(scene,cast.target.x,cast.foot,this.to)
    }
    const palette = palettes[cast.visual]
    const wind = (scene.atmosphere?.wind ?? 0) / 100
    const phase = cast.reduced ? .37 : (age - cast.delay) / cast.duration
    if (cast.spell === 'raise') this.from.copy(this.to)
    if (age < cast.release) {
      if (cast.lead && (cast.method === 'imbue'||cast.method==='aura')) {
        if(cast.method==='aura') this.floorPoint(scene,cast.target.x,cast.foot,this.from)
        this.ring(this.from,.42,palette,.85,false,age*.012,1,24)
        if(cast.cues?.includes('magus-arcane-surge')) this.ring(this.from,.31,palettes.dawn,.9,false,-age*.009,1,5)
        this.core(this.from,.065,palette,1)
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

    const restoration = cast.result === 'absorb' && (cast.spell === 'cure' || cast.spell === 'hymn')
    const blocked = cast.result === 'immune' || (cast.result === 'absorb' && !restoration)
    if (cast.flourish) {
      this.activation(cast,phase)
      if (cast.heal) this.feedback(cast,phase)
      return
    }
    this.feedback(cast, phase)
    if(cast.spell && !blocked) this.contact(cast,phase)
    if (cast.drain === 'return') {
      this.head.lerpVectors(this.to, this.from, phase)
      this.head.y += .52 * Math.sin(phase * Math.PI)
      this.core(this.head, .079, palettes.grove, 1 - phase * phase)
    }
    if (cast.wave && (cast.method === 'sphere' || cast.method === 'aura' || cast.method === 'cone' ||
      cast.method === 'line' && cast.visual !== 'zap')) return
    if (!blocked && cast.spell && !cast.wave && cast.method==='imbue') {
      this.bed.copy(this.to)
      this.bed.z+=.52
      const fade=1-THREE.MathUtils.smoothstep(phase,.6,1)
      const radius=Math.min(.89,.62*cast.size)
      const heading=Math.atan2(this.from.z-this.to.z,this.from.x-this.to.x)
      for(let step=0;step<=24;step++) {
        const unit=step/24
        const angle=heading+(unit-.5)*2.94+(phase-.31)*1.35
        const edge=radius*(1.24-.44*unit)
        this.next.set(Math.cos(angle)*edge,.045,Math.sin(angle)*edge).add(this.to)
        if(step) {
          const width=.022+.092*Math.sin(unit*Math.PI)
          this.shape(this.last,width,palette[1],.84*fade,this.next)
          this.shape(this.last,width*.47,palette[2],fade,this.next)
        }
        if(step>12 && step%3===0) {
          this.tip.copy(this.next)
          this.tip.x+=.23*Math.cos(angle+.62)
          this.tip.z+=.23*Math.sin(angle+.62)
          this.shape(this.next,.033,palette[2],fade,this.tip)
        }
        this.last.copy(this.next)
      }
      if(!this.motif(cast,this.bed,phase,.82)) {
        for(let index=0;index<8;index++) {
          const angle=index*turn/8+phase*1.2
          this.last.set(Math.cos(angle)*radius,.03,Math.sin(angle)*radius).add(this.to)
          this.next.set(Math.cos(angle+.36)*radius*.52,.04,Math.sin(angle+.36)*radius*.52).add(this.to)
          this.shape(this.last,.058,palette[1],fade,this.next)
          this.core(this.last,.062,palette,fade)
        }
      }
      this.illuminate(this.to,palette[1],1.24*fade)
      return
    }
    if (!blocked && cast.spell && !cast.wave && (cast.mode!=='damage' || cast.visual==='magma' || cast.visual==='earth')) {
      this.floorPoint(scene,cast.target.x,cast.foot,this.bed)
      this.bed.z+=.29
      if (this.motif(cast,this.bed,phase,Math.min(.91,cast.size*.85)) && (cast.result==='contact' || restoration || cast.heal)) return
      this.bed.z-=.29
      if (this.surface(cast,this.bed,phase,.54*cast.size) && (cast.result==='contact' || !fiery(cast.visual))) return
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
    if (cast.wave || !['burn','frostfire','zap','missile'].includes(cast.visual)) {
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
    if (fiery(cast.visual)) {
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
    if (this.crags.count) {
      this.crags.instanceMatrix.needsUpdate=true
      if(this.crags.instanceColor) this.crags.instanceColor.needsUpdate=true
    }
    const count = this.mesh.count
    this.mesh.visible = count > 0 || this.crags.count > 0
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
    this.crags.geometry.dispose()
    this.crags.material.dispose()
    this.crags.dispose()
    for (const wall of this.walls) {
      wall.geometry.dispose()
      wall.material.dispose()
    }
    this.mesh.removeFromParent()
    this.mesh.dispose()
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}