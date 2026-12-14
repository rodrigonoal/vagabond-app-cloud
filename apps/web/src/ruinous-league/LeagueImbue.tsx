import { useState } from 'react'
import Button from '@mui/material/Button'
import { Sparkles } from 'lucide-react'
import { spellById } from '@vagabond/domain/abilities'
import { displayName, useLanguage, useT } from '../sheet/language'
import { leagueImbueOptions, leagueImbueProfile } from './hero-imbue'
import type { PartyHero } from './party-save'

export function LeagueImbue({ hero, valid, prepare }: { hero: PartyHero;
  valid: (weapon: string, spell: string, steps: number) => boolean;
  prepare: (weapon: string, spell: string, steps: number) => boolean;
}) {
  const t = useT()
  const language = useLanguage()
  const details = hero.choices.tracking?.details
  const recorded = spellById.get(details?.['imbued-spell'] ?? '')
  const [pickedWeapon, setWeapon] = useState('')
  const [pickedSpell, setSpell] = useState('')
  const [steps, setSteps] = useState(0)
  const { spells, weapons, continual } = leagueImbueOptions(hero)
  if (!spells.length) return null
  const weapon = weapons.find(({ id }) => id === (pickedWeapon || details?.['imbued-weapon'])) ?? weapons[0]
  const spell = spells.find(({ entry }) => entry.id === (pickedSpell || recorded?.id)) ?? spells[0]
  const profile = weapon && leagueImbueProfile(hero, weapon.id, spell.entry.id, steps)
  return <details className="league-combat-controls league-imbue-setup">
    <summary className="league-cast-label"><Sparkles size={16} aria-hidden="true" />
      {continual ? t('Imbuir contínuo', 'Continual Imbue') : t('Imbuir arma', 'Imbue Weapon')}
      {recorded && ` · ${displayName(language, recorded)}`}
    </summary>
    {!weapon ? <p>{t('Empunhe uma arma para imbuir.', 'Wield a weapon to imbue it.')}</p> : <>
      <div className="league-combat-fields">
        <label className="field">{t('Arma para imbuir', 'Weapon to imbue')}<select value={weapon.id} onChange={(event) => setWeapon(event.target.value)}>
          {weapons.map(({ id, item }) => <option key={id} value={id}>{displayName(language, item)}</option>)}
        </select></label>
        <label className="field">{t('Feitiço de imbuimento', 'Imbue spell')}<select value={spell.entry.id} onChange={(event) => setSpell(event.target.value)}>
          {spells.map(({ entry }) => <option key={entry.id} value={entry.id}>{displayName(language, entry)}</option>)}
        </select></label>
        <label className="field">{t('Dados adicionais', 'Additional dice')}<input type="number" min="0" max="18" value={steps}
          onChange={(event) => setSteps(event.target.valueAsNumber || 0)} /></label>
      </div>
      {profile && <p>{t('Ao acertar', 'On a hit')} · {profile.cast.mana} Mana · {t('Dificuldade da Conjuração', 'Cast difficulty')} {profile.difficulty}</p>}
      <Button variant="outlined" disabled={!valid(weapon.id, spell.entry.id, steps)} onClick={() => prepare(weapon.id, spell.entry.id, steps)}>
        {t('Preparar imbuimento', 'Prepare Imbue')}
      </Button>
    </>}
  </details>
}
