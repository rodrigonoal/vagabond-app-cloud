import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmTravelRoute } from '@vagabond/domain/gm-movement'
import { restoreGmPresentationSettings, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmBackup, initialGmTable, placeParticipant, readGmBackup } from '@vagabond/domain/gm-table'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { livingFixture } from '../../tests/fixtures/gm-living'
import { coversFigure } from '../../apps/web/src/sheet/gm-environment'
import { masonryLayout } from '../../apps/web/src/sheet/GmMasonry'
import { furnishing } from '../../apps/web/src/sheet/gm-furnishing'

const moves = [
  [1, 0, 'ArrowRight'],
  [-1, 0, 'ArrowLeft'],
  [0, 1, 'ArrowDown'],
  [0, -1, 'ArrowUp'],
] as const

export const locations = ['snowyLight','sailingShip','woodlandCamp','iceCave'] as const

export function locationFixture(environment:typeof locations[number]) {
  const table = initialGmTable()
  const heroes = gmRepresentativeHeroes()
  const {board} = generateGmTacticalDraft({seed:32,heroes,size:'medium',distance:'standard',mode:'full',
    layout:{environment,ambient:environment==='woodlandCamp'?'lit':'dark'},
    manual:[{profileId:'bandit',copies:1,variant:0}]},gmAreaCoverage)
  if (!board) throw Error(`No board for ${environment}`)
  table.heroes=heroes
  table.sessions[0].encounters=[{...board,id:1,name:environment,notes:''}]
  table.sessions[0].nextEncounterId=2
  const stored=gmBackup(table)
  if (!readGmBackup(stored)) throw Error(`Invalid ${environment} fixture`)
  return {stored,board,privateId:-1,paths:board.tokens.filter(token=>token.kind==='hero'),
    settings:{...initialGmPresentationSettings,followCamera:false}}
}

