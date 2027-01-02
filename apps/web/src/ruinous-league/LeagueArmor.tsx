import { useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { displayName, useLanguage, useT } from '../sheet/language'
import { leagueCombatHero } from './combat-hero'
import { changeLeagueArmor } from './hero-armor'
import type { PartyHero } from './party-save'

export function ArmorComparison({ member, next }: { member: PartyHero; next: PartyHero }) {
  const t = useT()
  const before = leagueCombatHero(member)
  const after = leagueCombatHero(next)
  const gear = deriveCharacter(next.choices).gear
  const worn = gear.wornArmor?.item
  return <p>{t('Armadura', 'Armor')} {before.armor} → {after.armor}
    {' · '}{t('Reflexo', 'Reflex')} {before.saves.reflex} → {after.saves.reflex}
    {worn?.armor && <> · {t('Força', 'Might')} {worn.armor.might}+</>}
    {gear.restrained && <strong> · {t('Contido', 'Restrained')}</strong>}
    {member.choices.heroClass === 'barbarian' && worn?.armor && worn.id !== 'light-armor' && worn.armorWeight !== 'light'
      && <> · {t('Sem redução de dano da Fúria', 'No Rage damage reduction')}</>}
  </p>
}

export function LeagueArmor({ member, change, progress, conclusion }: {
  member: PartyHero; change?: (armor: string) => boolean; progress: number; conclusion?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [receipt, setReceipt] = useState('')
  const lastChange = useRef(-Infinity)
  const gear = deriveCharacter(member.choices).gear
  const worn = gear.wornArmor
  const options = worn ? [worn] : gear.lines.filter(line => line.item.armor && line.carried > 0)
  if (!options.length) return null
  return <section className="league-combat-controls">
    {receipt && <p role="status" className="league-receipt">{receipt}</p>}
    <strong>{worn ? t('Vestindo', 'Wearing') + ' · ' + displayName(language, worn.item) : t('Sem armadura', 'Unarmored')}</strong>
    {change && options.map(line => {
      const armor = worn ? '' : line.key
      const next = changeLeagueArmor(member, armor)
      return <div key={line.key}>
        {next ? <ArmorComparison member={member} next={next} /> :
          <p>{t('Não é possível trocar agora. Confira a carga e as condições.', 'Cannot change now. Check load and conditions.')}</p>}
        <Button variant="outlined" disabled={!next} onClick={() => {
          if (performance.now() - lastChange.current < 400 || !change(armor)) return
          lastChange.current = performance.now()
          setReceipt((worn ? t('Tirou', 'Removed') : t('Vestiu', 'Donned')) + ' · ' + displayName(language, line.item)
            + ' · ' + t('1 Cena', '1 Scene') + (conclusion ? '' : ' · ' + (progress + 1) + '/36'))
        }}>
          {worn ? t('Tirar', 'Doff') : t('Vestir', 'Don')} {displayName(language, line.item)} · {t('1 Cena', '1 Scene')}
          {conclusion ? t(' · sem avanço', ' · no clock advance') : ' · ' + progress + ' → ' + (progress + 1) + '/36'}
        </Button>
      </div>
    })}
  </section>
}
