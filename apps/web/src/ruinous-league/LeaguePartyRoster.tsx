import { useLayoutEffect, useRef } from 'react'
import { ancestries, classes } from '@vagabond/rulebook/people'
import { statusRules } from '@vagabond/rulebook/status'
import type { GmHero } from '@vagabond/domain/gm-table'
import { legacyIdentity } from '@vagabond/domain/appearance'
import { Sprite } from '../art/Sprite'
import { classIdentityMarker } from '../sheet/identity-icons'
import { ancestryMarker } from '../sheet/RuleMarker'
import { useLanguage, useT } from '../sheet/language'
import type { PartyHero } from './party-save'

export function LeaguePartyRoster({ members, heroes, selected, locked, select, turn, pendingHero }: {
  members: readonly PartyHero[]
  pendingHero?: PartyHero
  heroes: readonly GmHero[]
  selected?: number
  locked: boolean
  select: (id: number) => void
  turn?: (hero: GmHero) => { ready: boolean; second?: boolean; movement?: string; reaction: boolean; hold?: 'action' | 'move'; warded: boolean; missed: boolean; suspendedBurn: boolean; petrified: boolean }
}) {
  const t = useT()
  const language = useLanguage()
  const roster = useRef<HTMLUListElement>(null)
  const combat = !!turn
  useLayoutEffect(() => {
    const list = roster.current
    if (!list || list.scrollWidth <= list.clientWidth) return
    const active = list.querySelector('[data-selected="true"]')
    if (!active) return
    const card = active.getBoundingClientRect()
    const bounds = list.getBoundingClientRect()
    if (card.left < bounds.left || card.right > bounds.right) list.scrollLeft += card.left - bounds.left
  }, [combat, selected, heroes.length])
  const compact = heroes.length > 1
  let summary = ''
  const cards = <ul ref={roster} data-many={compact || undefined} className="league-party-roster" aria-label={t('PV dos heróis', 'Hero HP')}>
    {heroes.map((hero) => {
      const { id, hp, maxHp, mana, maxMana, name, combat } = hero
      const member = members.find((entry) => entry.id === id)
      const heroClass = classes.find((entry) => entry.id === member?.choices.heroClass)
      const ancestry = ancestries.find((entry) => entry.id === member?.choices.ancestry)
      const icons = [heroClass && classIdentityMarker(heroClass, language), ancestry && ancestryMarker(ancestry, language)]
      const status = turn?.(hero)
      const details: string[] = []
      const spent = member?.choices.tracking?.castingHpSpent
      if (spent) details.push(t(`−${spent} PV máximos até o Descanso`, `−${spent} maximum HP until Rest`))
      if (combat?.fatigue) details.push(t(`Fadiga ${combat.fatigue}`, `Fatigue ${combat.fatigue}`))
      const luck = (pendingHero?.id === id ? pendingHero.choices.tracking?.luck : undefined) ?? combat?.luck
      const regeneration = member?.choices.tracking?.regenerationPotion
      const conditions = hero.conditions.filter((condition) => condition !== 'fatigued' || !combat?.fatigue)
        .map((condition) => statusRules[condition][language].name)
      if (status?.suspendedBurn) conditions.push(t('Chamas mágicas suspensas', 'Magical flames suspended'))
      if (status?.petrified) conditions.push(t('Petrificado', 'Petrified'))
      if (hp && regeneration) conditions.push(`${t('Regeneração', 'Regeneration')} Cd${regeneration.die}`)
      if (member?.fallen) conditions.push(t('Caído', 'Fallen'))
      if (status?.missed) conditions.push(t('Perdeu o primeiro turno', 'Missed the first Turn'))
      if (status?.warded) details.push(t('Escudo Arcano · +1 Armadura', 'Ward · +1 Armor'))
      if (status?.second) details.push(t('Segunda arma disponível', 'Second weapon ready'))
      if (status?.hold) details.push(status.hold === 'action' ? t('Ação preparada', 'Held Action') : t('Movimento preparado', 'Held Move'))
      if (status?.reaction) details.push(t('Reação disponível', 'Reaction available'))
      if (id === selected) summary = [
        status?.movement,
        mana != null && maxMana != null && `${mana}/${maxMana} Mana`,
        luck != null && t(`Sorte ${luck}`, `Luck ${luck}`),
        ...conditions, ...details,
      ].filter(Boolean).join(' · ')
      return <li key={id} data-alert={conditions.length > 0 || details.length > 0 || undefined} data-selected={id === selected} data-injured={hp != null && maxHp != null && hp < maxHp}>
        <span className="league-mini" aria-hidden="true"><Sprite portrait={combat?.sprite ?? legacyIdentity(hero.ancestry)} east /></span>
        <button type="button" aria-label={t(`Selecionar ${name}`, `Select ${name}`)} aria-pressed={id === selected}
          disabled={locked || !hp} onClick={() => select(id)}>
          <strong>{name}</strong>
          <span className="league-party-icons">{icons.map((icon) => icon && <icon.icon key={icon.label}
            size={14} color={icon.color} role="img" aria-label={icon.label} />)}</span>
        </button>
        <span className="league-party-resources"><strong>{hp} / {maxHp} {t('PV', 'HP')}</strong>
          {mana != null && maxMana != null && <span>{mana} / {maxMana} Mana</span>}
          {luck != null && <small>{t(`Sorte ${luck}`, `Luck ${luck}`)}</small>}
        </span>
        <span className="league-hp-track" aria-hidden="true"><i style={{ width: `${maxHp ? Math.min(100, (hp ?? 0) * 100 / maxHp) : 0}%` }} /></span>
        {status && !!hp && !status.missed && <span className="league-turn-resources">
          <b data-ready={status.ready}>{status.ready ? t('1 Ação', '1 Action') : t('0 Ações', '0 Actions')}</b>
          {status.movement && <span>{status.movement}</span>}
        </span>}
        {(conditions.length > 0 || details.length > 0) && <span className="league-party-detail">
          {!!conditions.length && <span className="league-party-conditions">{conditions.join(' · ')}</span>}
          {conditions.length && details.length ? ' · ' : ''}{details.join(' · ')}
        </span>}
      </li>
    })}
  </ul>
  return <>{cards}{compact && <div className="league-party-summary">{summary}</div>}</>
}
