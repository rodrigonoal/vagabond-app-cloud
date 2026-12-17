import type { GmPoint } from '@vagabond/domain/gm-grid'

export type Camera = { left: number; top: number; cell: number; pitch: number }
export function project(camera: Camera, point: GmPoint) {
  return { x: camera.left + point.x * camera.cell, y: camera.top + point.y * camera.cell * camera.pitch }
}

export function unproject(camera: Camera, screen: GmPoint) {
  return { x: (screen.x - camera.left) / camera.cell, y: (screen.y - camera.top) / (camera.cell * camera.pitch) }
}

export function zoomAt(camera: Camera, screen: GmPoint, cell: number): Camera {
  const anchor = unproject(camera, screen)
  const offset = project({ ...camera, cell, left: 0, top: 0 }, anchor)
  return { ...camera, cell, left: screen.x - offset.x, top: screen.y - offset.y }
}
