import { impactContact, actionTiming, contactGrace, lateContact, poseKey, recoilDuration, recoilPixels, takesHit } from './contact'
import { ProjectedSprite, SpriteFrame } from './sprites'
import { narrativeSpells, type CombatEffect, type SpellVisual } from '@vagabond/domain/gm-combat-effect'
import { options } from './view-options'
import type { ActiveAura } from '@vagabond/domain/gm-visual-status'
import { weaponCanvas } from '../art/weapon-light'
import { playerGesture } from '../sheet/gm-gesture'
import { headroom } from '../art/pixels'
import { clips } from '../marionette/motion'
import { castSocket } from '../sheet/gm-impact-pose'
import { tempo } from '../sheet/gm-travel'
import { coneFan, coneContact, lightningEnd, spellWave } from '../sheet/gm-wave'
import { expression, type Element } from './spellcraft'
import { compose, type Actors } from './actors'
import type { Plates } from './plates'
import { actorBounds, type BattlefieldScene } from './scene'
import { coneTravel, playerCone } from './player-wave'

type Point = { x: number; y: number }
export interface SpellCast {
  overhead?: number
  presentation?: boolean
  casterX?: number
  cues?: CombatEffect['cues']
  flourish?: CombatEffect['flourish']
  visual: Element
  spell?: SpellVisual
  mode?: CombatEffect['mode']
  guard?: boolean
  mitigated?: boolean
  reduced?: boolean
  heal?: number
  drain?: CombatEffect['drain']
  gesture?: CombatEffect['gesture']
  physical?: boolean
  method?: CombatEffect['method']
  wave?: boolean
  crowded?: boolean
  field?: {
    front?: ReturnType<typeof playerCone>
    fan?: ReturnType<typeof coneFan>
    shape: NonNullable<CombatEffect['field']>['shape']
    tiles: ReturnType<typeof spellWave>['tiles']
    extent: number
    heading: number
    halfWidth: number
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
  contact?: number
  draw: (age: number) => void
  finish?: () => void
  ids: number[]
}
type Kind = CombatEffect['damageType']
export type StateMark = { id: number; kind: 'turn' | 'burn' | 'frostburn' | 'ward' | 'focus' | 'rage' | 'hunter' | 'hex' | 'aura' | 'breath'; side?: number; spell?: SpellVisual; aura?:ActiveAura; at: Point; foot: number; size: number }

export class Effects {
  paused = ''
  spatialSpell?: (cast: SpellCast, age: number) => void
  stateMark?: (mark: StateMark) => void
  private marks = new Map<number, StateMark[]>()
  private seen = new Set<string>()
  private jobs: Animation[] = []
  private offsets = new Map<number, number>()
  private contacts = new Map<number, number>()
  readonly accents = new Map<ProjectedSprite,{color:number; strength:number; lean:number; scale:number; width?:number; opacity?:number; lift?:number}>()
  private wavefront?: { front?: ReturnType<typeof playerCone>; spell?: SpellVisual; fan?: ReturnType<typeof coneFan>; attacker: number; start: number; release: number; shape: string; x: number; y: number; extent: number; travel: number }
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
    const tip = tips?.find((t) => t.element === type) ??
      tips?.find((t) => t.staff) ??
      tips?.[0]
    const box = actorBounds.get(this.board)?.get(id)
    const cast = tip && box ? { x: tip.x + x - box.x, y: tip.y + y - box.y } :
      { x: x + width * socket.x, y: y + height * socket.y }
    const ink = box?.ink
    const left = box && ink ? sprite.x - box.width / 2 + ink.x - box.x : x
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

  attachments(id: number) {
    return this.marks.get(id)
  }

  contactTime(id: number) {
    const end = this.contacts.get(id)
    return end && this.jobs.some(job => job.contact !== undefined && job.ids.at(-1) === id)
      ? end + contactGrace : end
  }

