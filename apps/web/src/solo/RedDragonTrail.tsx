import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { activeMission, locationFor, redSearchPath } from './engine'
import type { Command, SoloState } from './engine'
import { icemarkHexLabel } from './icemark-geometry'
import { explorationDirections } from './icemark-missions'
import { icemarkLocationHex } from './icemark-world'
import { leadFromTrail } from './red-dragon-trail'

type Props = { state: SoloState; send: (command: Command) => Promise<boolean> }
const hexLabel = (site: string) => icemarkHexLabel(icemarkLocationHex(site)!)

export function RedTracksSearch({ state, send }: Props) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const path = redSearchPath(state)
  const draws = state.pending?.redSearch
  if (!path.length) return null
  return <section className="solo-inline" aria-label={t('Busca por rastros', 'Track search')}>
    {draws ? <div className="solo-consequence" role="status">
      <strong>{draws.some(draw => draw.face <= 3) ? t('Rastros encontrados', 'Tracks found') : t('Nenhum rastro nesta Jornada', 'No tracks this Shift')}</strong>
      <p>{draws.map(draw => hexLabel(draw.site) + ' · d10 ' + draw.face).join(' / ')}</p>
    </div> : <>
      <p>{t('A companhia verifica os novos hexágonos da rota até encontrar rastros. Em 1–3 no d10, ela para no hexágono da descoberta.',
        'The company checks the new hexes along the route until it finds tracks. On a d10 roll of 1–3 it stops at that hex.')}</p>
      <button className="button solo-primary" type="button" disabled={busy} onClick={async () => {
        setBusy(true)
        const faces: number[] = []
        for (const _site of path) {
          const face = rollQuickDice([{ sides: 10, count: 1 }]).groups[0]!.dice[0]![0]!
          faces.push(face)
          if (face <= 3) break
        }
        try { await send({ type: 'redSearch', faces }) } finally { setBusy(false) }
      }}><Dices size={16} aria-hidden="true" />{t('Procurar rastros · d10 por hexágono', 'Search for tracks · d10 per hex')}</button>
    </>}
  </section>
}

export function RedDragonTrail({ state, send, headingId }: Props & { headingId: string }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const mission = activeMission(state)
  const pending = state.pending!
  const clue = mission?.kind === 'redDragons' ? mission.clue : undefined
  if (!clue) return null
  const site = locationFor(state, pending.target)
  const [direction, distance] = pending.expeditionRolls?.slice(-2) ?? []
  const last = direction && distance ? leadFromTrail(clue, direction, distance) : undefined
  const record = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t('Seguir rastros dos dragões', 'Follow the dragon tracks')}</h2>
    <p>{t('Ponto de partida', 'Starting hex')} · {hexLabel(clue)}</p>
    {last && <div className="solo-consequence" role="status">
      <strong>d6 {direction} · {t(...explorationDirections[direction! - 1]!)} / d6 {distance} · {distance} {distance === 1 ? t('hexágono', 'hex') : t('hexágonos', 'hexes')}</strong>
      <p>{site ? t(...site.name) : 'blocked' in last && last.blocked === 'settlement'
        ? t('O destino é um assentamento. Role novamente.', 'The destination is a settlement. Roll again.')
        : t('O destino fica fora do mapa. Role novamente.', 'The destination is off the map. Roll again.')}</p>
    </div>}
    {site ? <button type="button" className="button solo-primary" disabled={busy} onClick={() => void record({ type: 'confirm' })}>
      {t('Marcar destino da caçada', 'Mark the hunt destination')}
    </button> : <button type="button" className="button solo-primary" disabled={busy} onClick={() => {
      const [[direction], [distance]] = rollQuickDice([{ sides: 6, count: 2 }]).groups[0]!.dice
      void record({ type: 'redDirection', direction: direction!, distance: distance! })
    }}><Dices size={16} aria-hidden="true" />{t('Rolar direção e distância · 2d6', 'Roll direction and distance · 2d6')}</button>}
  </section>
}