export function fixture(seed = 32, dense = false, west = false, materials = false, ambient: 'dim' | 'dark' = 'dim') {
  const table = initialGmTable()
  const heroes = gmRepresentativeHeroes()
  heroes.forEach((hero, index) => {
    hero.name = ['Bran', 'Fia', 'Nim'][index]
  })
  table.heroes = heroes
  heroes[0].combat = { ...heroes[0].combat!, ...livingFixture('torch').hero.combat! }
  heroes[1].combat!.sprite = { ...heroes[1].combat!.sprite!, left: 'torch', both: false }
  heroes[1].combat!.heldLights = [{ id: 'torch-basic', slot: 'left' }]
  if (materials) heroes[2].combat = { ...heroes[2].combat!, ...livingFixture('dual').hero.combat! }
  const manual = [
    'bandit',
    'archer',
    'thug',
    'gelatinous-cube',
    'elemental-fire',
    ...(materials ? ['ghost', 'living-statue-crystal', 'will-o-wisp', 'magmot', 'blink-dog'] : []),
  ].map((profileId) => ({ profileId, copies: 1, variant: 0 }))
  const generated = generateGmTacticalDraft(
    {
      seed,
      heroes,
      size: 'medium',
      distance: 'standard',
      mode: 'full',
      layout: { environment: 'tavern', ambient },
      manual,
    },
    gmAreaCoverage,
  )
  if (!generated.board) throw Error('Tavern generation failed for seed ' + seed + ': ' + generated.status)
  let board = { ...generated.board, id: 1, name: 'Furnished tavern ' + seed, notes: '' }
  const lampBearers = board.tokens.filter((t) => t.heroId === 1 || t.heroId === 2)
  for (const token of lampBearers) token.lights = [{ id: 'torch-basic', on: true, slot: 'left' }]
  const unpublished = board.tokens.find(
    (t) => t.kind === 'enemy' && board.enemies.find((e) => e.id === t.enemyId)?.profileId === 'archer',
  )
  if (!unpublished) throw Error('Missing private marker')
  unpublished.name = 'Private archer pilot'
  unpublished.publication = { ...unpublished.publication, visible: false }
  const prop = board.tokens.find((t) => t.scenery === 'counter')
  const door = board.tokens.find((t) => t.door)
  if (!prop || !door || lampBearers.length !== 2) throw Error('Incomplete tavern fixture')
  const occupied = new Set(board.tokens.flatMap((token) => gmFootprintCells(token)).map(({ x, y }) => x + ',' + y))
  const free = Array.from({ length: board.columns * board.rows }, (_, i) => ({
    x: i % board.columns,
    y: Math.floor(i / board.columns),
  })).filter(
    (p) => !occupied.has(p.x + ',' + p.y) && p.x > 0 && p.y > 0 && p.x < board.columns - 1 && p.y < board.rows - 1,
  )
  const paths = lampBearers.map((token) => {
    const diff = moves.find(([dx, dy]) => {
      const point = { x: token.x + dx, y: token.y + dy }
      return !occupied.has(point.x + ',' + point.y) && gmTravelRoute(board, token, heroes, [], point)
    })
    if (!diff) throw Error('No adjacent move for ' + token.id)
    const [dx, dy, key] = diff
    const reverse = moves.find(([x, y]) => x === -dx && y === -dy)![2]
    return { id: token.id, x: token.x, y: token.y, to: { x: token.x + dx, y: token.y + dy }, key, reverse }
  })
  const walker = lampBearers[0]
  const pitch = 0.58
  const raised = new Set((board.relief ?? []).filter((tile) => tile.level).map((tile) => tile.x + ',' + tile.y))
  const walls = masonryLayout(board.tokens).occupied
  const props = board.tokens.filter((t) => t.scenery)
  const foregroundOptions = props.flatMap((token) => {
    const art = gmScenery[token.scenery!]
    if (art.layer === 'floor') return []
    const variant = furnishing(token, props, walls)
    if (gmFootprintCells(token).some((cell) => raised.has(cell.x + ',' + cell.y))) return []
    const size = variant ?? art
    const position = { ...token, x: token.x + (variant?.offset ?? 0) }
    return free
      .filter((point) => {
        if (raised.has(point.x + ',' + point.y)) return false
        const dy = (position.y + (token.height ?? 1) * 0.91 - point.y - 0.91) * pitch
        const dx = Math.abs(point.x + 0.5 - position.x - (token.width ?? 1) / 2)
        return (
          dx < size.width / 2 + 0.24 &&
          dy >= 0 &&
          dy <= size.height + 0.12 &&
          coversFigure(position, { width: size.width, height: size.height / pitch }, point) &&
          gmTravelRoute(board, walker, heroes, [], point)
        )
      })
      .map((point) => ({ point, id: token.id }))
  })
  const foreground = foregroundOptions[0]?.point
  const foregroundId = foregroundOptions[0]?.id
  const foregroundSteps: { x: number; y: number; key: (typeof moves)[number][2] }[] = []
  if (foreground) {
    const visited = new Set([walker.x + ',' + walker.y])
    const routes: { x: number; y: number; steps: typeof foregroundSteps }[] = [{ ...walker, steps: [] }]
    for (const step of routes) {
      if (step.x === foreground.x && step.y === foreground.y) {
        foregroundSteps.push(...step.steps)
        break
      }
      for (const [dx, dy, key] of moves) {
        const next = { x: step.x + dx, y: step.y + dy, key }
        const coordinate = next.x + ',' + next.y
        if (visited.has(coordinate) || next.x < 0 || next.y < 0 || next.x >= board.columns || next.y >= board.rows)
          continue
        if (!gmTravelRoute(board, { ...walker, x: step.x, y: step.y }, heroes, [], next)) continue
        visited.add(coordinate)
        routes.push({ ...next, steps: [...step.steps, next] })
      }
    }
  }
  if (dense) {
    const sample = board.enemies.find((enemy) => enemy.profileId === 'bandit')!
    const reserved = new Set(paths.map((path) => path.to.x + ',' + path.to.y))
    for (const [i, point] of free
      .filter((p, index) => index % 3 === 0 && !reserved.has(p.x + ',' + p.y))
      .slice(0, 22)
      .entries()) {
      const enemy = { ...sample, id: 100 + i, name: 'Patrulha ' + (i + 1) }
      board.enemies.push(enemy)
      board = placeParticipant(board, { type: 'creature', id: enemy.id }, point.x, point.y)
    }
  }
  if (west) {
    for (const token of board.tokens) if (token.kind === 'hero') token.facing = 'west'
    const fallen = board.enemies.find((e) => e.profileId === 'thug')!
    fallen.hp = 0
    fallen.remains = 'natural'
    const flying = board.tokens.find(
      (t) => t.enemyId === board.enemies.find((e) => e.profileId === 'elemental-fire')?.id && t.kind === 'enemy',
    )
    if (flying) flying.movementMode = 'fly'
  }
  table.sessions[0].encounters = [board]
  table.sessions[0].nextEncounterId = 2
  const stored = gmBackup(table)
  if (!readGmBackup(stored)) throw Error('Invalid tavern archive')
  return {
    stored,
    board,
    paths,
    free,
    foreground,
    foregroundId,
    foregroundSteps,
    prop,
    door,
    privateId: unpublished.id,
    settings: restoreGmPresentationSettings(JSON.stringify({ ...initialGmPresentationSettings, followCamera: false })),
  }
}
