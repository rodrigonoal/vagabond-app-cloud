import { useState } from 'react'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { useT } from '../sheet/language'
import { attackSkillName } from './hero-attack'
import type { HeroLink } from './PlayArea'
import type { CombatMovement } from './combat-movement'
import { combatWebArmor, combatWebHp, webAttackOptions } from './combat-web'
import type { WebStrike } from './combat-web'

export function WebControls({ board, target, heroes, movement, available, saving, send }: {
  board: GmEncounter; target: GmToken; heroes: readonly (HeroLink | undefined)[]; movement?: CombatMovement
  available: (id: number) => boolean; saving: boolean; send: (action: WebStrike) => Promise<boolean>
}) {
  const t = useT()
  const [actor, setActor] = useState<number>()
  const [weaponIndex, setWeaponIndex] = useState(0)
  const attackers = heroes.flatMap((hero, index) => {
    const id = index + 1
    if (!hero?.inventory || !available(id)) return []
    const attacks = webAttackOptions(board, movement, target, id, hero.inventory)
    return attacks.length ? [{ id, name: hero.name, attacks }] : []
  })
  const attacker = attackers.find(entry => entry.id === actor) ?? attackers[0]
  const plan = attacker?.attacks[weaponIndex]
  return <section className="solo-card" aria-label={t('Teia', 'Web')}>
    <h4>{t('Teia', 'Web')}</h4>
    <p>{target.web?.hp}/{combatWebHp} {t('PV', 'HP')} · {t('Armadura', 'Armor')} {combatWebArmor}</p>
    {attacker && <div className="solo-attack-fields">
      <label className="field">{t('Quem ataca?', 'Who attacks?')}
        <select value={attacker.id} onChange={event => { setActor(Number(event.currentTarget.value)); setWeaponIndex(0) }}>
          {attackers.map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
        </select>
      </label>
      <label className="field">{t('Arma', 'Weapon')}
        <select value={plan ? weaponIndex : ''} onChange={event => setWeaponIndex(Number(event.currentTarget.value))}>
          {attacker.attacks.map((attack, index) => <option value={index} key={index}>{t(...attack.weaponName)} · {t(...attackSkillName(attack.skill))}</option>)}
        </select>
      </label>
      <button type="button" className="button" disabled={saving || !plan}
        onClick={() => { if (plan) void send({ type: 'webStrike', key: 'attack-' + crypto.randomUUID(), plan }) }}>
        {t('Atacar teia', 'Attack web')}
      </button>
    </div>}
  </section>
}
