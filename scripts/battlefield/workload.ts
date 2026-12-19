import {
  createGmPresentationId,
  gmPresentationChannel,
  projectGmScene,
  isPresentationMessage,
  type GmPublicScene,
} from '@vagabond/domain/gm-presentation'
import { gmBackup, placeParticipant, readGmBackup } from '@vagabond/domain/gm-table'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { expect, type Page } from '@playwright/test'
import { fixture } from './fixture'

export function workload(count: number) {
  const f = fixture()
  const table = readGmBackup(f.stored)!
  let board = table.sessions[0].encounters[0]
  // Keep the private archer in the input, including in the empty public case.
  const thug = board.enemies.find((enemy) => enemy.profileId === 'thug')!
  board.tokens = board.tokens.filter(
    (t) => t.kind === 'object' || t.id === f.privateId || (count && t.enemyId !== thug.id),
  )
  const reserved = new Set(f.paths.map((p) => p.to.x + ',' + p.to.y))
  const free = f.free.filter((p) => !reserved.has(p.x + ',' + p.y))
  const sample = board.enemies.find((e) => e.profileId === 'bandit')!
  for (let i = 0; i < count - 6; i++) {
    const p = free[(i * 53) % free.length]
    const enemy = { ...sample, id: 100 + i, name: 'Patrulha ' + (i + 1) }
    board.enemies.push(enemy)
    board = placeParticipant(board, { type: 'creature', id: enemy.id }, p.x, p.y)
  }
  const scene = projectGmScene(
    { encounter: board, heroes: table.heroes, view: { diorama: true, east: new Set() } },
    f.settings,
    'pt',
  )
  const ids = scene.tokens.filter((t) => t.sprite).map((t) => t.id)
  if (
    ids.length !== count ||
    scene.tokens.some((t) => t.id === f.privateId) ||
    !isPresentationMessage({ type: 'scene', revision: 1, scene })
  )
    throw Error('Invalid public workload ' + ids.length + ' of ' + count)
  table.sessions[0].encounters[0] = board
  return { scene, ids, table, sample: f, paths: f.paths.map(({ id, x, y, to }) => ({ id, path: [{ x, y }, to] })) }
}

export function liveWorkload(storm: boolean, extraLights: number) {
  const { table, sample, ids } = workload(storm ? 60 : 30)
  const board = table.sessions[0].encounters[0]
  const available = board.tokens.filter(token => ids.includes(token.id) && !token.lights?.length && token.enemyId)
  if (extraLights < 0 || extraLights > available.length) throw Error('Invalid light count')
  for (const token of available.slice(0,extraLights)) token.lights = [{id:'torch-basic',on:true}]
  if (storm) board.surface = 'water'
  board.weather = {rain:true, snow:false, fog:storm}
  board.atmosphere = {climate:storm ? 'storm':'rain', sky:storm ? 'dusk':'clear', intensity:storm ? 90:25,
    wind:storm ? 55:16, seconds:0, paused:false}
  const stored = gmBackup(table)
  if (!readGmBackup(stored)) throw Error('Invalid live benchmark backup')
  return {...sample, board, stored, ids}
}

declare global {
  interface Window {
    testScene: GmPublicScene
    emitScene: (scene: GmPublicScene, travel?: unknown) => void
    emitImpact: (effect: CombatEffect) => void
    camera: (zoom: number, centerX?: number) => void
  }
}

export const url = process.env.URL ?? 'http://127.0.0.1:5232'
export const viewport = (mobile: boolean) =>
  mobile
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 960 } }
export async function openDisplay(page: Page, count: number, native = true, base = url) {
  const { scene, paths, ids } = workload(count)
  const id = createGmPresentationId()
  await page.addInitScript({ content: 'window.__name=fn=>fn' })
  await page.addInitScript(
    ({ scene, id, name }) => {
      if (location.protocol !== 'http:') return
      window.name = 'vagabond-player-view-' + id
      const transmitter = new BroadcastChannel(name)
      let revision = 1
      let sequence = 0
      window.emitImpact = effect => transmitter.postMessage({...effect,type:'impact',revision,sequence:++sequence})
      window.testScene = scene
      transmitter.onmessage = ({ data }) => {
        if (data.type !== 'request') return
        transmitter.postMessage(
          data.revision === revision
            ? { type: 'alive', revision }
            : { type: 'scene', scene: window.testScene, revision },
        )
      }
      window.emitScene = (scene, travel) => {
        window.testScene = scene
        transmitter.postMessage({ type: 'scene', scene, revision: ++revision, travel })
      }
      window.camera = (zoom, centerX = 0.5) => {
        const camera = { zoom, centerX, centerY: 0.5 }
        window.testScene = { ...window.testScene, camera }
        transmitter.postMessage({
          type: 'patch',
          baseRevision: revision,
          revision: ++revision,
          scene: { tokens: [], camera },
        })
      }
    },
    { scene, id, name: gmPresentationChannel(id) },
  )
  await page.goto(base + '/mesa-local/gm-apresentacao?battlefield=' + (native ? 'pixi' : 'legacy'))
  await page.locator(native ? 'canvas[data-battlefield=ready]' : '.gm-public-map').waitFor({ timeout: 15000 })
  if (native)
    expect(
      (await page.locator('canvas[data-battlefield]').getAttribute('data-actor-ids'))?.split(',').filter(Boolean),
    ).toHaveLength(count)
  return { ids, paths }
}
