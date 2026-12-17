import { Rectangle, Sprite, Texture } from 'pixi.js'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { weaponCanvas } from '../art/weapon-light'
import { impactDuration } from '../sheet/GmCombatEffects'
import { castSocket } from '../sheet/gm-impact-pose'
import { tempo } from '../sheet/gm-travel'
import { combatAtlas, lights, rhythm, rows, strikeFrame, waveFrame } from '../sheet/gm-vfx'
import { wavePlan } from '../sheet/gm-wave'
import { compose, type Actors } from './actors'
import { paint, type Plates } from './plates'
import type { BattlefieldScene } from './scene'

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

  sync(scene: BattlefieldScene) {
    const prior = this.scene
    this.scene = scene
    if (!prior) return
    for (const [id, look] of scene.appearances) {
      const before = prior.appearances.get(id)?.health
      if (before == null || look.health == null || look.health <= before || look.remains) continue
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) continue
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
        duration,
        attacker ? [attacker] : [],
        (age) => {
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
      if (flight && origin && id === targets[0]) {
        const east = dx > 0
        const blade = weaponCanvas(flight.prop, flight.element, east)
        if (blade) {
          const texture = Texture.from(blade, true)
          texture.source.scaleMode = 'nearest'
          const look = scene.appearances.get(attacker)!
          const sign = (flight.hand === 'left' ? 1 : -1) * (look.east ? -1 : 1)
          const a = { x: origin.chest.x + sign * origin.size * 0.39, y: origin.chest.y + 0.06 }
          const u = chest.x - a.x,
            v = chest.y - a.y - (result === 'miss' ? size * 0.62 : 0)
          const travel = Math.min(500, 180 + Math.hypot(u, v) * 37)
          const spin = ['knife', 'spear'].includes(flight.prop) ? 0 : Math.PI * 2
          const end = 126 + travel + (flight.returning ? 88 + travel : 0)
          delay = 126 + travel
          let unarmed: Texture | undefined
          let hidden = false
          const body = origin.sprite,
            held = body.texture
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
              if (age < 126) return
              if (unarmed && !body.destroyed && body.texture === held) {
                hidden = true
                this.pieces.release(attacker, flight.hand, true)
                this.stamp(unarmed, body.x, body.y, body.zIndex, body.width, body.height).anchor.copyFrom(body.anchor)
              }
              const back = age > delay + 88,
                p = Math.min(1, back ? (end - age) / travel : (age - 126) / travel)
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
      if (!field && !flight && type === 'shock' && result !== 'miss' && event.delivery !== 'touch' && distance > 0.55) {
        const n = Math.ceil(distance / 2.6)
        queue(380, ids, (age) => {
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
  }
}
