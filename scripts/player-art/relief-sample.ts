import { writeFileSync } from 'node:fs'
import { party } from '../../tests/fixtures/gm-expedition'
import { gmAreaCoverage } from '../../packages/domain/src/gm-area-geometry'
import { generateGmTacticalDraft } from '../../packages/domain/src/gm-tactical-draft'
import { gmBackup, initialGmTable, readGmBackup } from '../../packages/domain/src/gm-table'

const table = initialGmTable()
const session = table.sessions[0]
session.name = 'Relevo e iluminação'
table.heroes = party()
session.encounters = (
  [
    ['tavern', 'Fim de tarde na taverna', 'dim'],
    ['cave', 'Câmara de cristal', 'dark'],
    ['woodlandCamp', 'Acampamento ao sol', 'lit'],
  ] as const
).map(([environment, name, ambient], index) => {
  const result = generateGmTacticalDraft(
    {
      layout: { environment, ambient },
      heroes: table.heroes,
      seed: 32,
      size: 'medium',
      distance: 'standard',
      mode: 'full',
      manual: ['bandit', 'archer', 'thug'].map((profileId) => ({ profileId, copies: 1 })),
    },
    gmAreaCoverage,
  )
  if (result.status !== 'ready' || !result.board?.relief?.length) throw Error(environment)
  const board = result.board
  const fixture = board.tokens.find((t) => t.scenery === 'fireplace' || t.scenery === 'fire' || t.scenery === 'crystal')
  if (!fixture) throw Error('Missing fixture in ' + environment)
  // These are GM choices made for the example.
  fixture.lights = [{ id: 'fixture', on: true, band: 'close' }]
  const actor = board.tokens.find((t) => t.heroId === table.heroes[0].id)!
  actor.facing = actor.x > board.columns / 2 ? 'west' : 'east'
  actor.lights = [
    environment === 'cave' ? { id: 'bullseye-lantern', on: true, beam: 'cone' } : { id: 'torch-basic', on: true },
  ]
  return { ...board, id: index + 1, name }
})
session.nextEncounterId = session.encounters.length + 1
const data = gmBackup(table)
if (!readGmBackup(data)) throw Error('Invalid demonstration table')
writeFileSync('docs/sprite-studies/production/environment/relief/mesa.json', data)
