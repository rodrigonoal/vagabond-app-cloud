import { MeshSimple, Rectangle, Sprite, Texture } from 'pixi.js'
import smokeUrl from '../assets/form-smoke.svg'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { CombatEffect, SpellVisual } from '@vagabond/domain/gm-combat-effect'
import { drawSpell, spellFrames, spellPixels } from './spell-ink'
import { options } from './view-options'
import { weaponCanvas } from '../art/weapon-light'
import { playerGesture } from '../sheet/gm-gesture'
import { projectile } from '../sheet/gm-projectile'
import { headroom } from '../art/pixels'
import { clips } from '../marionette/motion'
import { impactDuration } from '../sheet/GmCombatEffects'
import { castSocket } from '../sheet/gm-impact-pose'
import { tempo } from '../sheet/gm-travel'
import { combatAtlas, lights, rhythm, rows, strikeFrame, waveFrame } from '../sheet/gm-vfx'
import { spellWave, wavePlan } from '../sheet/gm-wave'
import { compose, type Actors } from './actors'
import { paint, type Plates } from './plates'
import { actorBounds, type ActorBox, type BattlefieldScene } from './scene'

type Point = { x: number; y: number }
function volleyMesh(count: number, texture: Texture) {
  const vertices = new Float32Array(count * 8)
  const uvs = new Float32Array(vertices.length)
  const indices = new Uint32Array(count * 6)
  const corners = [0, 0, 1, 0, 1, 1, 0, 1]
  for (let index = 0; index < count; index++) {
    uvs.set(corners, index * 8)
    const base = index * 4
    indices.set([base, base + 1, base + 2, base, base + 2, base + 3], index * 6)
  }
  const mesh = new MeshSimple({ texture, vertices, uvs, indices })
  mesh.eventMode = 'none'
  mesh.visible = false
  return {
    mesh,
    place(index: number, x: number, y: number, angle: number, size: number) {
      const along = Math.cos(angle) * size * .5
      const down = Math.sin(angle) * size * .5
      const offset = index * 8
      vertices[offset] = x - along + down
      vertices[offset + 1] = y - down - along
      vertices[offset + 2] = x + along + down
      vertices[offset + 3] = y + down - along
      vertices[offset + 4] = x + along - down
      vertices[offset + 5] = y + down + along
      vertices[offset + 6] = x - along - down
      vertices[offset + 7] = y - down + along
    },
    dispose() {
      mesh.geometry.destroy()
      mesh.destroy()
    },
  }
}

type Animation = {
  start: number
  scale: number
  duration: number
  draw: (age: number) => void
  finish?: () => void
  ids: number[]
}
type Kind = CombatEffect['damageType']

// Pooled native sprites share the immutable cel sheet. All positions, including
// the spell sockets, are in projected cells. Effects never change the encounter.
export class Effects {
  paused = ''
  private sheet?: Texture
  private loading?: Promise<void>
  private glow?: Texture
  private frames = new Map<number, Texture>()
  private spells = new Map<string, Texture[]>()
  private jobs: Animation[] = []
  private pool: Sprite[] = []
  private used = 0
  private dead = false
  private scene?: BattlefieldScene
  private priorArt?: Actors['art']
  private smoke?: Promise<Texture[]>
  private swaps = new Map<number, object>()
  private board: HTMLElement
  private generation = 0
  private residues = new Map<number,{fire?:Sprite;ward?:Sprite;focus:Sprite[]}>()
  private pieces: Plates
  private actors: Actors
  private invalidate: () => void
  private attachVolley?: (mesh: MeshSimple) => void

  constructor(board: HTMLElement, pieces: Plates, actors: Actors, invalidate: () => void, attachVolley?: (mesh: MeshSimple) => void) {
    this.attachVolley = attachVolley
    this.board = board
    this.pieces = pieces
    this.actors = actors
    this.invalidate = invalidate
  }

