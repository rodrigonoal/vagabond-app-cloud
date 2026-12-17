import { mkdirSync, writeFileSync } from 'node:fs'
import { party } from '../tests/fixtures/gm-expedition'
import { depthStudy } from '../tests/fixtures/gm-depth-study'
import { initialGmTable, gmBackup, gmStorageKey } from '../packages/domain/src/gm-table'
import { generateGmTacticalDraft } from '../packages/domain/src/gm-tactical-draft'
import { gmAreaCoverage } from '../packages/domain/src/gm-area-geometry'
import { gmEnvironmentPresets, type GmLayoutControls } from '../packages/domain/src/gm-encounter-layout'
const out = process.argv[2]
const lighting = process.argv.includes('--light')
const all = process.argv.includes('--all')
mkdirSync(out, { recursive: true })
const matrix = [
  'snowStreet',
  'tavern',
  'forest',
  'crossing',
  'iceCave',
  'naturalChamber',
  'seaCave',
  'sailingShip',
  'ruinedKeep',
  'frozenCoast',
  'oneShrine',
  'depth',
] as const
const catalog = [...Object.keys(gmEnvironmentPresets), 'sailingShip-fishing', 'woodlandCamp-snow', 'depth']
for (const name of lighting ? ['snowStreet', 'iceCave', 'tavern', 'crossing', 'forest'] : all ? catalog : matrix)
  for (const seed of lighting ? [32] : all ? [32, 81, 49] : [32, 81]) {
    const [environment, variant] = name.split('-')
    const table = environment === 'depth' ? depthStudy(seed) : initialGmTable()
    if (environment !== 'depth') {
      table.heroes = party()
      const draft = generateGmTacticalDraft(
        {
          seed,
          heroes: table.heroes,
          size: 'medium',
          distance: 'standard',
          mode: 'full',
          layout: { environment, variant } as GmLayoutControls,
          manual: (environment === 'flooded' ? ['shark-great-white'] : ['bandit', 'archer', 'thug']).map(
            (profileId) => ({ profileId, copies: 1 }),
          ),
        },
        gmAreaCoverage,
      )
      if (draft.status !== 'ready') throw new Error([environment, seed, draft.status].join(' '))
      table.sessions[0].encounters[0] = { ...draft.board!, name: environment + ' ' + seed }
    }
    const board = table.sessions[0].encounters[0]
    if (seed === 32)
      console.log(
        environment,
        board.surface,
        board.columns,
        board.rows,
        [...new Set(board.tokens.map((t) => t.surface).filter(Boolean))].join('-'),
        board.tokens.filter((t) => t.scenery).length,
        board.relief?.length,
        board.lighting?.ambient,
      )
    const save = (suffix: string) =>
      writeFileSync(
        out + '/' + name + '-' + suffix + '.json',
        JSON.stringify({ key: gmStorageKey, value: gmBackup(table) }),
      )
    if (lighting) {
      table.heroes[0].conditions.push('burning')
      for (const ambient of ['lit', 'dim', 'dark'] as const) {
        board.lighting = { profile: 'forest', ...board.lighting, level: 'atmospheric', ambient }
        save(ambient)
      }
    } else save(String(seed))
  }