  sync(scene: BattlefieldScene) {
    if (this.scene && this.scene.sceneId !== scene.sceneId) this.reset()
    this.scene = scene
    this.marks.clear()
    for (const [id, look] of scene.appearances) {
      if (look.remains || look.health === 0) continue
      const add = (kind: StateMark['kind'], spell?: SpellVisual, aura?:ActiveAura) => {
        const marks = this.marks.get(id) ?? []
        marks.push({ id, kind, spell, aura, at: { x: 0, y: 0 }, foot: 0, size: 0 })
        this.marks.set(id, marks)
      }
      if (look.burning) add(look.frostburn ? 'frostburn' : 'burn')
      if (look.warded) add('ward')
      if (look.marked) add('hunter')
      if (look.hexed) add('hex')
      if (look.turn) add('turn')
      if (look.rage) add('rage')
      if (look.breathReady) add('breath')
      for (const spell of look.focus ?? []) add('focus', spell)
      for (const aura of look.auras ?? []) add('aura', undefined, aura)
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
    const queue = (duration: number, ids: number[], draw: Animation['draw'], finish?: () => void, contact?: number) => {
      if (this.jobs.length >= 1024) this.jobs.shift()?.finish?.()
      this.jobs.push({ start, scale, duration, ids, draw, finish, contact })
    }
    const benefit = event.cues?.find(cue=>['inspiration','valor','resolve','step-up'].includes(cue))
    if (event.flourish?.sprite || benefit) {
      const style=event.flourish?.pattern ?? (benefit==='step-up'?'rush':benefit==='resolve'?'guard':'rally')
      const color=heal ? 0x64da91 : {rush:0x89ddce,guard:0x92bdff,rally:0xffcb62,strike:0xff8748,
        aim:0xffdf99,bind:0xcb7b99,craft:0xf5b061,pulse:0xc8b0ff}[style]
      const duration=reduced?240:525
      const participants=[...new Set([attacker,...targets])]
      queue(duration,participants,age=>{
        const phase=age/duration
        const pulse=reduced?.32:Math.sin(Math.PI*phase**.68)**2
        for(const id of participants){
          const sprite=this.pieces.actor(id)
          const look=this.scene?.appearances.get(id)
          if (!sprite?.visible || !look || look.remains || look.health===0) continue
          const acting=id===attacker
          const side=look.east?1:-1
          const bend=style==='rush'?-.15:style==='strike'?.14:style==='aim'?.055:style==='bind'?.08:0
          const stretch=style==='guard'?-.065:style==='rally'?.085:style==='rush'?-.04:.025
          this.accents.set(sprite,{color,strength:pulse*(acting?.97:.64),lean:reduced?0:side*pulse*bend*(acting?1:-.5),
            scale:reduced?1:1+pulse*stretch})
        }
      })
      this.invalidate()
      return
    }
    const wave = event.delivery === 'wave'
    const heavy = event.gesture === 'two' || event.gesture === 'bully' ||
      event.gesture === 'swing' && this.actors.art.get(attacker)?.player?.gear === 'axe'
    const presentation = !!this.board.closest('.gm-presentation')
    const timing = actionTiming(event, heavy)
    const windup = presentation && event.visual && event.method !== 'imbue' ? 192 : timing.release
    const recovery = timing.recovery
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
      const settle = blockAt === undefined ? recovery : 180
      const owner = blockAt === undefined ? origin : this.pose(id,type)
      if (!owner) return
      const socket = (phase:number, end:boolean) => {
        const [across,down] = player.grip(player.frame(motion,phase,hand).rig,hand,end)
        return {x:(.5-owner.sprite.anchor.x)*source.canvas.width+(player.east ? -1 : 1)*(across-48),
          y:down+headroom-owner.sprite.anchor.y*source.canvas.height}
      }
      this.actors.interrupt(id, (release + settle + 60) * scale)
      queue(release + settle, held === undefined ? [id] : [id, held], age => {
        if (this.actors.art.get(id) !== source) return
        const frame = poseKey(age, release, settle, motion === 'Great axe')
        const delta = this.actors.animate(this.board, this.pieces, id, player, motion, frame, hand, kind)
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
    const anticipates = (event.visual && !wave && !imbued) || event.cues?.includes('sneak-attack') ||
      field?.shape === 'cone' || (!wave && !field && !heal && attacker && !event.flourish)
    const release = reduced ? 0 : gesture(attacker) ?? (anticipates ? windup : 0)
    const react = (id: number, delay: number) => {
      if (reduced || heal) return
      if (event.guard) gesture(id, delay)
      if (takesHit(event, id)) {
        const motion = scene.appearances.get(id)?.health === 0 ? 'Defeat' : 'Hit'
        const duration = clips[motion].duration
        const side = (this.pieces.actor(id)?.x ?? 0) < (origin?.sprite.x ?? 0) ? -1 : 1
        this.actors.interrupt(id, (delay + duration + 60) * scale)
        queue(delay + duration, [id], age => {
          const rig = this.actors.art.get(id)?.player
          const sprite = this.pieces.actor(id)
          if (age < delay || !sprite) return
          if (age < delay + recoilDuration) {
            const pixel = Math.abs(sprite.scale.x)
            this.offsets.set(id, side * recoilPixels(age - delay, presentation) * pixel)
          }
          if (rig && !event.guard) this.actors.animate(this.board, this.pieces, id, rig, motion, Math.floor((age - delay) / duration * 12) / 12)
        }, undefined, delay)
      }
    }
    const visual = expression(event)
    const owners = attacker ? [attacker] : []
    const common = {
      presentation, casterX: origin?.sprite.x,
      visual, spell: event.visual, mode: event.mode, wave, crowded: targets.length > 1 || event.followup, guard: event.guard, reduced, heal, cues:event.cues,
      flourish:event.flourish, drain: event.drain, gesture: event.gesture, physical: !event.visual && !heal && !event.flourish,
      method: event.method ?? (event.delivery === 'touch' ? 'touch' : undefined),
      result, critical: !!event.critical && result !== 'miss', release,
      darts: Math.max(1, Math.min(10000, event.bolts ?? 1)), seed: event.stamp?.seed ?? attacker * 31,
    }
    if (field?.cells.length && result !== 'miss') {
      const valid = (point: Point) => Number.isInteger(point.x) && Number.isInteger(point.y) &&
        point.x >= 0 && point.y >= 0 && point.x < scene.columns && point.y < scene.rows
      if (!valid(field.origin) || field.cells.length > scene.columns * scene.rows || !field.cells.every(valid)) return
      const caster = field.shape === 'aura' || field.cone ? scene.placement.positioned.find(t => t.id === attacker) : undefined
      const layout = spellWave(field, scene.light.ground, caster)
      const lightning = field.shape === 'line' && visual === 'zap'
      const end = lightning ? lightningEnd(field, layout) : undefined
      const target = end ? { x: end.x, y: end.y - .46 } : { x: layout.ox, y: layout.oy }
      const fan = !event.visual && field.cone ? coneFan(field, caster) : undefined
      if (fan && origin) {
        const sprite = origin.sprite
        const w = sprite.texture.width
        const nose = this.actors.snout(attacker, w)
        const source = scene.appearances.get(attacker)?.sprite
        // The small hatchling's head sits high and close to its centerline.
        // The generic long-neck dragon socket lands by its feet.
        if (source && 'id' in source && source.id === 'dragon-hatchling') {
          origin.cast = { x: origin.chest.x + (scene.appearances.get(attacker)?.east ? 1 : -1) * origin.span * .13,
            y: origin.foot - origin.height * .76 }
        } else if (nose !== undefined) origin.cast = {
          x: sprite.x + (nose % w + .5 - w / 2) * sprite.scale.x,
          y: sprite.y + (Math.floor(nose / w) + .5 - sprite.anchor.y * sprite.texture.height) * sprite.scale.y,
        }
      }
      const front = presentation && (event.visual === 'freeze' || event.visual === 'burn') && field.shape === 'cone' ? playerCone(field) : undefined
      const area = { front, fan, shape: field.shape, tiles: layout.tiles, offsetX: 0, offsetY: 0,
        extent: layout.extent, halfWidth: layout.radius + .35, heading: layout.axis }
      this.wavefront = { front, spell: event.visual, fan, attacker, start, release, shape: field.shape, x: layout.ox, y: layout.oy, extent: layout.extent,
        travel: field.shape === 'sphere' ? visual === 'zap' ? 105 : 195 : 0 }
      const cast: SpellCast = { ...common, source: origin?.cast ?? target, sourceFoot: origin?.foot ?? layout.oy,
        target, foot: end?.y ?? layout.oy, size: 1, delay: release, duration: reduced ? 220 : front ? coneTravel + 240 : layout.aura ? 1100 : field.shape==='line' && !lightning ? 920 : 710, lead: true, field: area }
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
      // One failed area cast dissolves at its source, regardless of mark count.
      if (presentation && event.visual && result === 'miss' && !wave && !lead) break
      const target = this.pose(id, type)
      if (!target || !origin) continue
      const { chest, foot, size, z } = target
      const startX = target.sprite.x, startY = target.sprite.y
      const chestX = chest.x, chestY = chest.y
      const dx = chest.x - origin.cast.x
      const distance = Math.hypot(dx, chest.y - origin.cast.y)
      const ids = id === attacker ? owners : [...owners, id]
      const ranged = event.gesture === 'bow' || event.gesture === 'bullet' || event.gesture === 'bolt' || event.gesture === 'card'
      const direct = flight || heal || id === attacker || common.method === 'touch' || common.method === 'imbue' ||
        event.visual === 'blink' || event.visual === 'portal' || event.visual === 'raise' || result === 'miss' && !!event.visual
      const travel = !direct && (event.visual || ranged || event.delivery === 'remote') ?
        Math.min(300, Math.max(presentation && event.visual ? 180 : 0, (event.visual === 'missile' ? 148 : 80) + distance * 24)) : 0
      let delay = reduced ? 0 : wave || field ? 455 : release + travel
      const fieldCast = this.wavefront
      if (!reduced && wave && fieldCast && fieldCast.attacker === attacker && (!presentation || fieldCast.spell === event.visual) &&
          (fieldCast.shape === common.method || fieldCast.fan && !common.spell) && Math.abs(start - fieldCast.start) < 250) {
        const { front, fan, shape, extent, travel } = fieldCast
        const fraction = Math.min(1, Math.hypot(chest.x - fieldCast.x, (foot - fieldCast.y) / scene.pitch) / extent)
        const token = (front || fan) && scene.placement.positioned.find(t => t.id === id)
        const arrival = token && fan?.arrival.get(token.x + ',' + token.y)
        const propagation = front && token ? front.contact(token) : shape === 'cone' ? coneContact(arrival ?? fraction) :
          shape === 'sphere' ? (710 - travel) * .79 * (1 - (1 - fraction) ** (1 / 2.2)) :
          shape === 'aura' ? 429 * (1 - Math.cbrt(1 - fraction)) : shape === 'line' && visual !== 'zap' ? 95 : undefined
        if (propagation !== undefined) delay = Math.max(0, (fieldCast.start - start) / scale + fieldCast.release + travel + propagation)
      }
      if (!reduced) impactContact.set(event, Math.max(impactContact.get(event) ?? 0, start + delay * scale))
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
          impactContact.set(event, start + delay * scale)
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
              if (unarmed && !body.destroyed && this.actors.art.get(attacker) === source && (!release || age >= release + recovery)) {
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
      if (!reduced && takesHit(event, id) && !heal) {
        this.contacts.set(id, Math.max(this.contacts.get(id) ?? 0, start + (delay + recoilDuration) * scale))
      }
      react(id, delay)
      const duration = reduced ? 220 : heal ? 620 : result === 'miss' ? 210 : presentation && event.visual === 'freeze' ? 280 : event.visual === 'missile' ? 205 :
        event.visual === 'raise' || event.drain ? 560 : event.visual ? 420 : 310
      const cast: SpellCast = { ...common, source: origin.cast, sourceFoot: origin.foot, target: chest, foot, size,
        mitigated: event.hurt !== undefined ? !event.hurt.includes(id) :
          result === 'contact' && (event.guard || event.cues?.includes('armor')),
        delay, duration, lead, seed: common.seed + id, physical: common.physical && !flight }
      // A side motif must not mark the adjacent miniature as the recipient.
      if (cast.spell && !cast.wave && cast.mode !== 'damage') {
        const reach = .89 * Math.min(.91, size * .85)
        for (const [other, look] of scene.appearances) {
          if (other === id || look.remains || look.health === 0) continue
          const neighbor = this.pieces.actor(other)
          if (!neighbor || !neighbor.visible || neighbor.x <= chest.x) continue
          if (Math.abs(neighbor.x - chest.x - reach) < neighbor.width * .5 + reach * .45
            && Math.abs(neighbor.y - foot) < scene.pitch * .75) {
            cast.overhead = target.height
            break
          }
        }
      }
      const respond = !reduced && event.mode!=='damage' && !event.drain &&
        (result==='contact'||result==='damage'||result==='weak') && common.method!=='imbue' && common.method!=='aura' && event.visual
      queue(delay + duration, ids, age => {
        // Follow a travelling recipient through contact without shifting the
        // resolved area or accumulating the visual recoil on the next frame.
        const sprite = this.pieces.actor(id)
        if (sprite) {
          chest.x = chestX + sprite.x - startX
          chest.y = chestY + sprite.y - startY
          cast.foot = foot + sprite.y - startY
        }
        if(respond && age>=delay) this.spellPose(id,respond,(age-delay)/duration)
        this.spatialSpell?.(cast, age)
      }, undefined, !reduced && takesHit(event, id) ? delay : undefined)
      lead = false
    }
    this.invalidate()
  }

  private spellPose(id:number, spell:SpellVisual, phase:number) {
    const sprite=this.pieces.actor(id)
    const look=this.scene?.appearances.get(id)
    if(!sprite?.visible || !look || look.remains || look.health===0) return
    const pulse=Math.min(1,phase*5,(1-phase)*3.6)
    const side=look.east?1:-1
    const pose={color:0xffffff,strength:0,scale:1,lean:0,width:1,opacity:1,lift:0}
    switch(spell) {
      case 'shrink': pose.scale=pose.width=1-.4*pulse; break
      case 'levitate': pose.lift=.19*pulse; break
      case 'kinesis': pose.lift=.23*pulse; pose.lean=side*.19*pulse; break
      case 'sleep': pose.scale=1-.19*pulse; pose.lean=side*.26*pulse; break
      case 'fear': pose.lean=-side*.18*pulse; break
      case 'fade': case 'blink': case 'mirage':
        pose.opacity=1-(spell==='mirage'?.4:.74)*pulse
        pose.width=1-(spell==='blink'?.49:.09)*pulse
        break
      case 'apoplex': pose.color=0xff4020; pose.strength=.87*pulse; pose.lean=side*.075*pulse; break
      case 'enflesh': pose.color=0xfc7e62; pose.strength=.66*pulse; break
      case 'hymn': case 'cure': case 'life': pose.color=0x84ffda; pose.strength=.49*pulse; break
      case 'tempo': pose.lean=side*.15*pulse*Math.sin(phase*12); break
      case 'polymorph': pose.width=1+.18*pulse; pose.scale=1-.17*pulse; break
      default:return
    }
    this.accents.set(sprite,pose)
  }

  cancel() {
    this.generation++
    this.accents.clear()
    this.restore()
    this.contacts.clear()
    this.wavefront = undefined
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
    const now = performance.now()
    this.accents.clear()
    for (const [id, until] of this.contacts) if (until + contactGrace <= now || !this.scene?.appearances.has(id)) this.contacts.delete(id)
    if (this.jobs.length) this.advance(now)
    this.actors.end(this.pieces)
    for (const [id, x] of this.offsets) this.pieces.recoil(id, x)
    if (options.quality !== 'off') for (const [id, marks] of this.marks) {
      const body = this.pose(id, 'magic')
      if (!body?.sprite.visible) continue
      const side = (this.scene?.appearances.get(id)?.east ? 1 : -1) * Math.sign(body.sprite.scale.x)
      let index = 0
      for (const mark of marks) {
        mark.foot = body.foot
        mark.size = Math.min(.53, body.size * .4)
        mark.at.x = body.chest.x + side * body.span * (mark.kind === 'focus' ? -.46 : .38)
        mark.at.y = mark.kind === 'focus' ? body.chest.y - body.height * .19 + index++ * mark.size * .57 :
          mark.kind === 'ward' ? body.chest.y : body.foot - body.height * .24
        if (mark.kind === 'breath') {
          const sprite = body.sprite, width = sprite.texture.width
          const nose = this.actors.snout(id, width)
          if (nose === undefined) continue
          mark.side = side
          mark.at.x = sprite.x + (nose % width + .5 - width / 2) * sprite.scale.x
          mark.at.y = sprite.y + (Math.floor(nose / width) + .5 - sprite.anchor.y * sprite.texture.height) * sprite.scale.y
        } else if (mark.kind === 'turn' || mark.kind === 'rage' || mark.kind === 'focus' || mark.kind === 'ward') {
          mark.at.x = body.sprite.x + (mark.kind === 'focus' ? side * (.31 + .17 * (index-1)) : 0)
          mark.at.y = mark.foot = body.foot
        } else if (mark.kind === 'aura') {
          mark.at.x = body.sprite.x
          mark.at.y = mark.foot = body.foot - .38 * (this.scene?.pitch ?? 1)
        } else if (mark.kind === 'hunter' || mark.kind === 'hex') {
          mark.at.x = body.chest.x + (mark.kind === 'hex' ? -side : side) * body.span * .42
          mark.at.y = body.chest.y - body.height * .36
        }
        this.stateMark?.(mark)
      }
    }
    return !!this.jobs.length
  }

  restore() {
    this.pieces.restoreRecoil()
    this.offsets.clear()
  }

  private advance(now: number) {
    this.used = 0
    this.jobs = this.jobs.filter((job) => {
      let age = (now - job.start) / job.scale
      if (job.contact !== undefined && age >= job.contact) {
        const late = lateContact(age, job.contact)
        if (late) {
          job.start += late * job.scale
          age -= late
          const id = job.ids.at(-1)!
          this.contacts.set(id, Math.max(this.contacts.get(id) ?? 0, now + recoilDuration * job.scale))
        }
        job.contact = undefined
      }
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

  }

  destroy() {
    this.dead = true
    this.reset()
  }
}