  private async load() {
    const ink = await combatAtlas()
    if (this.dead) return
    this.sheet = Texture.from(ink, true)
    this.sheet.source.scaleMode = 'nearest'
    const ctx = paint(64, 64)
    const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    light.addColorStop(0, '#fff')
    light.addColorStop(0.55, '#ffffff50')
    light.addColorStop(1, '#ffffff00')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 64, 64)
    this.glow = Texture.from(ctx.canvas, true)
  }

  get bytes() {
    return this.spells.size * spellFrames * spellPixels ** 2 * 4 + (this.sheet ? 4 * (this.sheet.width * this.sheet.height + 4096) : 0)
  }

  private spellFrames(id: SpellVisual) {
    const compact = (this.pieces.parent?.scale.x ?? 54)<32
    const key = compact ? 'compact/'+id : id
    const cached = this.spells.get(key)
    if (cached) return cached
    const ctx = paint(spellPixels * spellFrames, spellPixels)
    const strip = Texture.from(ctx.canvas, true)
    strip.source.scaleMode = 'nearest'
    const frames = Array.from({ length: spellFrames }, (_, index) => {
      drawSpell(ctx, id, index / (spellFrames - 1), compact)
      ctx.translate(spellPixels, 0)
      return new Texture({ source: strip.source, frame: new Rectangle(index * spellPixels, 0, spellPixels, spellPixels) })
    })
    strip.destroy()
    this.spells.set(key, frames)
    return frames
  }

  private cel(row: number, index: number) {
    const key = row * 16 + index
    let frame = this.frames.get(key)
    if (!frame) {
      frame = new Texture({ source: this.sheet!.source, frame: new Rectangle(index * 96, row * 96, 96, 96) })
      this.frames.set(key, frame)
    }
    return frame
  }

  private stamp(
    texture: Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    angle = 0,
    mirror = false,
    alpha = 1,
    color?: string,
  ) {
    const i = this.used++
    const sprite = this.pool[i] ?? (this.pool[i] = this.pieces.addChild(new Sprite()))
    sprite.visible = true
    sprite.texture = texture
    sprite.anchor.set(0.5)
    sprite.position.set(x, y)
    sprite.rotation = angle
    sprite.scale.set((w * (mirror ? -1 : 1)) / texture.width, h / texture.height)
    sprite.alpha = alpha
    sprite.tint = color ?? 0xffffff
    sprite.blendMode = color ? 'add' : 'normal'
    sprite.zIndex = z
    return sprite
  }

  private pose(id: number, type: Kind) {
    const sprite = this.pieces.actor(id)
    const look = this.scene?.appearances.get(id)
    if (!sprite || !look) return
    const width = sprite.width,
      height = sprite.height
    const x = sprite.x - sprite.anchor.x * width,
      y = sprite.y - sprite.anchor.y * height
    const tips = this.actors.tips.get(id)
    const socket = castSocket(look.sprite && 'id' in look.sprite ? look.sprite.id : '', !!look.east)
    const cast = tips?.find((t) => t.element === type) ??
      tips?.find((t) => t.staff) ??
      tips?.[0] ?? { x: x + width * socket.x, y: y + height * socket.y }
    const box = actorBounds.get(this.board)?.get(id)
    const ink = box?.ink
    const left = box && ink ? x+ink.x-box.x : x
    const top = box && ink ? y+ink.y-box.y : y
    const span = ink?.width ?? width, tall = ink?.height ?? height
    const chest = { x: left + span*.5, y: top + tall*(span > tall*1.5 ? .6 : .56) }
    return {
      id,
      sprite,
      cast,
      chest,
      height:tall,
      span,
      foot: top+tall,
      size: Math.max(.72, Math.min(1.7, Math.max(span,tall)*.96)),
      z: sprite.zIndex,
    }
  }

  private async smokeFrames() {
    const image = new Image()
    image.src = smokeUrl
    await image.decode()
    if (this.dead) return []
    return Array.from({ length: 5 }, (_, index) => {
      const ctx = paint(128, 128)
      ctx.drawImage(image, -index * 128, 0, 640, 128)
      return Texture.from(ctx.canvas, true)
    })
  }

  private transform(id: number, previous: HTMLCanvasElement, bounds: ActorBox) {
    const source = this.actors.art.get(id)
    const sprite = this.pieces.actor(id)
    if (!sprite || !source) return
    const swap = {}
    this.swaps.set(id, swap)
    const before = Texture.from(previous, true)
    before.source.scaleMode = 'nearest'
    let frames: Texture[] = []
    void (this.smoke ??= this.smokeFrames()).then(result => { frames = result }).catch(() => {})
    this.actors.interrupt(id, 550)
    const show = (visible: boolean) => {
      sprite.visible = visible
      for (const name of source.masks?.keys() ?? []) this.pieces.showMask(id, name, visible)
    }
    this.jobs.push({ start: performance.now(), scale: 1, duration: 500, ids: [id], draw: age => {
      if (this.swaps.get(id) !== swap || sprite.destroyed) return
      show(age >= 220)
      if (age < 220) {
        const old = this.stamp(before, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2,
          sprite.zIndex, bounds.width, bounds.height)
        old.tint = sprite.tint
      }
      const cel = frames[Math.floor(age / 100)]
      if (cel) this.stamp(cel, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, sprite.zIndex + .12, 1.45)
    }, finish: () => {
      if (this.swaps.get(id) === swap) {
        if (!sprite.destroyed) show(true)
        this.swaps.delete(id)
      }
      before.destroy(true)
    } })
    this.invalidate()
  }

  reset() {
    this.cancel()
    this.scene = undefined
    this.priorArt = undefined
    for (const marks of this.residues.values()) {
      marks.fire?.destroy()
      marks.ward?.destroy()
      for (const mark of marks.focus) mark.destroy()
    }
    this.residues.clear()
  }

  sync(scene: BattlefieldScene) {
    const prior = this.scene
    const art = this.priorArt
    this.priorArt = this.actors.art
    this.scene = scene
    for (const [id,marks] of this.residues) {
      const look=scene.appearances.get(id)
      if (look && !look.remains && look.health!==0 && (look.burning || look.warded || look.focus?.length)) continue
      marks.fire?.destroy()
      marks.ward?.destroy()
      for (const mark of marks.focus) mark.destroy()
      this.residues.delete(id)
    }
    for (const [id,look] of scene.appearances) {
      if (look.remains || look.health===0 || !look.burning && !look.warded && !look.focus?.length) continue
      const marks=this.residues.get(id) ?? {focus:[]}
      const attach=(visual:SpellVisual) => {
        const mark=this.pieces.addChild(new Sprite(this.spellFrames(visual)[5]))
        mark.anchor.set(.5)
        mark.visible=false
        return mark
      }
      if (look.burning) {
        const texture=this.spellFrames(look.frostburn ? 'frostburn':'burn')[5]
        marks.fire ??= attach(look.frostburn ? 'frostburn':'burn')
        marks.fire.texture=texture
      } else if (marks.fire) {
        marks.fire.destroy()
        delete marks.fire
      }
      if (look.warded) marks.ward ??= attach('ward')
      else if (marks.ward) {
        marks.ward.destroy()
        delete marks.ward
      }
      while (marks.focus.length > (look.focus?.length ?? 0)) marks.focus.pop()!.destroy()
      for (const [index,visual] of (look.focus ?? []).entries()) {
        const mark = marks.focus[index] ??= attach(visual)
        mark.texture=this.spellFrames(visual)[visual === 'life' ? 3 : 5]
      }
      this.residues.set(id,marks)
    }
    if (!prior) return
    const reduced = !options.motion || options.quality === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const [id, look] of scene.appearances) {
      const previous = prior.appearances.get(id)
      const old = art?.get(id)
        const bounds = actorBounds.get(this.board)?.get(id)
        if (!reduced && bounds && old && previous?.sprite && look.sprite &&
          ('id' in look.sprite ? look.sprite.id : undefined) !== ('id' in previous.sprite ? previous.sprite.id : undefined) &&
          this.board.querySelector(`[data-kind="hero"][data-token="${id}"]`)) this.transform(id, old.canvas, bounds)
      const before = previous?.health
      if (before == null || look.health == null || look.health <= before || look.remains) continue
      if (reduced) continue
      void this.play({ attacker: id, targets: [id], damageType: 'magic', result: 'absorb' }, true)
    }
  }

  handle = (e: Event) => {
    e.preventDefault()
    void this.play((e as CustomEvent<CombatEffect>).detail).catch((error) =>
      console.warn('Combat art unavailable', error),
    )
  }

  private async play(event: CombatEffect, heal = false) {
    const reduced = !options.motion || options.quality === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.hidden) return
    const generation = this.generation
    const imbued = event.method === 'imbue' && event.visual && event.gesture && event.gesture !== 'cast' && !reduced
    if (!reduced && (!event.visual || event.flight || imbued)) await (this.loading ??= this.load())
    const scene = this.scene
    if (!scene || this.dead || generation !== this.generation) return
    if (event.stamp?.sceneId && event.stamp.sceneId !== scene.sceneId) return
    const { damageType: type, attacker, targets, field, result, flight } = event
    const origin = this.pose(attacker, type)
    if (!origin && attacker) return
    const elapsed = event.stamp ? Math.max(0, Date.now() - event.stamp.time) : 0
    if (elapsed >= 1500) return
    const start = performance.now() - elapsed,
      scale = tempo(this.board)
    const queue = (duration: number, ids: number[], draw: Animation['draw'], finish?: () => void) => {
      this.jobs.push({ start, scale, duration, ids, draw, finish })
    }
    const gesture = (id: number, blockAt?: number) => {
      const rig = this.actors.art.get(id)?.player
      const kind = blockAt !== undefined ? 'block' : event.gesture ?? (flight && 'throw')
      if (!rig || !kind || heal || event.delivery === 'wave' && blockAt === undefined) return
      const action = playerGesture(rig, event, kind)
      if (!action) return
      const { player, motion, hand, tip } = action
      const release = blockAt ?? 100
      const held = player.carry === 'front' ? [...scene.appearances].find(([, look]) =>
        look.attachment?.parent === id && look.attachment.pose === 'two-handed')?.[0] : undefined
      const source = this.actors.art.get(id)!
      const cutting = kind === 'swing' || kind === 'two' || kind === 'bash'
      const thrust = cutting && (motion === 'Thrust' || player.portrait[hand] === 'spear')
      const heavy = motion === 'Great axe' && !thrust
      const phases = [0,motion === 'Great axe' ? .4 : .28,.52,.76,.9]
      const owner = blockAt === undefined ? origin : this.pose(id,type)
      if (!owner) return
      const socket = (phase:number, end:boolean) => {
        const [across,down] = player.grip(player.frame(motion,phase,hand).rig,hand,end)
        return {x:(.5-owner.sprite.anchor.x)*source.canvas.width+(player.east ? -1 : 1)*(across-48),
          y:down+headroom-owner.sprite.anchor.y*source.canvas.height}
      }
      const tipPath = cutting && !thrust ? phases.map(phase=>socket(phase,true)) : undefined
      this.actors.interrupt(id, (release + 220) * scale)
      queue(release + 160, held === undefined ? [id] : [id, held], age => {
        if (this.actors.art.get(id) !== source) return
        const frame = age < release * .55 ? 0 : age < release ? 1 : age < release + 80 ? 2 : age < release + 120 ? 3 : 4
        const delta = this.actors.animate(this.board, this.pieces, id, player, motion, phases[frame], hand, kind)
        if (tipPath && origin && frame >= 2 && age >= release+(heavy ? 24 : 0)) {
          const pixel = Math.abs(origin.sprite.scale.x)
          for (let index=Math.max(2,frame-1);index<=frame;index++) {
            const from = tipPath[index-1], to = tipPath[index]
            const across = to.x-from.x, down = to.y-from.y
            const strength = (1-(frame-index)*.45)*Math.min(1,(release+160-age)/65)
            const trail = this.stamp(Texture.WHITE,origin.sprite.x+(from.x+to.x)*pixel*.5,
              origin.sprite.y+(from.y+to.y)*pixel*.5,origin.z-.01,Math.hypot(across,down)*pixel,
              strength*(heavy ? .071 : .026),Math.atan2(down,across),false,strength*.72)
            trail.tint = imbued ? 0xffda81 : result === 'miss' ? 0xc6b8a4 : 0xfaf2d7
          }
        }
        if (delta && held !== undefined) this.pieces.hold(held, delta)
      }, () => {
        if (held !== undefined && this.scene?.appearances.get(held)?.attachment?.parent === id)
          this.pieces.hold(held, { x: 0, y: 0, angle: 0 })
      })
      if (blockAt !== undefined && player.portrait[hand] === 'shield' && result !== 'miss') {
        const grip = socket(.52,false)
        const side = Math.sign((origin?.chest.x ?? owner.chest.x)-owner.chest.x) || (player.east ? 1 : -1)
        queue(release+106,[id],age=>{
          if (age<release || this.actors.art.get(id)!==source) return
          const phase = (age-release)/106
          const pixel = Math.abs(owner.sprite.scale.x)
          const x = owner.sprite.x+grip.x*pixel, y = owner.sprite.y+grip.y*pixel
          for (const slope of [-1.1,-.34,.65]) {
            const radius = .1+.23*phase
            this.stamp(Texture.WHITE,x+side*radius*Math.cos(slope),y+radius*Math.sin(slope),owner.z+.18,
              .13*(1-phase),.035,slope*side,false,1-phase*phase).tint = result==='resist' ? 0xbaf4ff : 0xffcd63
          }
        })
      } else if (blockAt === undefined && origin) {
        const end = socket(.52,tip)
        const pixel = Math.abs(origin.sprite.scale.x)
        origin.cast = { x: origin.sprite.x + end.x*pixel, y: origin.sprite.y + end.y*pixel }
        if (thrust || kind === 'fist') {
          const wrist = socket(.52,false)
          const angle = thrust ? Math.atan2(end.y-wrist.y,end.x-wrist.x) : player.east ? 0 : Math.PI
          queue(release+80,[id],age=>{
            if (age<release || this.actors.art.get(id)!==source) return
            const progress = (age-release)/80
            for (const side of [-1,1]) {
              const direction = angle+(thrust ? 0 : side*.68)
              const distance = thrust ? -.16+.2*progress : .08+.1*progress
              const x = origin.cast.x+Math.cos(direction)*distance-side*Math.sin(angle)*.055
              const y = origin.cast.y+Math.sin(direction)*distance+side*Math.cos(angle)*.055
              this.stamp(Texture.WHITE,x,y,origin.z+.09,thrust ? .27 : .09,.028,direction,false,1-progress)
                .tint = result==='miss' ? 0xc6b8a4 : 0xffefc7
            }
          })
        }
      }
      return release
    }
    const release = reduced ? 0 : gesture(attacker) ?? 0
    if (reduced && !event.visual) {
      const marks = targets.flatMap(id => {
        const target = this.pose(id,type)
        return target ? [target] : []
      })
      const cells = field && spellWave(field,scene.light.ground).tiles
      queue(220,attacker ? [attacker] : [],()=>{
        for (const tile of cells ?? []) this.stamp(Texture.WHITE,tile.x,tile.y,2,.96,scene.pitch*.96,0,false,.28).tint = 0xf8ce85
        for (const mark of marks) {
          if (!this.scene?.appearances.has(mark.id)) continue
          const damage = result === 'damage' || result === 'weak'
          const ink = damage ? 0xff7456 : result === 'absorb' ? 0x91f1cc : 0xddeeff
          const width = mark.size * .31
          const angle = result === 'miss' ? -.7 : 0
          this.stamp(Texture.WHITE,mark.chest.x,mark.chest.y,mark.z+.15,width,.055,angle).tint = ink
          if (event.guard || result === 'immune' || result === 'resist')
            this.stamp(Texture.WHITE,mark.chest.x,mark.chest.y+.07,mark.z+.15,width,.035).tint = ink
        }
      })
      this.invalidate()
      return
    }
    const react = (id: number, delay: number) => {
      if (reduced || heal || id === attacker) return
      if (event.guard) gesture(id, delay)
      else if (result === 'damage' || result === 'weak') {
        const motion = scene.appearances.get(id)?.health === 0 ? 'Defeat' : 'Hit'
        const duration = clips[motion].duration
        this.actors.interrupt(id, (delay + duration + 60) * scale)
        queue(delay + duration, [id], age => {
          const rig = this.actors.art.get(id)?.player
          if (age >= delay && rig) this.actors.animate(this.board, this.pieces, id, rig, motion, Math.floor((age - delay) / duration * 12) / 12)
        })
      }
    }
    if (event.visual && (!flight || reduced) && !imbued) {
      const visual = event.visual
      const frames = this.spellFrames(visual)
      const source = origin?.cast
      const owners = attacker ? [attacker] : []
      const symbol = (point: Point, depth: number, size: number, phase: number, alpha = 1, height = size) => {
        const frame = frames[reduced ? 5 : Math.min(spellFrames - 1, Math.floor(phase * spellFrames))]
        return this.stamp(frame, point.x, point.y, depth, size, height, 0, false, alpha)
      }
      const failed = result === 'miss'
      if (origin && source && event.delivery !== 'wave' && (visual !== 'missile' || failed || !targets.length)) {
        const duration = reduced ? 200 : failed ? 235 : release + 85
        queue(duration, owners, age => {
          const phase = age / duration
          symbol(source, origin.z + .16, reduced ? .6 : .25 + .47 * Math.sin(phase * Math.PI), phase, 1 - phase ** 3)
        })
      }
      if (failed) {
        this.invalidate()
        return
      }
      if (field?.cells.length) {
        const pitch = scene.pitch
        const layout = spellWave(field,scene.light.ground)
        const anchor = layout.aura && origin ? {x:origin.sprite.x,y:origin.sprite.y} : undefined
        const guide = [field.shape === 'wall' ? 'line' : field.shape, field.origin.x, field.origin.y].join(',')
        this.paused = guide
        const cold = type === 'cold' || type === 'shock'
        const tint = cold ? 0x9adfff : type === 'fire' ? 0xff995a : type === 'acid' ? 0xcbe875 : 0xffedbb
        const duration = reduced ? 220 : 410
        queue(release + duration + (reduced ? 0 : 310), owners, age => {
          const actor = anchor && this.pieces.actor(attacker)
          const offsetX = actor && anchor ? actor.x-anchor.x : 0
          const offsetY = actor && anchor ? actor.y-anchor.y : 0
          for (const point of layout.tiles) {
            const phase = (age - release - (reduced ? 0 : point.delay)) / duration
            if (phase < 0 || phase >= 1) continue
            const alpha = Math.min(1, (1-phase)*3)
            const x = point.x+offsetX, y = point.y+offsetY
            const front = reduced || layout.aura ? 0 : Math.max(0,1-phase*5)
            const tile = this.stamp(Texture.WHITE, x, y, 2, 1, pitch, 0, false, alpha*(.1+front*.24))
            tile.tint = tint
            for (const [dx,dy] of point.sides) {
              const edge = this.stamp(Texture.WHITE, x+dx*.48, y+dy*(pitch-.04)/2, 2.01,
                dx ? .04 : 1, dy ? .04 : pitch, 0, false, alpha*(options.contrast ? 1 : .8))
              edge.tint = tint
            }
          }
          for (const cluster of layout.plan) {
            const simultaneous = reduced || field.shape === 'cube' || field.shape === 'glyph'
            const phase = (age-release-(simultaneous ? 0 : cluster.start))/duration
            if (phase < 0 || phase >= 1) continue
            const size = field.shape === 'glyph' ? .64 : Math.min(.96,cluster.size*.82)
            const sprite = symbol(cluster,2.02,size,phase,Math.min(.91,(1-phase)*3),pitch*size)
            sprite.x += offsetX
            sprite.y += offsetY
          }
        }, () => { if (this.paused === guide) this.paused = '' })
      }
      let linkedGate = false
      for (const id of targets) {
        const target = this.pose(id, type)
        if (!target) continue
        const { chest, foot, size, z } = target
        const start = source ?? chest
        const deltaX = chest.x - start.x, deltaY = chest.y - start.y
        const distance = Math.hypot(deltaX, deltaY)
        const direct = reduced || !!field || event.delivery === 'wave' || event.delivery === 'touch' || attacker === id
        const bolt = visual === 'missile' || visual === 'burn' || visual === 'frostburn' || visual === 'zap'
        const darts = visual === 'missile' ? event.bolts ?? 1 : 1
        const travel = direct ? 0 : visual === 'missile' ? Math.min(320, 148 + distance*24) : bolt ? Math.min(300, 80 + distance*24) : 65
        const delay = reduced ? 0 : event.delivery === 'wave' ? 335 : release + travel
        react(id,delay)
        const immune = result === 'immune' || result === 'absorb'
        const fire = visual === 'burn' || visual === 'frostburn'
        const duration = reduced ? 235 : immune ? 190 : visual === 'missile' ? 165 : visual === 'polymorph' || visual === 'raise' ? 540 : fire ? 435 : 390
        const ground = ['raise','sprout','goop','fog','freeze','beast','erupt','terraform','adhere','aqua'].includes(visual)
        const head = ['sleep','apoplex','doom','confuse','babble','color','mute','speak'].includes(visual)
        const sideMark = ['gas','animate','hand','enchant','forge','knock','amplify','tempo','speak','babble'].includes(visual)
        const facing = Math.sign(start.x-chest.x) || (scene.appearances.get(id)?.east ? 1 : -1)
        const point = { x: chest.x, y: ground ? foot - Math.min(size*.3,target.height*.26)
          : head ? foot-target.height*(visual==='doom' || visual==='color' ? .72 : .79) : chest.y }
        if (sideMark) point.x += facing*Math.min(target.span*.46,size*.39)
        if (visual === 'ward' || fire) point.x += facing*Math.min(target.span*.52,size*.45)
        if (visual === 'zap') point.x += facing*target.span*.31
        if (visual === 'portal') point.y=foot-target.height*.44
        if (visual === 'portal' && origin && !linkedGate && !immune && distance > .7 && event.delivery === 'remote' && attacker!==id) {
          linkedGate = true
          const entry = {x:origin.chest.x,y:origin.foot-origin.height*.44}
          const width = Math.max(origin.size*.92,Math.min(origin.span*1.72,origin.height*1.59))
          queue(delay+duration,owners,age=>{
            if (age < delay) return
            const phase = (age-delay)/duration
            symbol(entry,origin.z+.12,width,phase,Math.min(1,(1-phase)*3),Math.max(.88,origin.height*1.16)).scale.x *= -1
          })
        }
        const flightZ = Math.max(z,origin?.z ?? z) + .17
        const acrossCaster = visual === 'missile' && origin && (origin.chest.x-start.x)*deltaX > 0 &&
          Math.abs(origin.chest.x-start.x) < Math.abs(deltaX)
        if (visual === 'leech' && event.drain && origin && !reduced && !immune) {
          const returning = event.drain === 'return'
          const span = returning ? 370 : 165
          queue(delay + span + 60, [...owners,id], age => {
            for (let drop=0; drop<3; drop++) {
              const progress = (age-delay-drop*30)/span
              if (progress < 0 || progress >= 1) continue
              const path = returning ? progress*progress : 0
              const arc = Math.sin(progress*Math.PI)
              const across = chest.x+(origin.chest.x-chest.x)*path+(drop-1)*.13*arc
              const down = chest.y+(origin.chest.y-chest.y)*path-arc*size*(.3+drop*.08)
              const glint = returning && progress>.38
              const bead = this.stamp(Texture.WHITE,across,down,flightZ,glint ? .045 : .076,.1,
                Math.PI*.25,false,Math.min(1,arc*4))
              bead.tint = glint ? 0x93ffce : 0x521937
            }
          })
        }
        const spine = visual === 'zap' && travel ? lightning(start, point, (event.stamp?.seed ?? attacker * 65537) ^ id) : []
        if (!Number.isSafeInteger(darts) || darts < 1 || darts * targets.length > 10_000) continue
        const volley = travel && darts > 32 ? volleyMesh(darts, frames[5]) : undefined
        if (volley) {
          volley.mesh.zIndex = flightZ
          if (this.attachVolley) this.attachVolley(volley.mesh)
          else this.pieces.addChild(volley.mesh)
        }
        queue(delay + duration, [...owners,id], age => {
          if (volley) volley.mesh.visible = age >= release && age < delay
          if (age < release) return
          if (spine.length && age < delay+145) {
            const front = Math.min(1,(age-release)/travel)
            for (const segment of spine) {
              if (segment.at > front || (!segment.fork && age>=delay+80)) continue
              const alpha = segment.fork ? Math.min(1,(delay+145-age)/105) : 1
              const width = (age < delay ? .027 : .067)*(segment.fork ? .55 : 1)
              const edge = this.stamp(Texture.WHITE,segment.x,segment.y,flightZ-.01,segment.length+.02,width+.043,segment.angle,false,alpha)
              edge.tint = 0x2c244c
              const stroke = this.stamp(Texture.WHITE,segment.x,segment.y,flightZ,segment.length,width,segment.angle,false,alpha)
              stroke.tint = age < delay ? 0x96cefa : 0xfffdda
            }
          }
          if (age < delay) {
            if (travel && bolt && visual !== 'zap') {
              for (let index=0; index<darts; index++) {
                const ratio = darts === 1 ? .5 : index/(darts-1)
                const stagger = Math.min(index*19,ratio*travel*.36)
                const progress = (age-release-stagger)/(travel-stagger)
                if (progress < 0) break
                const spread = darts === 1 ? 0 : (ratio-.5)*Math.min(1.65,darts*.5)
                const rise = acrossCaster ? -Math.min(.28,origin!.height*.23) : Math.min(distance*.18,.8)*(visual === 'frostburn' ? -.45 : 1)
                const normalX = -deltaY/(distance || 1)*spread
                const normalY = deltaX/(distance || 1)*spread-rise
                const bend = Math.sin(progress*Math.PI)
                const across = start.x+(point.x-start.x)*progress+normalX*bend
                const down = start.y+(point.y-start.y)*progress+normalY*bend
                const slope = Math.cos(progress*Math.PI)*Math.PI
                if (visual === 'missile') {
                  const heading = Math.atan2(deltaY+normalY*slope,deltaX+normalX*slope)
                  const angle = heading + Math.atan2(13,15)
                  const span = Math.min(.69,distance*.51)*Math.min(1,.25+progress*1.35)
                  const tip = span*Math.hypot(15,13)/spellPixels
                  const x = across-Math.cos(heading)*tip, y = down-Math.sin(heading)*tip
                  if (volley) volley.place(index,x,y,angle,span)
                  else this.stamp(frames[5],x,y,flightZ,span,span,angle)
                  continue
                }
                symbol({x:across,y:down},flightZ,.84,progress)
                if (fire && options.quality!=='low') {
                  const side = visual==='burn' ? 1 : -1
                  for (let trail=1;trail<=3;trail++) {
                    const behind=progress-trail*.036
                    if (behind<=0) break
                    const bow=Math.sin(behind*Math.PI)
                    const spark=this.stamp(Texture.WHITE,start.x+(point.x-start.x)*behind+normalX*bow,
                      start.y+(point.y-start.y)*behind+normalY*bow+side*.04*trail,flightZ-.02,.13-trail*.025,.052,
                      Math.atan2(deltaY,deltaX),false,.9-trail*.17)
                    spark.tint=side===1 ? 0xffb539 : 0x9bf1ff
                  }
                }
              }
            }
            return
          }
          const phase = (age-delay)/duration
          const fade = visual==='zap' && !reduced ? Math.min(1,(.78-phase)*2.1) : Math.min(1,(1-phase)*3)
          if (fade<=0) return
          const accent = !reduced && event.critical && !immune ? .23*Math.sin(phase*Math.PI*2)*(1-phase) : 0
          if (visual === 'missile' && travel) {
            const radius = (.055+.14*phase)*(1+accent)*(result==='weak'?1.3:1)
            const angle = Math.atan2(deltaY,deltaX)
            const tint = immune ? 0xadbed4 : result==='resist' ? 0x9d8ab4 : 0xe2acff
            this.stamp(Texture.WHITE,point.x,point.y,z+.13,.15,.15,Math.PI/4,false,fade).tint = 0x351f53
            this.stamp(Texture.WHITE,point.x,point.y,z+.14,.095,.095,Math.PI/4,false,fade).tint = immune ? tint : 0xfff9d9
            for (const side of [-1,1]) {
              const stroke=angle+side*(immune ? 2.5 : 1.14)
              this.stamp(Texture.WHITE,point.x+Math.cos(stroke)*radius,point.y+Math.sin(stroke)*radius,
                z+.13,.13*(1-phase),.033,stroke,false,fade).tint=tint
            }
            return
          }
          const extent = size * ((immune ? .65 : result === 'weak' ? 1.3 : result === 'resist' ? .86 : ground ? 1 : 1.17) + accent)
          const beat = reduced || immune ? 0 : Math.sin(phase*Math.PI)
          let contactX=point.x, contactY=point.y
          if (fire && !reduced && !immune) {
            const sign=visual==='burn' ? 1 : -1
            contactY=foot-target.height*(.46-sign*(.13-.26*Math.min(1,phase*1.52)))
            contactX+=target.span*phase*phase*(scene.atmosphere?.wind ?? 0)/290
          } else if (visual==='raise') contactY=foot-target.height*(.24+beat*.055)
          else if (visual==='ward') contactX+=facing*beat*.06
          const inward = event.delivery==='touch' && attacker===id ? 1.19-.47*beat : 1
          const width = (visual==='portal' ? Math.max(extent*.85,Math.min(target.span*1.72,target.height*1.59))
            : visual==='ward' ? Math.min(extent,target.height*1.05) : visual==='zap' ? extent*.76
            : head ? Math.min(extent*.84,target.height*.87) : sideMark ? Math.min(extent,target.height*.89)
            : fire ? Math.min(extent,target.height) : extent)*inward
          const height = visual==='portal' ? Math.max(.88,target.height*1.16) : fire ? Math.min(width,target.height*.94)
            : ground ? Math.min(width,target.height*(visual==='raise' ? .86 : .72)) : width
          const sprite = symbol({x:contactX,y:contactY},z+.12,width,phase,fade*(immune ? .62 : 1),height)
          if (immune) sprite.tint = 0xadbed4
          }, volley?.dispose)
      }
      this.invalidate()
      return
    }
    const launch = (target: NonNullable<ReturnType<Effects['pose']>>) => {
      if (!origin || !release) return release
      const shot = projectile(event, origin, target, 1)
      if (!shot) return release
      const texture = Texture.from(shot.canvas, true)
      texture.source.scaleMode = 'nearest'
      const flash = shot.flash && Texture.from(shot.flash, true)
      const z = Math.max(origin.z, target.z) + .2
      const shaft = event.gesture==='bow' || event.gesture==='bolt'
      const reach = Math.hypot(shot.dx,shot.dy)
      const along = Math.cos(shot.angle), down = Math.sin(shot.angle)
      if (flash && options.quality!=='low') queue(release+290,[attacker],age=>{
        if (age<release) return
        const phase = (age-release)/290
        const wind = (scene.atmosphere?.wind ?? 0)/320
        for (const offset of [0,.13]) {
          const span = .13+.31*phase+offset
          const x = origin.cast.x+along*(offset+phase*.16)+wind*phase
          const y = origin.cast.y+down*offset-phase*(.34+offset)
          this.stamp(this.glow!,x,y,origin.z-.01,span,span,0,false,.48*(1-phase)).tint = 0xc6babc
        }
      })
      queue(release + shot.duration, [attacker, target.id], age => {
        if (age < release) return
        const progress = (age - release) / shot.duration
        const distance = shot.touch ? 0 : progress
        if (shaft || flash) {
          const tail = reach*progress-shot.span*.5
          const length = Math.min(flash ? .68 : .39,tail)
          if (length>0) {
            const center = tail-length*.5
            this.stamp(Texture.WHITE,origin.cast.x+along*center,origin.cast.y+down*center,z-.01,
              length,flash ? .028 : .019,shot.angle,false,.55*(1-progress*progress)).tint = flash ? 0xffd075 : 0xe3f5ff
          }
        }
        this.stamp(texture, origin.cast.x + shot.dx * distance, origin.cast.y + shot.dy * distance, z,
          shot.span, shot.span * texture.height / texture.width, shot.angle + shot.spin * progress)
        if (flash) this.stamp(flash, origin.cast.x, origin.cast.y, z, .4, .4, 0, false,
          Math.min(progress / .12, (1 - progress) / .88))
      }, () => {
        this.pieces.retireTexture(texture)
        if (flash) this.pieces.retireTexture(flash)
      })
      return shot.touch ? release : release + shot.duration
    }
    if (origin && !field && !targets.length && event.gesture === 'cast') launch(origin)
    const light =
      type in lights && this.board.dataset.lightLevel !== 'off' ? lights[type as keyof typeof lights] : undefined
    const pulse = (p: Point, t: number, r: number) => {
      if (light && t < 0.84)
        this.stamp(this.glow!, p.x, p.y, 2, r, r * 0.79, 0, false, 0.33 * Math.sin((Math.PI * t) / 0.84), light)
    }
    const contacts = new Set(targets)
    if (field?.cells.length) {
      const layout = wavePlan(field, scene.light.ground)
      const life = rhythm[type]
      const duration =
        life +
        Math.max(0, ...layout.plan.map((p) => p.start)) +
        (layout.aura ? Math.max(800, life) : ['acid', 'cold'].includes(type) ? 480 : 0)
      const cells = new Set(field.cells.map((p) => p.x + ',' + p.y))
      for (const token of scene.placement.positioned) {
        if (!scene.appearances.has(token.id) || scene.appearances.get(token.id)?.remains) continue
        if (token.id === attacker && ['aura', 'line', 'cone'].includes(field.shape)) continue
        if (gmFootprintCells(token).some((p) => cells.has(p.x + ',' + p.y))) contacts.add(token.id)
      }
      if (origin && type === 'shock' && field.shape === 'line') {
        const first = layout.spans[0]
        if (first) {
          const dx = first.x + (Math.cos(first.angle) * first.length) / 2 - origin.cast.x
          const dy = first.y + (Math.sin(first.angle) * first.length) / 2 - origin.cast.y
          Object.assign(first, {
            x: origin.cast.x + dx / 2,
            y: origin.cast.y + dy / 2,
            angle: Math.atan2(dy, dx),
            length: Math.hypot(dx, dy),
          })
        }
      }
      const guide = [field.shape === 'wall' ? 'line' : field.shape, field.origin.x, field.origin.y].join(',')
      this.paused = guide
      queue(
        duration + release,
        attacker ? [attacker] : [],
        (elapsed) => {
          const age = elapsed - release
          if (age < 0) return
          for (const c of layout.plan) if (age >= c.start && c.primary) pulse(c, (age - c.start) / life, 3 * c.size)
          waveFrame(
            field,
            type,
            layout,
            { u: 1, origin },
            age,
            1,
            (row, index, x, y, w, h = w, angle, mirror, alpha) => {
              const z = type === 'shock' ? Math.max(5 + (2 * (y + layout.top)) / scene.pitch, origin?.z ?? 0) : 2.5
              this.stamp(this.cel(row, index), x + layout.left, y + layout.top, z, w, h, angle, mirror, alpha)
            },
          )
        },
        () => {
          if (this.paused === guide) this.paused = ''
        },
      )
    }
    for (const id of contacts) {
      const target = this.pose(id, type)
      if (!target) continue
      const { z, chest, foot, size } = target
      const from = origin?.cast ?? chest
      const dx = chest.x - from.x,
        dy = chest.y - from.y
      const angle = Math.atan2(dy, dx),
        distance = Math.hypot(dx, dy)
      const ids = attacker ? [attacker, id] : [id]
      const actual = targets.includes(id)
      const hit: CombatEffect = actual ? event : { ...event, delivery: 'wave', result: 'contact' }
      const life = impactDuration(hit)
      let delay = field
        ? Math.min(240, Math.hypot(chest.x - field.origin.x, foot / scene.pitch - field.origin.y) * 37)
        : event.delivery === 'remote'
          ? 155
          : 0
      if (field) delay += release
      else if (event.delivery === 'wave') delay = 530
      else if (release && (!flight || event.gesture === 'card')) delay = launch(target)
      if (flight && event.gesture !== 'card' && origin && id === targets[0]) {
        const east = dx > 0
        const blade = weaponCanvas(flight.prop, flight.element, east)
        if (blade) {
          const texture = Texture.from(blade, true)
          texture.source.scaleMode = 'nearest'
          const look = scene.appearances.get(attacker)!
          const sign = (flight.hand === 'left' ? 1 : -1) * (look.east ? -1 : 1)
          const a = release ? origin.cast : { x: origin.chest.x + sign * origin.size * 0.39, y: origin.chest.y + 0.06 }
          const u = chest.x - a.x,
            v = chest.y - a.y - (result === 'miss' ? size * 0.62 : 0)
          const travel = Math.min(335, 150 + Math.hypot(u, v) * 28)
          const spin = ['knife', 'spear'].includes(flight.prop) ? 0 : Math.PI * 2
          const windup = release || 126
          delay = windup + travel
          const end = delay + (flight.returning ? 88 + travel : 0)
          let unarmed: Texture | undefined
          let hidden = false
          const body = origin.sprite
          const source = this.actors.art.get(attacker)
          this.actors.interrupt(attacker, (end + 60) * scale)
          if (
            flight.returning &&
            look.sprite &&
            'portrait' in look.sprite &&
            look.sprite.portrait[flight.hand] === flight.prop
          ) {
            const portrait = { ...look.sprite.portrait, [flight.hand]: undefined, both: false }
            const { canvas } = await compose(
              { ...look, sprite: { ...look.sprite, portrait } },
              scene.light.surfaces.get(attacker),
            )
            if (this.dead || generation !== this.generation) {
              texture.destroy(true)
              return
            }
            unarmed = Texture.from(canvas, true)
            unarmed.source.scaleMode = 'nearest'
          }
          queue(
            end,
            ids,
            (age) => {
              if (age < windup) return
              if (unarmed && !body.destroyed && this.actors.art.get(attacker) === source && (!release || age >= release + 160)) {
                hidden = true
                this.pieces.release(attacker, flight.hand, true)
                this.stamp(unarmed, body.x, body.y, body.zIndex, unarmed.width * Math.abs(body.scale.x),
                  unarmed.height * body.scale.y).anchor.copyFrom(body.anchor)
              } else if (hidden) {
                hidden = false
                this.pieces.release(attacker, flight.hand, false)
              }
              const back = age > delay + 88,
                p = Math.min(1, back ? (end - age) / travel : (age - windup) / travel)
              const w = Math.min(0.86, blade.width / 70)
              this.stamp(
                texture,
                a.x + u * p,
                a.y + v * p - (back ? -0.17 : 0.49) * Math.sin(Math.PI * p),
                Math.max(origin.z, z) + 0.2,
                w,
                (w * blade.height) / blade.width,
                angle + (east ? 0.33 : 0.67) * Math.PI + spin * p,
              )
            },
            () => {
              if (hidden) {
                this.pieces.release(attacker, flight.hand, false)
              }
              if (unarmed) this.pieces.retireTexture(unarmed)
              this.pieces.retireTexture(texture)
            },
          )
        }
      }
      if (actual) react(id,delay)
      if (actual && imbued && event.visual && origin && result !== 'miss') {
        const frames = this.spellFrames(event.visual)
        if (id===targets[0] && release) queue(release+80,[attacker],age=>{
          if (age < release) return
          const progress = (age-release)/80
          this.stamp(frames[4],from.x,from.y,origin.z+.18,.46,.46,0,false,1-progress*progress)
        })
        queue(delay+310,ids,age=>{
          if (age < delay || options.quality === 'off' || !options.motion) return
          const phase = (age-delay)/310
          const span = size*(event.critical ? 1.12 : .9)
          this.stamp(frames[Math.min(spellFrames-1,Math.floor(phase*spellFrames))],chest.x,chest.y,
            z+.13,span,span,0,false,Math.min(1,(1-phase)*3))
        })
      }
      if (!field && !flight && type === 'shock' && result !== 'miss' && event.delivery !== 'touch' && event.delivery !== 'wave' && distance > 0.55) {
        const n = Math.ceil(distance / 2.6)
        queue(380 + release, ids, (elapsed) => {
          const age = elapsed - release
          if (age < 0) return
          const slot = age < 68 || age > 316 ? 7 : age < 138 ? 2 : age < 248 ? 3 : 4
          for (let i = 0; i < n; i++) {
            if (i && age < 68) break
            const f = (i + 0.5) / n
            this.stamp(
              this.cel(rows.shock, slot),
              from.x + dx * f,
              from.y + dy * f,
              Math.max(origin?.z ?? 0, z) + 0.04,
              (distance / n) * (i ? 1.22 : 1.04),
              Math.min(1.35, distance * 0.68),
              angle,
              false,
              age > 316 ? 0.65 : 1,
            )
          }
        })
      }
      const film = (type === 'acid' || type === 'cold') && hit.result !== 'miss' && hit.result !== 'immune' && !field
      queue(delay + life + (film ? 300 : 0), ids, (age) => {
        const t = (age - delay) / life
        if (t < 0) return
        if (heal) {
          this.stamp(this.glow!, chest.x, chest.y, 2, 2, 1.3, 0, false, 0.25 * Math.sin(Math.PI * t), '#74ffc0')
          this.stamp(this.cel(10, 8), chest.x, chest.y - t * 0.48, z + 0.1, 0.82, 0.82, 0, false, Math.sin(Math.PI * t))
          return
        }
        if (film && t > 0.2) {
          const ice = type === 'cold'
          this.stamp(
            this.cel(rows[type], ice ? 7 : 8),
            chest.x,
            foot - (ice ? 0.37 : 0) * size,
            z - 0.15,
            size * 1.24,
            size * (ice ? 1.12 : 0.45),
            0,
            false,
            Math.max(0, Math.min(0.88, (life + 300 - age + delay) / 300)),
          )
        }
        if (t >= 1) return
        if (hit.result !== 'miss') pulse(chest, t, size * 3)
        const unit = (size / 80) * (event.delivery === 'touch' ? 0.8 : 1)
        strikeFrame(hit, angle, target, t, (row, index, x, y, w, h = w, a, mirror, alpha) => {
          this.stamp(
            this.cel(row, index),
            chest.x + (x - 72) * unit,
            chest.y + (y - 72) * unit,
            z + 0.08,
            w * unit,
            h * unit,
            a,
            mirror,
            alpha,
          )
        })
      })
    }
    this.invalidate()
  }

  cancel() {
    this.generation++
    for (const job of this.jobs) job.finish?.()
    this.jobs.length = 0
    this.paused = ''
    for (const sprite of this.pool) {
      sprite.visible = false
      sprite.texture = Texture.EMPTY
    }
    this.trimPool()
  }

  private trimPool() {
    while (this.pool.length > 128) this.pool.pop()!.destroy()
  }

  update() {
    for (const [id,marks] of this.residues) {
      const look=this.scene?.appearances.get(id)
      const body=look && this.pose(id,'magic')
      const place=(mark:Sprite|undefined,ward:boolean)=>{
        if (!mark) return
        mark.visible=!!(body && body.sprite.visible && (ward ? look?.warded : look?.burning))
        if (!mark.visible || !body) return
        const side=look?.east ? 1 : -1
        mark.position.set(body.chest.x+side*body.span*(ward ? .36 : -.31),
          ward ? body.chest.y : body.foot-body.height*.28)
        mark.scale.set(Math.min(.62,body.size*(ward ? .51 : .38))/spellPixels)
        mark.zIndex=body.z+.05
        mark.alpha=ward ? .75 : .96
      }
      place(marks.fire,false)
      place(marks.ward,true)
      for (const [index,mark] of marks.focus.entries()) {
        mark.visible = !!(body && body.sprite.visible && look?.focus?.[index])
        if (mark.visible && body) {
          const size = Math.min(.51, body.size*.44, body.height*.68/marks.focus.length)
          mark.position.set(body.chest.x + (look?.east ? -1 : 1)*body.span*.48, body.chest.y - body.height*.18 + index*size*.91)
          mark.scale.set(size/spellPixels)
          mark.zIndex = body.z+.05
          mark.alpha = .92
        }
      }
    }
    if (!this.jobs.length) return false
    this.used = 0
    const now = performance.now()
    this.jobs = this.jobs.filter((job) => {
      const age = (now - job.start) / job.scale
      if (age >= job.duration || job.ids.some((id) => !this.scene?.appearances.has(id))) {
        job.finish?.()
        return false
      }
      job.draw(age)
      return true
    })
    if (!this.jobs.length) this.trimPool()
    for (let i = this.used; i < this.pool.length; i++) {
      this.pool[i].visible = false
      this.pool[i].texture = Texture.EMPTY
    }
    return !!this.jobs.length
  }

  destroy() {
    this.dead = true
    this.reset()
    for (const frame of this.frames.values()) frame.destroy()
    for (const strip of this.spells.values()) {
      const source = strip[0].source
      for (const frame of strip) frame.destroy()
      source.destroy()
    }
    this.spells.clear()
    this.sheet?.destroy(true)
    this.glow?.destroy(true)
    void this.smoke?.then(frames => frames.forEach(frame => frame.destroy(true))).catch(() => {})
  }
}

