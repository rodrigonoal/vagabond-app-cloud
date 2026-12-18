import { Rectangle, Sprite, Texture } from 'pixi.js'
import smokeUrl from '../assets/form-smoke.svg'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { weaponCanvas } from '../art/weapon-light'
import { playerGesture } from '../sheet/gm-gesture'
import { projectile } from '../sheet/gm-projectile'
import { headroom } from '../art/pixels'
import { clips } from '../marionette/motion'
import { impactDuration } from '../sheet/GmCombatEffects'
import { castSocket } from '../sheet/gm-impact-pose'
import { tempo } from '../sheet/gm-travel'
import { combatAtlas, lights, rhythm, rows, strikeFrame, waveFrame } from '../sheet/gm-vfx'
import { wavePlan } from '../sheet/gm-wave'
import { compose, type Actors } from './actors'
import { paint, type Plates } from './plates'
import { actorBounds, type ActorBox, type BattlefieldScene } from './scene'

type Point = { x: number; y: number }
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
  private jobs: Animation[] = []
  private pool: Sprite[] = []
  private used = 0
  private dead = false
  private scene?: BattlefieldScene
  private priorArt?: Actors['art']
  private smoke?: Promise<Texture[]>
  private swaps = new Map<number, object>()
  private board: HTMLElement
  private pieces: Plates
  private actors: Actors
  private invalidate: () => void
  constructor(board: HTMLElement, pieces: Plates, actors: Actors, invalidate: () => void) {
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
    return this.sheet ? 4 * (this.sheet.width * this.sheet.height + 4096) : 0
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
    const chest = { x: x + width * 0.5, y: y + height * (width > height * 1.5 ? 0.6 : 0.56) }
    return {
      id,
      sprite,
      cast,
      chest,
      height,
      foot: y + height,
      size: Math.max(0.54, Math.min(1.7, Math.max(width, height) * 0.72)),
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

  sync(scene: BattlefieldScene) {
    const prior = this.scene
    const art = this.priorArt
    this.priorArt = this.actors.art
    this.scene = scene
    if (!prior) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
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
    await (this.loading ??= this.load())
    const scene = this.scene
    if (!scene || this.dead) return
    const { damageType: type, attacker, targets, field, result, flight } = event
    const origin = this.pose(attacker, type)
    if (!origin && attacker) return
    const start = performance.now(),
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
      this.actors.interrupt(id, (release + 220) * scale)
      queue(release + 160, held === undefined ? [id] : [id, held], age => {
        if (this.actors.art.get(id) !== source) return
        const phase = age < release * .55 ? 0 : age < release ? motion === 'Great axe' ? .4 : .28
          : age < release + 80 ? .52 : age < release + 120 ? .76 : .9
        const delta = this.actors.animate(this.board, this.pieces, id, player, motion, phase, hand, kind)
        if (delta && held !== undefined) this.pieces.hold(held, delta)
      }, () => {
        if (held !== undefined && this.scene?.appearances.get(held)?.attachment?.parent === id)
          this.pieces.hold(held, { x: 0, y: 0, angle: 0 })
      })
      if (blockAt === undefined && origin) {
        const [across, down] = player.grip(player.frame(motion, .52, hand).rig, hand, tip)
        const pixel = Math.abs(origin.sprite.scale.x)
        origin.cast = {
          x: origin.sprite.x + ((.5 - origin.sprite.anchor.x) * source.canvas.width + (player.east ? -1 : 1) * (across - 48)) * pixel,
          y: origin.sprite.y + (down + headroom - origin.sprite.anchor.y * source.canvas.height) * pixel,
        }
      }
      return release
    }
    const release = gesture(attacker) ?? 0
    const launch = (target: NonNullable<ReturnType<Effects['pose']>>) => {
      if (!origin || !release) return release
      const shot = projectile(event, origin, target, 1)
      if (!shot) return release
      const texture = Texture.from(shot.canvas, true)
      texture.source.scaleMode = 'nearest'
      const flash = shot.flash && Texture.from(shot.flash, true)
      const z = Math.max(origin.z, target.z) + .2
      queue(release + shot.duration, [attacker, target.id], age => {
        if (age < release) return
        const progress = (age - release) / shot.duration
        const distance = shot.touch ? 0 : progress
        this.stamp(texture, origin.cast.x + shot.dx * distance, origin.cast.y + shot.dy * distance, z,
          shot.span, shot.span * texture.height / texture.width, shot.angle + shot.spin * progress)
        if (flash) this.stamp(flash, origin.cast.x, origin.cast.y, z, .4, .4, 0, false,
          Math.min(progress / .12, (1 - progress) / .88))
      }, () => {
        texture.destroy(true)
        flash?.destroy(true)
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
            if (this.dead) {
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
              unarmed?.destroy(true)
              texture.destroy(true)
            },
          )
        }
      }
      if (!heal && actual && id !== attacker) {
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
      if (origin && event.visual === 'leech' && result !== 'miss' && result !== 'immune') {
        queue(delay + 640, ids, age => {
          const progress = (age - delay - 100) / 540
          if (progress < 0) return
          this.stamp(this.glow!, chest.x + (origin.chest.x - chest.x) * progress,
            chest.y + (origin.chest.y - chest.y) * progress - Math.sin(Math.PI * progress) * size * .5,
            Math.max(z, origin.z) + .2, .46, .46, 0, false, Math.sin(progress * Math.PI), '#74ffc0')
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

  update() {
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
    for (let i = this.used; i < this.pool.length; i++) {
      this.pool[i].visible = false
      this.pool[i].texture = Texture.EMPTY
    }
    return !!this.jobs.length
  }

  destroy() {
    this.dead = true
    for (const job of this.jobs) job.finish?.()
    for (const frame of this.frames.values()) frame.destroy()
    this.sheet?.destroy(true)
    this.glow?.destroy(true)
    void this.smoke?.then(frames => frames.forEach(frame => frame.destroy(true))).catch(() => {})
  }
}
