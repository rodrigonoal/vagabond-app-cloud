import { visibleInk, castingTips } from '../art/map-fit'
const unit = (grid: HTMLElement) => parseFloat(grid.style.getPropertyValue('--gm-cell')) || 40
import type { SpatialEffect } from '@vagabond/domain/gm-combat-effect'

// Local to the already visible plate, normalized to the painted area facing west.
export function castSocket(id: string, east: boolean) {
  const [x, y] = /^(dragon-|zombie-dragon|drake|wyvern)/.test(id)
    ? [0.12, 0.66]
    : id === 'ogler'
      ? [0.49, 0.43]
      : id === 'floating-eye'
        ? [0.43, 0.57]
        : /^(hellhound|frost-hound|wolf|hodag|beisht-kione-dhoo)/.test(id)
          ? [0.16, 0.52]
          : id.includes('elemental')
            ? [0.31, 0.43]
            : [0.32, 0.3]
  return { x: east ? 1 - x : x, y }
}

export function impactPose(marker: HTMLElement, viewport: DOMRect, type: string) {
  const sprite = marker.querySelector<HTMLCanvasElement>('canvas.pixel-sprite:not([data-remains])')
  const box = (sprite ?? marker.querySelector('canvas[data-remains]') ?? marker).getBoundingClientRect()
  const ink = sprite && visibleInk.get(sprite)
  const sx = sprite ? box.width / sprite.width : 1,
    sy = sprite ? box.height / sprite.height : 1
  const width = ink ? (ink.right - ink.left) * sx : box.width,
    height = ink ? (ink.bottom - ink.top) * sy : box.height
  const x = box.left - viewport.left,
    y = box.top - viewport.top
  const left = x + (ink?.left ?? 0) * sx,
    top = y + (ink?.top ?? 0) * sy
  const socket = castSocket(sprite?.dataset.profile ?? '', sprite?.dataset.mirrored === 'true')
  const tips = sprite && castingTips.get(sprite)
  const tip = tips?.find((t) => t.element === type) ?? tips?.find((t) => t.staff) ?? tips?.[0]
  const foot = top + height
  return {
    marker,
    sprite,
    id: Number(marker.dataset.token),
    depth: Number(marker.style.getPropertyValue('--scene-depth')),
    x: x + box.width / 2,
    y: y + box.height / 2,
    size: Math.max(18, Math.min(88, Math.max(box.width, box.height) * 0.7)),
    material: marker.dataset.receiver,
    chest: { x: left + width * 0.5, y: top + height * (width > height * 1.5 ? 0.6 : 0.56) },
    cast: tip ? { x: x + tip.x * sx, y: y + tip.y * sy } : { x: left + socket.x * width, y: top + socket.y * height },
    box,
    foot,
    width,
    height,
  }
}
export type Pose = ReturnType<typeof impactPose>

export function waveContacts(grid: HTMLElement, field: SpatialEffect, type: string, source: number) {
  const cells = new Set(field.cells.map((p) => p.x + ',' + p.y)),
    view = grid.getBoundingClientRect()
  const u = unit(grid)
  let origin: Pose | undefined
  const hits: Pose[] = [],
    near: Pose[] = []
  for (const m of grid.querySelectorAll<HTMLElement>('.gm-marker[data-token]:not([data-fallen])')) {
    if (!m.querySelector('canvas.pixel-sprite')) continue
    const { spanX, spanY, x, y, mask, token } = m.dataset
    const w = Number(spanX) || 1,
      h = Number(spanY) || 1
    let hit = false,
      nearby = false
    for (let j = 0; j < h && !hit; j++)
      for (let i = 0; i < w && !hit; i++) {
        if (mask && !mask.split(' ').includes(i + ',' + j)) continue
        const a = Number(x) + i,
          b = Number(y) + j
        hit = cells.has(a + ',' + b)
        nearby ||=
          hit ||
          cells.has(a + 1 + ',' + b) ||
          cells.has(a - 1 + ',' + b) ||
          cells.has(a + ',' + (b + 1)) ||
          cells.has(a + ',' + (b - 1))
      }
    if (!nearby && Number(token) !== source) continue
    const pose = impactPose(m, view, type)
    if (pose.id === source) origin = pose
    if (hit && !(pose.id === source && ['line', 'cone', 'aura'].includes(field.shape))) hits.push(pose)
    if (nearby) near.push(pose)
  }
  return { origin, hits, near, u, view }
}
