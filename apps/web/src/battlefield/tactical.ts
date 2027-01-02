import { projectedArea } from './area'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { Textures } from './textures'
import { GuideMesh } from '../battlefield3d/guides'
import { ProjectedSprite } from './sprites'
import { gmAreaCoverage, type GmArea } from '@vagabond/domain/gm-area-geometry'
import { gmCellCenter, gmFootprintCells, hexRadius, type GmPoint } from '@vagabond/domain/gm-grid'
import type { GmOverlay } from '@vagabond/domain/gm-table'
import type { Ground } from '../sheet/GmRelief'
import type { FlankLayer } from '../sheet/GmFlanks'

type Area = GmArea & Partial<Pick<GmOverlay, 'color' | 'opacity'>>
export type Aim = { area: GmArea; liftAt: GmPoint }
type Box = GmPoint & { width?: number; height?: number }
type Footprint = Parameters<typeof gmFootprintCells>[0]

export type Guides = {
  cast?: { area?: GmArea; marks: readonly Footprint[]; cubes?:GmArea['origin'][]; player?: boolean }
  coverage?: { columns: number; conditions: string[] }
  movement?: readonly GmPoint[]
  underFigures?: boolean
  surfaces?: readonly { kind: 'shade' | 'adhere' | 'sprout' | 'erupt' | 'goop' | 'portal'; side?: number; cells: GmPoint[] }[]
  range?: readonly GmPoint[]
  blocked?: readonly GmPoint[]
  cover?: readonly GmPoint[]
  concealed?: readonly GmPoint[]
  highlights?: readonly (GmPoint & { tone: string })[]
  areas: Area[]
  threats: Parameters<typeof FlankLayer>[0]['threats']
  inspect?: Box
  cursor?: GmPoint
  prop?: keyof typeof gmScenery
  placing?: Footprint
  selection?: Box
  start?: GmPoint
  ruler?: GmPoint
  path?: { valid: boolean; points: GmPoint[] }
  targets?: { id: number; state: 'selected' | 'aim' | 'range'; cells: GmPoint[] }[]
}

const hues: Record<GmOverlay['color'], number> = {
  green: 0x399a70,
  red: 0xe75646,
  blue: 0x528add,
  purple: 0xa970e2,
  amber: 0xe8a04a,
  ink: 0x443353,
  teal: 0x229994,
  rose: 0xd75676,
  copper: 0xc37246,
  olive: 0x8c973f,
  gold: 0xe1b336,
  cyan: 0x41c8e3,
  walnut: 0x865637,
  navy: 0x244388,
  fuchsia: 0xdd4691,
  steel: 0x7093aa,
  indigo: 0x765ad7,
  berry: 0xb74467,
  ocher: 0xca8741,
}
const tones: Record<string, number> = {
  movement: 0x4fe9a3,
  range: 0xae87f6,
  blocked: 0xd62d45,
  cover: 0xffbb60,
  concealed: 0x161429,
  reachable: 0x5deea1,
  difficult: 0xffac3d,
  wall: 0xe45962,
  'spell-target': 0xdf8eff,
  'spell-eligible': 0x8cc1ff,
  'enemy-area': 0xff6759,
  search: 0xffd484,
  'trap-clue': 0xf78955,
  antimagic: 0x9996db,
}

export function hexCell(graphics: GuideMesh, point: GmPoint, pitch: number) {
  const center = gmCellCenter(point, true)
  const left = center.x - .5, right = center.x + .5, row = center.y * pitch
  const radius = hexRadius * pitch
  return graphics.poly([center.x, row - radius, right, row - radius / 2, right, row + radius / 2,
    center.x, row + radius, left, row + radius / 2, left, row - radius / 2])
}

// This layer consumes the same cells and previews as the inspector. It never
// determines reach, eligibility, route validity or the outcome of an attack.
export class Tactical {
  preview = new GuideMesh()
  private lastAim?: Aim
  private aimCell = 0
  private aimGround?: Ground
  aim(next:Aim | undefined,ground:Ground,cell:number) {
    if (this.lastAim === next && this.aimCell === cell && this.aimGround === ground) return
    this.lastAim = next
    this.aimCell = cell
    this.aimGround = ground
    this.preview.clear()
    if (next) this.drawArea(this.preview,next.area,ground,cell,next.liftAt)
  }
  ghost = new ProjectedSprite()
  surfaces = new GuideMesh()
  spell = new GuideMesh()
  floor = new GuideMesh()
  over = new GuideMesh()
  private key = ''
  private hover = ''
  private plan?: Guides
  private cell = 0
  private paused = ''
  private ground?: Ground
  constructor() {
    this.ghost.anchor.set(0.5, 1)
    this.ghost.alpha = 0.68
  }

