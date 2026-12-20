import { spellById } from '@vagabond/domain/abilities'
import { hexLimit } from '@vagabond/domain/hex'
import type { GmEncounter, GmHero } from '@vagabond/domain/gm-table'
import { displayName, useLanguage, useT } from './language'

export function hexChoices(hero: GmHero, encounter: GmEncounter, spell: string) {
  const active = encounter.hexes?.find(row => row.heroId === hero.id)
  const target = active ? encounter.enemies.find(enemy => enemy.id === active.enemyId)?.name : hero.combat?.hexTarget
  const level = hero.level ?? 1
  const full = active && active.spells.length >= hexLimit(level) && !!spell && !active.spells.includes(spell)
  const enemies = encounter.enemies.filter(enemy => enemy.hp > 0 && !enemy.remains && enemy.kind !== 'npc'
    && !(full && (level >= 4 || active.enemyId === enemy.id)))
  const ids = new Set(enemies.map(enemy => enemy.id))
  const tokens = encounter.tokens.filter(token => token.enemyId !== undefined && ids.has(token.enemyId))
  return { target, active, enemies, tokens, full }
}

export function GmHexPanel({ hero, choices, spell, change, choose }: {
  hero: GmHero; choices: ReturnType<typeof hexChoices>; spell: string
  change: (spell: string) => void; choose: (id: number | null) => void
}) {
  const t = useT()
  const language = useLanguage()
  const { active, target, enemies, tokens, full } = choices
  const unplaced = enemies.filter(enemy => !tokens.some(token => token.enemyId === enemy.id))
  const label = (id: string) => {
    const entry = spellById.get(id)
    return entry ? displayName(language, entry) : id
  }
  return <>
    <strong>{hero.name} · {t('Maldição', 'Hex')}</strong>
    {target && <span>{target} {active?.spells.map(label).join(' · ')}</span>}
    {!!hero.combat?.spells.length && <select aria-label={t('Feitiço', 'Spell')} value={spell} onChange={event => change(event.target.value)}>
      <option value="">{t('Somente marcar alvo', 'Mark target only')}</option>
      {hero.combat.spells.map(id => <option key={id} value={id}>{label(id)}</option>)}
    </select>}
    <span role="status">{tokens.length ? t('Clique no inimigo.', 'Click an enemy.')
      : full ? t('Limite de feitiços atingido.', 'Spell limit reached.')
      : !enemies.length && t('Nenhum inimigo disponível.', 'No available enemies.')}</span>
    {!!unplaced.length && <select aria-label={t('Fora do mapa', 'Off map')} value="" onChange={event => choose(Number(event.target.value))}>
      <option value="" disabled>{t('Fora do mapa', 'Off map')}</option>
      {unplaced.map(enemy => <option key={enemy.id} value={enemy.id}>{enemy.name} #{enemy.id}</option>)}
    </select>}
    {target && <button type="button" className="gm-button" onClick={() => choose(null)}>{t('Encerrar Maldição', 'End Hex')}</button>}
  </>
}
