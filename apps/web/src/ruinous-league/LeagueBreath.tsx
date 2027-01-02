import { beastAreaLabel, gasAttack, shockAttack, type BeastArea } from './beast-area'
import { Button } from '@mui/material'
import type { GmHero } from '@vagabond/domain/gm-table'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { useLanguage, useT } from '../sheet/language'
import { advanceLeagueBattle, type LeagueBattle, type LeagueBattleCommand } from './combat-round'
import type { Breath } from './hero-spell'
import type { leagueSpellArea } from './spell-area'

export type BreathAim = { floor?: boolean; beast?: BeastArea; battle: LeagueBattle; hero: number; aim?: { x: number; y: number }; save: Breath['save'] }

export function LeagueBreath({ battle, hero, area, cone, change, cancel, submit }: {
  battle: LeagueBattle; hero: GmHero; area: ReturnType<typeof leagueSpellArea>; cone: BreathAim
  change: (cone: BreathAim) => void; cancel: () => void; submit: (command: LeagueBattleCommand) => boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const { aim, save, beast } = cone
  const aura = beast?.delivery === 'aura'
  const allies = area?.tokens.flatMap(token => battle.heroes.filter(h => token.heroId === h.id && !h.fallen).map(h => h.choices.name))
  const foes = area?.tokens.flatMap(token => token.publication?.visible === false ? [] : token.spellIce ? [t('Gelo', 'Ice')] :
    battle.encounter.enemies.filter(e => token.enemyId === e.id && e.hp).map(e => '#' + e.id + ' ' + e.name))
  const element = hero.combat?.halfDamageType
  const prepare = (cost: Breath['cost']) => {
    const command = beast ? cost === 'action' && { kind: 'beast-area' as const, hero: hero.id, aim }
      : aim && { kind: 'breath' as const, hero: hero.id, aim, breath: { save, cost } }
    return command && advanceLeagueBattle(battle, command) && command
  }
  const ground = <Button variant={beast ? 'outlined' : 'text'} aria-pressed={!!cone.floor} onClick={() => change({ ...cone, floor: !cone.floor })}>
    {cone.floor ? t('Mirar nas figuras', 'Aim at figures') : t('Mirar no chão', 'Aim at floor')}
  </Button>
  const action = prepare('action')
  const move = prepare('move')
  const points = battle.encounter.tokens.filter(token => token.publication?.visible !== false &&
    (token.heroId != null && token.heroId !== hero.id || token.enemyId != null || token.spellIce))
  return <div className="league-combat-side">
    <section className="league-combat-controls league-decision" aria-label={beast?.names[Number(english)] ?? t('Sopro do Dragão', 'Breath Attack')}
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); cancel() } }}>
      {beast ? <h3>{beastAreaLabel(beast, english)} · <span style={{ whiteSpace: 'nowrap' }}>{aura ? 'Aura' : 'Cone'} {gmFormatMovement(beast.sizeFeet, english)}</span></h3>
        : <h3>{hero.name} · {element === 'fire' ? t('Fogo', 'Fire') : element === 'shock' ? t('Choque', 'Shock')
        : element === 'acid' ? t('Ácido', 'Acid') : t('Frio', 'Cold')} 2d6! · {t('Cone de ', 'Cone ')}{gmFormatMovement(15, english)}</h3>}
      {beast?.id === gasAttack && <small>{t('Falha → metade do dano antes da Armadura', 'Miss → half damage before Armor')}</small>}
      {beast?.id === shockAttack && <small>{t('Sucesso por 5+ → Paralisado Cd4', 'Pass by 5+ → Paralyzed Cd4')}</small>}
      {!aura && <div className="league-combat-fields">
        <label className="field">{t('Direção', 'Direction')}
          <select value={points.find(token => token.x === aim?.x && token.y === aim.y)?.id ?? ''}
            onChange={event => {
              const point = points.find(token => token.id === Number(event.target.value))
              if (point) change({ ...cone, aim: { x: point.x, y: point.y } })
            }}>
            <option value="" disabled>{aim ? (aim.x + 1) + ', ' + (aim.y + 1) : t('Toque no mapa', 'Tap the map')}</option>
            {points.map(token => <option key={token.id} value={token.id}>{token.heroId != null
              ? battle.heroes.find(h => h.id === token.heroId)?.choices.name : token.enemyId != null
                ? '#' + token.enemyId + ' ' + battle.encounter.enemies.find(e => e.id === token.enemyId)?.name
                : t('Gelo', 'Ice')}</option>)}
          </select>
        </label>
        {beast && ground}
        {!beast && <label className="field">{t('Resistência', 'Save')}
          <select value={save} onChange={event => change({ ...cone, save: event.target.value === 'will' ? 'will' : 'fortitude' })}>
            <option value="fortitude">{t('Fortitude', 'Endure')} {hero.saves.fortitude}</option>
            <option value="will">{t('Vontade', 'Will')} {hero.saves.will}</option>
          </select>
        </label>}
      </div>}
      {!beast && ground}
      <p role="status">{foes?.join(', ') || (aura ? t('Nenhum inimigo na aura.', 'No enemy in the aura.')
        : t('Nenhum inimigo no cone. Toque no mapa para mirar.', 'No enemy in the cone. Tap the map to aim.'))}</p>
      {!!allies?.length && <strong role="alert">{t('Aliados em risco', 'Allies at risk')} · {allies.join(', ')}</strong>}
      <div className="league-party-actions">
        <Button variant="contained" disabled={!action} onClick={() => action && submit(action)}>{beast ? t('Usar Ação da fera', 'Use Beast Action') : t('Soprar · 1 Ação', 'Exhale · 1 Action')}</Button>
        {!beast && <Button variant="outlined" disabled={!move} onClick={() => move && submit(move)}>{t('Soprar · Movimento', 'Exhale · Move')}</Button>}
        <Button autoFocus onClick={cancel}>{t('Cancelar mira', 'Cancel aim')}</Button>
      </div>
      {!beast && action && !move && <small>{t('É preciso ter o Movimento inteiro disponível.', 'Requires your entire Move.')}</small>}
    </section>
  </div>
}