  placement({ prop, placing }: Guides, ground: Ground, textures: Textures, invalidate: () => void) {
    this.active = prop
    const g = this.ghost
    g.visible = false
    if (!prop || !placing) return
    g.position.set(
      placing.x + (placing.width ?? 1) / 2,
      (placing.y - ground.shift(placing) + (placing.height ?? 1) - 0.1) * ground.pitch,
    )
    const entry = textures.image(prop)
    void entry.ready
      .then((texture) => {
        if (!g.destroyed && !texture.disposed && this.active === prop) {
          g.texture = texture
          g.scale.setScalar(gmScenery[prop].width / texture.width)
          g.visible = true
          invalidate()
        }
      })
      .catch(() => {}) // Footprint stays usable if the preview image is missing.
  }
  active?: Guides['prop']
  update(plan: Guides, ground: Ground, cell: number, paused: string, hover: string, hex: boolean) {
    if (
      this.plan === plan &&
      this.hover === hover &&
      this.cell === cell &&
      this.ground === ground &&
      this.paused === paused
    )
      return
    this.hover = hover
    this.plan = plan
    this.cell = cell
    this.paused = paused
    const key = JSON.stringify(plan)
    const unit = Math.max(0.012, Math.min(0.07, 1.8 / cell))
    const stamp = key + '/' + unit + '/' + paused + '/' + hover + '/' + hex
    if (stamp === this.key && ground === this.ground) return
    this.key = stamp
    this.ground = ground
    const floor = this.floor.clear(),
      over = this.over.clear()
    const { pitch, shift } = ground
    const surfaces = this.surfaces.clear()
    // Ground spells and movement must remain behind the actor batch even
    // while figures travel between cells. Never tint an entire miniature.
    const palette = { shade: [0x100b23, 0xcbacff], adhere: [0xcc771a, 0xffdf77], sprout: [0x356926, 0xdbec74],
      erupt: [0xc53911, 0xffb24c], goop: [0x15995b, 0x8bff9a] }
    for (const {kind, cells, side = 1} of plan.surfaces ?? []) {
      if (kind === 'portal') {
        for (const p of cells) {
          const x = p.x + side / 2, y = (p.y + side / 2 - shift(p)) * pitch
          const ring = (radius: number) => surfaces.ellipse(x, y, radius * side, radius * side * pitch)
          ring(.5).fill({ color: 0x372389, alpha: .93 }).stroke({ color: 0x6542d6, width: 2 * unit })
          ring(.44).stroke({ color: 0x99f4ff, width: 1.8 * unit })
          ring(.32).fill({ color: 0x7155db, alpha: .75 }).stroke({ color: 0xbe95ff, width: unit })
        }
        continue
      }
      const [color, rim] = palette[kind]
      const heights = new Map(cells.map(p => [p.x + ',' + p.y, shift(p)]))
      for (const p of cells) surfaces.rect(p.x, (p.y - shift(p)) * pitch, 1, pitch)
      surfaces.fill({ color, alpha: kind === 'shade' ? .85 : .68 })
      if (kind !== 'shade') for (const p of cells) {
        const y = (p.y - shift(p)) * pitch
        for (const u of [.17, .51]) {
          const left = p.x + u
          const a = kind === 'sprout' || kind === 'erupt' ? .85 : .15
          surfaces.moveTo(left, y + a * pitch).lineTo(left + .32, y + (1 - a) * pitch)
        }
      }
      surfaces.stroke({ color: rim, alpha: .57, width: unit * 1.25 })
      for (const p of cells) {
        const h = shift(p), x = p.x, y = (p.y - h) * pitch
        if (heights.get(x + ',' + (p.y - 1)) !== h) surfaces.moveTo(x, y).lineTo(x + 1, y)
        if (heights.get(x + ',' + (p.y + 1)) !== h) surfaces.moveTo(x, y + pitch).lineTo(x + 1, y + pitch)
        if (heights.get((x - 1) + ',' + p.y) !== h) surfaces.moveTo(x, y).lineTo(x, y + pitch)
        if (heights.get((x + 1) + ',' + p.y) !== h) surfaces.moveTo(x + 1, y).lineTo(x + 1, y + pitch)
      }
      surfaces.stroke({ color: 0x201806, alpha: .75, width: unit * 2.4 }).stroke({ color: rim, alpha: 1, width: unit * 1.2 })
    }
    const spell = this.spell.clear()
    const area = plan.cast?.area
    const player = plan.cast?.player
    // Composition draws the actor batch at 1. Keep the public footprint
    // under the figures and the GM's targeting tools above them.
    spell.mesh.renderOrder = player || plan.underFigures ? .5 : 1.5
    const shape = plan.cast?.cubes ? {cells:plan.cast.cubes.map(cell=>({x:cell.x,y:cell.y-ground.shift(cell)}))}
      : area && projectedArea(area, ground, area.origin, player ? 'straight' : 'arc')
    const edge = { color:0xffe6a3, alpha:.94, width:unit }
    const wash = player ? { color:0x42c7ff, alpha:.23 } : { color:0xfab951, alpha:.14 }
    if (shape) {
      if (shape.cells) {
        // Fill joined cubes, tracing only exposed edges (also handles partial rows).
        const cells = new Set(shape.cells.map(p => p.x+','+Math.round(p.y)))
        for (const {x,y} of shape.cells) spell.rect(x,y*pitch,1,pitch)
        spell.fill(wash)
        for (const {x,y} of shape.cells) {
          const row = Math.round(y)
          if (!cells.has(x+','+(row-1))) spell.moveTo(x,y*pitch).lineTo(x+1,y*pitch)
          if (!cells.has(x+','+(row+1))) spell.moveTo(x,(y+1)*pitch).lineTo(x+1,(y+1)*pitch)
          if (!cells.has((x-1)+','+row)) spell.moveTo(x,y*pitch).lineTo(x,(y+1)*pitch)
          if (!cells.has((x+1)+','+row)) spell.moveTo(x+1,y*pitch).lineTo(x+1,(y+1)*pitch)
        }
      } else {
        if (shape.points) spell.poly(shape.points)
        else if (shape.round) spell.ellipse(shape.x,shape.y,shape.w/2,shape.h/2)
        else spell.rect(shape.x-shape.w/2,shape.y-shape.h/2,shape.w,shape.h)
        spell.fill(wash)
      }
      if (player) {
        // Keep the edge readable on both snow and dark terrain. These layers
        // share one mesh and stay still for the entire discussion.
        spell.stroke({color:0x36caff,alpha:.22,width:unit*5})
          .stroke({color:0x102342,alpha:.8,width:unit*2.7})
          .stroke({color:0xaffbff,alpha:1,width:unit*1.35})
        // GuideMesh strokes each segment independently. Cap the joins.
        if (shape.points) {
          for (let i = 0; i < shape.points.length; i += 2)
            spell.circle(shape.points[i], shape.points[i+1], unit*.72)
          spell.fill(0xaffbff)
        }
        if (area && (area.tool === 'cone' || area.tool === 'line' || area.tool === 'aura')) {
          const x = area.origin.x + .5, y = (area.origin.y + .74 - shift(area.origin)) * pitch
          spell.ellipse(x,y,.55,.39*pitch).fill({color:0x44caff,alpha:.16})
          spell.ellipse(x,y,.46,.29*pitch).fill({color:0x61eaff,alpha:.2})
            .stroke({color:0x4adbff,alpha:.4,width:unit*3})
            .stroke({color:0xd9ffff,alpha:.96,width:unit})
        }
      } else {
        spell.stroke(edge)
      }
    }
    for (const token of plan.cast?.marks ?? []) {
      const w=token.width ?? 1, h=token.height ?? 1
      const center=gmCellCenter(token,hex)
      if (player) {
        const x = center.x + (w-1)/2
        const y = (center.y + (h-1)/2 + (hex ? 0 : .21) - ground.base(token,token)) * pitch
        spell.ellipse(x,y,w*.42,h*.30*pitch).fill({color:0xffc45a,alpha:.22})
          .stroke({color:0x35203e,alpha:.93,width:unit*2.9})
          .stroke({color:0xffdf84,alpha:1,width:unit*1.5})
        continue
      }
      spell.ellipse(center.x+(w-1)/2,(center.y+(h-1)/2-shift(token))*pitch,w*.47,h*.43*pitch)
        .fill({color:0xffeb9f,alpha:.12}).stroke({color:0x37253d,alpha:.76,width:unit*2.35}).stroke(edge)
    }
    const box = (g: GuideMesh, p: Box) => hex ? hexCell(g, p, pitch) : g.rect(p.x, (p.y - shift(p)) * pitch, p.width ?? 1, (p.height ?? 1) * pitch)
    if (plan.coverage) {
      const { columns, conditions } = plan.coverage
      for (const [condition, color] of [
        ['lit', 0xffc354],
        ['dim', 0xa2c6fc],
        ['dark', 0x120f34],
      ] as const) {
        conditions.forEach((value, i) => {
          if (value === condition) box(floor, { x: i % columns, y: Math.floor(i / columns) })
        })
        floor.fill({ color, alpha: condition === 'dark' ? 0.29 : 0.36 })
      }
    }
    for (const kind of ['movement', 'range', 'blocked', 'cover', 'concealed'] as const) {
      const cells = plan[kind]
      if (!cells?.length) continue
      // A projected movement grid lies on the floor, leaving tall heads
      // visible even when the square directly north is reachable.
      const layer = kind === 'movement' && plan.underFigures ? spell : floor
      for (const p of cells) box(layer, p)
      layer.fill({ color: tones[kind], alpha: kind === 'concealed' ? 0.66 : kind === 'movement' ? 0.14 : 0.24 })
      if (kind === 'movement') layer.stroke({ color: 0x97eac6, alpha: 0.32, width: unit * 0.65 })
    }
    for (const p of plan.highlights ?? []) {
      const color = tones[p.tone] ?? 0xffd582
      const layer = plan.underFigures && (p.tone === 'spell-target' || p.tone === 'reachable') ? spell : floor
      box(layer, p).fill({ color, alpha: 0.31 }).stroke({ width: unit, color, alpha: 0.88 })
    }
    for (const area of plan.areas) {
      if ([area.tool, area.origin.x, area.origin.y].join(',') === paused) continue
      this.drawArea(over,area,ground,cell)
      if (ground.relief?.length) {
        const color = area.color ? hues[area.color] : 0x56b5ce, opacity = area.opacity ?? 1
        const inside = gmAreaCoverage(area)
        if (inside) for (const p of ground.relief) if (inside(p)) box(floor, p).fill({ color, alpha: opacity * 0.33 })
      }
    }
    if (plan.path?.points.length) {
      const route = plan.path.points.flatMap((p) => [p.x, p.y * pitch])
      over.poly(route, false).stroke({ color: 0x18162c, width: 0.13, alpha: 0.84 })
      over.poly(route, false).stroke({ color: plan.path.valid ? 0xb9ffcb : 0xff967d, width: 0.062 })
    }
    if (plan.placing)
      for (const p of gmFootprintCells(plan.placing, hex)) {
        box(over, p).fill({ color: 0xffc15b, alpha: 0.22 }).stroke({ color: 0xffd699, width: unit })
      }
    if (plan.selection) {
      const { x, y, width = 1, height = 1 } = plan.selection
      over
        .rect(x, y * pitch, width, height * pitch)
        .fill({ color: 0x86cfff, alpha: 0.15 })
        .stroke({ color: 0xd0eeff, width: unit })
    }
    if (plan.inspect) box(over, plan.inspect).stroke({ color: 0xffda73, width: unit * 1.6 })
    if (plan.cursor) box(over, plan.cursor).stroke({ color: 0xfff0a3, width: unit })
    if (plan.start) {
      const { x, y } = plan.start
      if (plan.ruler)
        over
          .moveTo(x, y * pitch)
          .lineTo(plan.ruler.x, plan.ruler.y * pitch)
          .stroke({ width: unit, color: 0xffecba })
      over
        .circle(x, y * pitch, 0.083)
        .fill(0xffe6a3)
        .stroke({ color: 0x342438, width: unit })
    }
    for (const target of plan.targets ?? []) {
      const color = target.state === 'aim' ? 0xff8a66 : target.state === 'range' ? 0xc797ff : 0xffec9c
      for (const p of target.cells) {
        box(floor, p).fill({ color, alpha: 0.16 })
        if (hex) {
          box(over, p).stroke({ color, width: unit * 1.23 })
          continue
        }
        const y = (p.y - shift(p)) * pitch
        for (const [x, dx] of [
          [p.x, 1],
          [p.x + 1, -1],
        ])
          for (const [v, dy] of [
            [y, 1],
            [y + pitch, -1],
          ]) {
            const line = [x + dx * 0.17, v, x, v, x, v + dy * 0.108]
            over.poly(line, false).stroke({ width: unit * 2.35, color: 0x20172f, alpha: 0.86 })
            over.poly(line, false).stroke({ width: unit * 1.23, color })
          }
      }
    }
    const highlighted = new Set(hover.split(',').map(Number))
    for (const { target, by, change } of plan.threats) {
      const sides = new Set<number>(),
        w = target.width ?? 1,
        h = target.height ?? 1
      const cx = target.x + w / 2,
        cy = (target.y + h * 0.84 - ground.base(target, target)) * pitch
      for (const p of by) {
        if (highlighted.delete(p.id)) box(over, p).stroke({ color: 0xff9f40, width: unit * 1.6 })
        const angle = Math.atan2(p.y + ((p.height ?? 1) - h) / 2 - target.y, p.x + (p.width ?? 1) / 2 - cx)
        const sector = Math.round((angle * 8) / Math.PI)
        if (sides.has(sector)) continue
        sides.add(sector)
        const cos = Math.cos(angle),
          sin = Math.sin(angle),
          k = Math.max(Math.abs(cos), Math.abs(sin))
        const x = cx + (cos * w * 0.52) / k,
          y = cy + (sin * h * 0.243) / k
        const d = Math.min(18 / cell, Math.max(12 / cell, 0.34)) * 0.29
        const points = [
          x + d * (cos * 0.5 + sin),
          y + d * (sin * 0.5 - cos),
          x - d * 0.5 * cos,
          y - d * 0.5 * sin,
          x + d * (cos * 0.5 - sin),
          y + d * (sin * 0.5 + cos),
        ]
        over.poly(points, false).stroke({ width: d * 1.15, color: 0x351f22 })
        over
          .poly(points, false)
          .stroke({ width: d * 0.58, color: change === 'self' ? 0xff9870 : change === 'break' ? 0xffdfae : 0xefaf4e })
      }
    }
  }
  private drawArea(over:GuideMesh,area:Area,ground:Ground,cell:number,liftAt=area.origin) {
    const shape = projectedArea(area,ground,liftAt)
    if (!shape) return
    const color = area.color ? hues[area.color] : 0x56b5ce, opacity = area.opacity ?? 1
    const unit = Math.max(.012,Math.min(.07,1.8/cell))
    if (shape.cells) for (const point of shape.cells) over.rect(point.x,point.y*ground.pitch,1,ground.pitch)
    else if (shape.points) over.poly(shape.points)
    else if (shape.round) over.ellipse(shape.x,shape.y,shape.w/2,shape.h/2)
    else over.rect(shape.x-shape.w/2,shape.y-shape.h/2,shape.w,shape.h)
    over.fill({color,alpha:opacity*.29})
    if (shape.round && area.tool === 'aura') {
      const count = Math.min(192,Math.max(12,Math.round(Math.PI*shape.w*cell/14)))
      const step = 2*Math.PI/count
      for (let index=0;index<count;index++) {
        for (let part=0;part<=3;part++) {
          const angle = (index+part*.2)*step
          const left = shape.x+Math.cos(angle)*shape.w/2
          const top = shape.y+Math.sin(angle)*shape.h/2
          if (part) over.lineTo(left,top)
          else over.moveTo(left,top)
        }
      }
    }
    over.stroke({color:area.color ? color : 0xfff3b4,alpha:opacity,width:unit*1.35})
    if (area.tool === 'sphere' || area.tool === 'glyph')
      over.circle(area.origin.x+.5,(area.origin.y+.5-ground.shift(liftAt))*ground.pitch,.07).fill({color,alpha:opacity})
  }
}
