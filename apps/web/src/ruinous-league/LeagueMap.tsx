import { useState, type ComponentProps } from 'react'
import { itemById } from '@vagabond/domain/gear'
import type { GmConditionLight } from '@vagabond/domain/gm-relief'
import { GmMap } from '../sheet/GmMap'
import { useLanguage, useT } from '../sheet/language'
import type { ExplorationMerchant } from './exploration-merchants'
import { leagueDiorama, leagueMerchants, leagueLights, type LeagueLamps } from './league-diorama'

type Props = Pick<
  ComponentProps<typeof GmMap>,
  | 'encounter'
  | 'heroes'
  | 'compactEnemyLabels'
  | 'selected'
  | 'movementCells'
  | 'rangeTargets'
  | 'highlights'
  | 'concealedCells'
  | 'onPreviewCell'
> & { outdoors: boolean; merchants?: ExplorationMerchant[] }
const noop = () => {}
const saveMap = () => false
const key = 'vagabond-league-view'
function readView() {
  try {
    return sessionStorage.getItem(key) !== 'tactical'
  } catch {
    return true
  }
}

export function LeagueMap({ encounter, heroes, outdoors, merchants, ...play }: Props) {
  const t = useT(),
    en = useLanguage() === 'en'
  const [diorama, setDiorama] = useState(readView)
  const [ambient, setAmbient] = useState<GmConditionLight>()
  const [lamps, setLamps] = useState<LeagueLamps>({})
  const light = ambient ?? encounter.lighting?.ambient ?? (outdoors ? 'lit' : 'dim')
  const board = diorama ? leagueDiorama(encounter, heroes, outdoors, light, lamps) : encounter
  const change = (active: boolean) => {
    setDiorama(active)
    try {
      sessionStorage.setItem(key, active ? 'diorama' : 'tactical')
    } catch {
      /* Storage is optional for the camera. */
    }
  }
  const sources = heroes.flatMap((hero) =>
    encounter.tokens.some((t) => t.heroId === hero.id && t.lights === undefined)
      ? leagueLights(hero, lamps).map((l) => ({ ...l, hero }))
      : [],
  )
  const controls = (
    <>
      <select
        className="gm-button"
        aria-label={t('Luz ambiente', 'Ambient light')}
        value={light}
        onChange={(event) => setAmbient(event.target.value as GmConditionLight)}
      >
        <option value="lit">{t('Luz plena', 'Daylight')}</option>
        <option value="dim">{t('Penumbra', 'Dim light')}</option>
        <option value="dark">{t('Escuridão total', 'Darkness')}</option>
      </select>
      {sources.length > 0 && (
        <details className="league-map-lights">
          <summary>{t('Luzes do grupo', 'Party lights')}</summary>
          {sources.map(({ hero, key, selection, source, beam, range }) => (
            <label key={key}>
              {hero.name} · {itemById.get(source.id)?.[en ? 'original' : 'name'] ?? source.id}
              <select
                value={selection}
                onChange={(event) => setLamps({ ...lamps, [key]: event.target.value as LeagueLamps[string] })}
              >
                <option value="off">{t('Apagada', 'Off')}</option>
                {beam ? (
                  <>
                    <option value="cone">{t('Cone', 'Cone')}</option>
                    <option value="line">{t('Linha', 'Line')}</option>
                  </>
                ) : (
                  <>
                    {range !== 'near' && <option value="close">{t('Junto', 'Close')}</option>}
                    {range !== 'close' && <option value="near">{t('Perto', 'Near')}</option>}
                  </>
                )}
              </select>
            </label>
          ))}
        </details>
      )}
    </>
  )
  return (
    <GmMap
      {...play}
      encounter={board}
      heroes={heroes}
      npcPortraits={leagueMerchants(board, merchants)}
      enemyHealthBars
      previewOnly
      previewProjection={encounter.underlay ? undefined : { diorama, change, controls }}
      edit={noop}
      saveUnderlay={saveMap}
      onSelect={noop}
      onPlace={noop}
      cancelPlacement={noop}
      onHeroAppearance={noop}
    />
  )
}
