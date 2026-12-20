import { afterEach, expect, it, vi } from 'vitest'
import { OrthographicCamera, type Points } from 'three'
import { clearAtmosphere, type Atmosphere } from '@vagabond/domain/gm-atmosphere'
import { Atmosphere3D } from '../apps/web/src/battlefield3d/atmosphere3d'
import type { BattlefieldScene } from '../apps/web/src/battlefield/scene'
import type { Plates } from '../apps/web/src/battlefield/plates'

afterEach(() => vi.unstubAllGlobals())

function render(climate: Atmosphere['climate'], pitch: number, left = -12, sheltered = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('devicePixelRatio', 1)
  const weather = new Atmosphere3D()
  const camera = new OrthographicCamera(left, left + 30, 8, -12)
  const scene = {
    columns: 6, rows: 4, pitch,
    light: { ground: {} },
    atmosphere: { ...clearAtmosphere, climate, intensity: 100, paused: true },
    weather: { sheltered: sheltered ? Array.from({ length: 24 }, (_, i) => ({ x: i % 6, y: Math.floor(i / 6) })) : [] },
  } as unknown as BattlefieldScene
  weather.update(scene, 0, 0, 40, [], {} as Plates, camera)
  const { geometry } = weather.group.children[0] as Points
  const p = geometry.getAttribute('position')
  const particles = Array.from({ length: geometry.drawRange.count }, (_, i) => ({
    x: p.getX(i), z: p.getZ(i), screenY: pitch * p.getZ(i) - Math.sqrt(1 - pitch * pitch) * p.getY(i),
  }))
  weather.destroy()
  return particles
}

it.each(['snow', 'rain', 'mist', 'spores'] as const)('fills the projected viewport with %s in both views', climate => {
  for (const pitch of [1, 0.62]) {
    const points = render(climate, pitch)
    expect(points.length).toBeLessThanOrEqual(960)
    const visible = points.filter(({ x, screenY }) => x > -12 && x < 18 && screenY > -8 && screenY < 12)
    expect(visible.some(p => p.x < -11)).toBe(true)
    expect(visible.some(p => p.x > 17)).toBe(true)
    expect(visible.some(p => p.screenY < -7)).toBe(true)
    expect(visible.some(p => p.screenY > 11)).toBe(true)
  }
})

it('preserves world positions while panning and restricts shelter to map cells', () => {
  const points = render('snow', 0.62)
  const panned = render('snow', 0.62, -10)
  const shared = points.filter(p => p.x > -10 && p.x < 18)
  expect(panned.filter(p => p.x > -10 && p.x < 18)).toEqual(shared)
  const outside = points.filter(p => p.x < 0 || p.x >= 6 || p.z < 0 || p.z >= 4)
  expect(outside.length).toBeLessThan(points.length)
  expect(render('snow', 0.62, -12, true)).toEqual(outside)
})
