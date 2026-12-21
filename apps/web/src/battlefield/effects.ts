import { ProjectedSprite, SpriteFrame } from './sprites'
import { narrativeSpells, type CombatEffect, type SpellVisual } from '@vagabond/domain/gm-combat-effect'
import { options } from './view-options'
import { weaponCanvas } from '../art/weapon-light'
import { playerGesture } from '../sheet/gm-gesture'
import { headroom } from '../art/pixels'
import { clips } from '../marionette/motion'
import { castSocket } from '../sheet/gm-impact-pose'
import { tempo } from '../sheet/gm-travel'
import { lightningEnd, spellWave } from '../sheet/gm-wave'
import { expression, type Element } from './spellcraft'
import { compose, type Actors } from './actors'
import type { Plates } from './plates'
import { actorBounds, type BattlefieldScene } from './scene'

type Point = { x: number; y: number }
export interface SpellCast {
  cues?: CombatEffect['cues']
  visual: Element
  spell?: SpellVisual
  mode?: CombatEffect['mode']
  guard?: boolean
  reduced?: boolean
  heal?: number
  drain?: CombatEffect['drain']
  gesture?: CombatEffect['gesture']
  physical?: boolean
  method?: CombatEffect['method']
  wave?: boolean
  crowded?: boolean
  field?: {
    shape: NonNullable<CombatEffect['field']>['shape']
    tiles: ReturnType<typeof spellWave>['tiles']
    offsetX: number
    offsetY: number
  }
  source: Point
  sourceFoot: number
  target: Point
  foot: number
  size: number
  release: number
  delay: number
  duration: number
  darts: number
  seed: number
  result: CombatEffect['result']
  critical: boolean
  lead: boolean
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
export type StateMark = { id: number; kind: 'burn' | 'frostburn' | 'ward' | 'focus' | 'rage' | 'hunter' | 'hex'; spell?: SpellVisual; at: Point; foot: number; size: number }

export class Effects {
  paused = ''
  spatialSpell?: (cast: SpellCast, age: number) => void
  stateMark?: (mark: StateMark) => void
  private marks = new Map<number, StateMark[]>()
  private seen = new Set<string>()
  private jobs: Animation[] = []
  private pool: ProjectedSprite[] = []
  private used = 0
  private dead = false
  private scene?: BattlefieldScene
  private board: HTMLElement
  private generation = 0
  private pieces: Plates
  private actors: Actors
  private invalidate: () => void
  constructor(board: HTMLElement, pieces: Plates, actors: Actors, invalidate: () => void) {
    this.board = board
    this.pieces = pieces
    this.actors = actors
    this.invalidate = invalidate
  }