function lightning(start: Point, end: Point, seed: number) {
  const dx = end.x - start.x, dy = end.y - start.y
  const distance = Math.max(.01, Math.hypot(dx,dy))
  const count = Math.min(48, Math.max(3, Math.ceil(distance*4)))
  const segments = []
  const segment = (from:Point,to:Point,at:number,fork=false) => {
    const across=to.x-from.x, down=to.y-from.y
    return {x:(to.x+from.x)/2,y:(to.y+from.y)/2,at,fork,
      angle:Math.atan2(down,across),length:Math.hypot(across,down)+.02}
  }
  let previous = start
  for (let index=0;index<count;index++) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    const at = (index+1)/count
    const offset = at === 1 ? 0 : (seed/4294967296-.5)*Math.min(.42,distance*.24)
    const next = { x:start.x+dx*at-dy*offset/distance, y:start.y+dy*at+dx*offset/distance }
    segments.push(segment(previous,next,at))
    if (index%8===4 && at<.83) {
      const side=offset<0 ? -1 : 1
      const reach=.26+.15*((seed>>>8)&255)/255
      const branch=(along:number,out:number)=>({x:next.x+(dx*along-dy*out*side)/distance,
        y:next.y+(dy*along+dx*out*side)/distance})
      const elbow=branch(.09,reach*.68)
      segments.push(segment(next,elbow,at,true),segment(elbow,branch(.31,reach),at,true))
    }
    previous = next
  }
  return segments
}
