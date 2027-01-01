import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { DiceResults } from '../sheet/DiceResults'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import { deriveCharacter, type Character } from '@vagabond/domain/character'
import { contextualDamageTotal } from '@vagabond/domain/quick-roll'
import { damageRollText } from '@vagabond/domain/attack-dice'
import { gmCountdownFace } from '@vagabond/domain/gm-tactical-events'
import { alchemyHealing } from '@vagabond/rulebook/alchemy-effects'
import { isRegenerationPotion, recoveryPotion, regenerationDamageRoll } from '@vagabond/domain/item-use'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import type { PartyHero } from './party-save'
import { availableLeagueRecovery } from './recovery-potions'
import type { RecoveryReceipt } from './recovery-potions'

export function PotionEffect({ id, sheet, inspiration }: { id: string; sheet: Character; inspiration?: boolean }) {
  const t = useT()
  const potion = recoveryPotion(id, sheet)
  const die = isRegenerationPotion(id) && gmCountdownFace(alchemyHealing[id])
  const roll = potion?.roll ?? (die && regenerationDamageRoll(sheet, die))
  if (!roll) return null
  return <small className="league-offer">{damageRollText(roll)}
    {potion?.resource === 'mana' ? t(' Mana · só repetir após recuperar Mana com Descanso', ' Mana · regain Mana by Resting before using another')
      : (inspiration && !die ? ' + d6' : '') + t(' PV', ' HP') + (die ? t(' por rodada', ' per round') : '')}</small>
}

function DrinkPreview({ hero, id, count, combat, inspiration }: {
  hero: PartyHero; id: string; count: number; combat?: boolean; inspiration?: boolean
}) {
  const t = useT()
  const sheet = deriveCharacter(hero.choices)
  const tracking = hero.choices.tracking
  const { hp, maxHp, mana, maxMana } = currentResources(sheet, tracking)
  const health = recoveryPotion(id, sheet)?.resource !== 'mana'
  const sick = health && sheetConditionEffects(sheet, tracking).active.has('sickened')
  return <div className="league-drink-preview">
    <strong>{hero.choices.name} · {health ? t('PV', 'HP') + ' ' + hp + '/' + maxHp : 'Mana ' + mana + '/' + maxMana}</strong>
    <PotionEffect id={id} sheet={sheet} inspiration={inspiration} />
    {sick && <small>{t('Enjoado · −2 por dado de cura', 'Sickened · −2 per healing die')}</small>}
    <span>{t('Na mochila', 'Carried')} {count} → {count - 1}{combat && t(' · 1 Ação', ' · 1 Action')}</span>
  </div>
}

export function LeagueRecovery({ move, hero, enabled = true, drink, combat, inspiration, doomed }: { hero: PartyHero; doomed?: boolean; combat?: boolean; inspiration?: boolean; enabled?: boolean; drink: (key: string) => boolean; move?: { label: string; drink: (key: string) => boolean } }) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('')
  const [failed, setFailed] = useState(false)
  const options = availableLeagueRecovery(hero, doomed)
  const selected = options.find(({ line }) => line.key === picked) ?? options[0]
  if (!selected) return null
  return <>
    <Button disabled={!enabled && !move} aria-haspopup="dialog" onClick={() => { setOpen(true); setFailed(false) }}>
      {t('Beber poção', 'Drink potion')}
    </Button>
    {open && <PlayDialog title={t('Beber poção', 'Drink potion')} open onClose={() => setOpen(false)}
      footer={<>
        {move && <Button variant="outlined" onClick={() => {
          if (move.drink(selected.line.key)) setOpen(false)
          else setFailed(true)
        }}>{t('Beber', 'Drink')} · {move.label}</Button>}
        <Button variant="contained" disabled={!enabled} onClick={() => {
        if (drink(selected.line.key)) setOpen(false)
        else setFailed(true)
      }}>{move ? t('Beber · 1 Ação', 'Drink · 1 Action') : t('Beber', 'Drink')}</Button></>}>
      <label className="field league-buyer">{t('Poção', 'Potion')}
        <select value={selected.line.key} onChange={(event) => setPicked(event.target.value)}>
          {options.map(({ line }) => <option key={line.key} value={line.key}>{displayName(language, line.item)} · {line.carried}</option>)}
        </select>
      </label>
      <DrinkPreview hero={hero} id={selected.line.item.id} count={selected.line.carried} combat={combat && !move} inspiration={inspiration} />
      {failed && <Toast severity="error" onDismiss={() => setFailed(false)}>{t('O uso da poção não foi salvo.', 'Potion use was not saved.')}</Toast>}
    </PlayDialog>}
  </>
}

export function LeagueRecoveryResult({ receipt, name }: { receipt: RecoveryReceipt; name: string }) {
  const t = useT()
  const unit = receipt.resource === 'hp' ? t('PV', 'HP') : 'Mana'
  const heading = receipt.item.startsWith('potion-regeneration-') ? t('Regeneração', 'Regeneration') : t('Recuperação', 'Recovery')
  const faces = { ...receipt.roll, groups: receipt.roll.groups.map((group) => ({ ...group, damage: undefined })) }
  const sum = faces.groups.reduce((total, group) => total + group.dice.flat().reduce((a, b) => a + b, 0), 0)
  const rolled = contextualDamageTotal(receipt.roll) ?? sum
  const adjusted = Math.max(0, rolled - receipt.penalty)
  return <div>
    <p className="quiet" role="status">{heading} · {name} +{receipt.restored} {unit}</p>
    <details onToggle={event => {
      if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: 'nearest' })
    }}>
      <summary>{t('Rolagem da poção', 'Potion roll')}</summary>
      <DiceResults result={faces} />
      <strong>{sum}{rolled > sum && ' + ' + (rolled - sum)}{!!receipt.penalty && ' − ' + receipt.penalty}
        {' = '}{rolled - receipt.penalty}{adjusted === 0 && rolled < receipt.penalty && ' → 0'} {unit}
        {adjusted > receipt.restored && t(' · Limite de ', ' · Capped at max ') + unit}</strong>
      {!!receipt.penalty && <p className="quiet">{t(`Enjoado · −${receipt.penalty} na cura`, `Sickened · −${receipt.penalty} to healing`)}</p>}
    </details>
  </div>
}