  private stamp(
    texture: SpriteFrame,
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
    const sprite = this.pool[i] ?? (this.pool[i] = this.pieces.effect())
    sprite.visible = true
    sprite.texture = texture
    sprite.anchor.setScalar(0.5)
    sprite.position.set(x, y)
    sprite.rotation = angle
    sprite.scale.set((w * (mirror ? -1 : 1)) / texture.width, h / texture.height)
    sprite.alpha = alpha
    sprite.tint = color ?? 0xffffff
    sprite.additive = !!color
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

  reset() {
    this.cancel()
    this.scene = undefined
    this.marks.clear()
    this.seen.clear()
  }

  sync(scene: BattlefieldScene) {
    if (this.scene && this.scene.sceneId !== scene.sceneId) this.reset()
    this.scene = scene
    this.marks.clear()
    for (const [id, look] of scene.appearances) {
      if (look.remains || look.health === 0) continue
      const add = (kind: StateMark['kind'], spell?: SpellVisual) => {
        const marks = this.marks.get(id) ?? []
        marks.push({ id, kind, spell, at: { x: 0, y: 0 }, foot: 0, size: 0 })
        this.marks.set(id, marks)
      }
      if (look.burning) add(look.frostburn ? 'frostburn' : 'burn')
      if (look.warded) add('ward')
      if (look.marked) add('hunter')
      if (look.hexed) add('hex')
      if (look.rage) add('rage')
      for (const spell of look.focus ?? []) add('focus', spell)
    }
  }

  handle = (e: Event) => {
    e.preventDefault()
    void this.play((e as CustomEvent<CombatEffect>).detail).catch((error) =>
      console.warn('Combat art unavailable', error),
    )
  }

  private async play(event: CombatEffect) {
    const heal = event.cues?.includes('heal') ? event.recovered ?? 1 : undefined
    const reduced = !options.motion || options.quality === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.hidden || options.quality === 'off' || event.visual && narrativeSpells.has(event.visual)) return
    const generation = this.generation
    const imbued = event.method === 'imbue' && event.gesture && event.gesture !== 'cast' && !reduced
    const scene = this.scene
    if (!scene || this.dead || generation !== this.generation) return
    if (event.stamp?.sceneId && event.stamp.sceneId !== scene.sceneId) return
    const { damageType: type, attacker, targets, field, result, flight } = event
    const origin = this.pose(attacker, type)
    if (!origin && attacker) return
    const elapsed = event.stamp ? Math.max(0, Date.now() - event.stamp.time) : 0
    if (!Number.isFinite(elapsed) || elapsed >= 1500) return
    if (event.stamp) {
      const key = `${event.stamp.sceneId}:${event.stamp.eventId}:${event.stamp.seed}:${event.stamp.time}`
      if (this.seen.has(key)) return
      this.seen.add(key)
      if (this.seen.size > 512) this.seen.delete(this.seen.values().next().value!)
    }
    const start = performance.now() - elapsed,
      scale = tempo(this.board)
    const queue = (duration: number, ids: number[], draw: Animation['draw'], finish?: () => void) => {
      if (this.jobs.length >= 1024) this.jobs.shift()?.finish?.()
      this.jobs.push({ start, scale, duration, ids, draw, finish })
    }
    const wave = event.delivery === 'wave'
    const windup = event.visual && !imbued ? 320 : 100
    const gesture = (id: number, blockAt?: number) => {
      const rig = this.actors.art.get(id)?.player
      const kind = blockAt !== undefined ? 'block' : event.gesture ?? (flight && 'throw')
      if (!rig || !kind || event.delivery === 'wave' && blockAt === undefined) return
      const action = playerGesture(rig, event, kind)
      if (!action) return
      const { player, motion, hand, tip } = action
      const release = blockAt ?? windup
      const held = player.carry === 'front' ? [...scene.appearances].find(([, look]) =>
        look.attachment?.parent === id && look.attachment.pose === 'two-handed')?.[0] : undefined
      const source = this.actors.art.get(id)!
      const phases = [0,motion === 'Great axe' ? .4 : .28,.52,.76,.9]
      const owner = blockAt === undefined ? origin : this.pose(id,type)
      if (!owner) return
      const socket = (phase:number, end:boolean) => {
        const [across,down] = player.grip(player.frame(motion,phase,hand).rig,hand,end)
        return {x:(.5-owner.sprite.anchor.x)*source.canvas.width+(player.east ? -1 : 1)*(across-48),
          y:down+headroom-owner.sprite.anchor.y*source.canvas.height}
      }
      this.actors.interrupt(id, (release + 220) * scale)
      queue(release + 160, held === undefined ? [id] : [id, held], age => {
        if (this.actors.art.get(id) !== source) return
        const frame = age < release * .55 ? 0 : age < release ? 1 : age < release + 80 ? 2 : age < release + 120 ? 3 : 4
        const delta = this.actors.animate(this.board, this.pieces, id, player, motion, phases[frame], hand, kind)
        if (delta && held !== undefined) this.pieces.hold(held, delta)
      }, () => {
        if (held !== undefined && this.scene?.appearances.get(held)?.attachment?.parent === id)
          this.pieces.hold(held, { x: 0, y: 0, angle: 0 })
      })
      if (blockAt === undefined && origin) {
        const end = socket(.52,tip)
        const pixel = Math.abs(origin.sprite.scale.x)
        origin.cast = { x: origin.sprite.x + end.x*pixel, y: origin.sprite.y + end.y*pixel }
      }
      return release
    }
    const release = reduced ? 0 : gesture(attacker) ?? ((event.visual && !wave && !imbued) || event.cues?.includes('sneak-attack') ? windup : 0)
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
    const visual = expression(event)
    const owners = attacker ? [attacker] : []
    const common = {
      visual, spell: event.visual, mode: event.mode, wave, crowded: targets.length > 1 || event.followup, guard: event.guard, reduced, heal, cues:event.cues,
      drain: event.drain, gesture: event.gesture, physical: !event.visual && !heal,
      method: event.method ?? (event.delivery === 'touch' ? 'touch' : undefined),
      result, critical: !!event.critical && result !== 'miss', release,
      darts: Math.max(1, Math.min(10000, event.bolts ?? 1)), seed: event.stamp?.seed ?? attacker * 31,
    }
    if (field?.cells.length && result !== 'miss') {
      const valid = (point: Point) => Number.isInteger(point.x) && Number.isInteger(point.y) &&
        point.x >= 0 && point.y >= 0 && point.x < scene.columns && point.y < scene.rows
      if (!valid(field.origin) || field.cells.length > scene.columns * scene.rows || !field.cells.every(valid)) return
      const layout = spellWave(field, scene.light.ground)
      const end = field.shape === 'line' && visual === 'zap' ? lightningEnd(field, layout) : undefined
      const target = end ? { x: end.x, y: end.y - .46 } : { x: layout.ox, y: layout.oy }
      const area = { shape: field.shape, tiles: layout.tiles, offsetX: 0, offsetY: 0 }
      const cast: SpellCast = { ...common, source: origin?.cast ?? target, sourceFoot: origin?.foot ?? layout.oy,
        target, foot: end?.y ?? layout.oy, size: 1, delay: release, duration: reduced ? 220 : 710, lead: true, field: area }
      const guide = [field.shape === 'wall' ? 'line' : field.shape, field.origin.x, field.origin.y].join(',')
      const anchor = layout.aura && origin ? { x: origin.sprite.x, y: origin.sprite.y } : undefined
      this.paused = guide
      queue(release + cast.duration, owners, age => {
        const actor = anchor && this.pieces.actor(attacker)
        if (anchor && actor) {
          area.offsetX = actor.x - anchor.x
          area.offsetY = actor.y - anchor.y
        }
        this.spatialSpell?.(cast, age)
      }, () => { if (this.paused === guide) this.paused = '' })
    }
    if (origin && !field && !targets.length && event.visual) {
      const cast: SpellCast = { ...common, source: origin.cast, target: origin.cast, sourceFoot: origin.foot,
        foot: origin.foot, size: origin.size, lead: true, delay: release, duration: 180 }
      queue(release + cast.duration, owners, age => this.spatialSpell?.(cast, age))
    }
    let lead = !field && !wave && !event.followup
    for (const id of targets) {
      const target = this.pose(id, type)
      if (!target || !origin) continue
      const { chest, foot, size, z } = target
      const dx = chest.x - origin.cast.x
      const distance = Math.hypot(dx, chest.y - origin.cast.y)
      const ids = id === attacker ? owners : [...owners, id]
      const ranged = event.gesture === 'bow' || event.gesture === 'bullet' || event.gesture === 'bolt' || event.gesture === 'card'
      const direct = flight || heal || id === attacker || common.method === 'touch' || common.method === 'imbue' ||
        event.visual === 'blink' || event.visual === 'portal' || event.visual === 'raise' || result === 'miss' && !!event.visual
      const travel = !direct && (event.visual || ranged || event.delivery === 'remote') ?
        Math.min(300, (event.visual === 'missile' ? 148 : 80) + distance * 24) : 0
      let delay = reduced ? 0 : wave || field ? 455 : release + travel
      if (!reduced && flight && event.gesture !== 'card' && id === targets[0]) {
        const angle = Math.atan2(chest.y - origin.cast.y, dx)
        const east = dx > 0
        const blade = weaponCanvas(flight.prop, flight.element, east)
        if (blade) {
          const texture = SpriteFrame.from(blade)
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
          let unarmed: SpriteFrame | undefined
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
              texture.dispose()
              return
            }
            unarmed = SpriteFrame.from(canvas)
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
                  unarmed.height * body.scale.y).anchor.copy(body.anchor)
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
      react(id, delay)
      const duration = reduced ? 220 : heal ? 620 : result === 'miss' ? 210 : event.visual === 'missile' ? 205 :
        event.visual === 'raise' || event.drain ? 560 : event.visual ? 420 : 310
      const cast: SpellCast = { ...common, source: origin.cast, sourceFoot: origin.foot, target: chest, foot, size,
        delay, duration, lead, seed: common.seed + id, physical: common.physical && !flight }
      queue(delay + duration, ids, age => this.spatialSpell?.(cast, age))
      lead = false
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
      sprite.texture = SpriteFrame.white
    }
    this.trimPool()
  }

  private trimPool() {
    while (this.pool.length > 128) this.pool.pop()!.destroy()
  }

  update() {
    if (options.quality !== 'off') for (const [id, marks] of this.marks) {
      const body = this.pose(id, 'magic')
      if (!body?.sprite.visible) continue
      const side = this.scene?.appearances.get(id)?.east ? 1 : -1
      let index = 0
      for (const mark of marks) {
        mark.foot = body.foot
        mark.size = Math.min(.53, body.size * .4)
        mark.at.x = body.chest.x + side * body.span * (mark.kind === 'focus' ? -.46 : .38)
        mark.at.y = mark.kind === 'focus' ? body.chest.y - body.height * .19 + index++ * mark.size * .57 :
          mark.kind === 'ward' ? body.chest.y : body.foot - body.height * .24
        if (mark.kind === 'hunter' || mark.kind === 'hex') {
          mark.at.x = body.chest.x + (mark.kind === 'hex' ? -side : side) * body.span * .42
          mark.at.y = body.chest.y - body.height * .36
        }
        this.stateMark?.(mark)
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
      this.pool[i].texture = SpriteFrame.white
    }
    return !!this.jobs.length
  }

  destroy() {
    this.dead = true
    this.reset()
  }
}
