import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { DiceResults } from '../sheet/DiceResults'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import type { PartyHero } from './party-save'
import { availableLeagueRecovery } from './recovery-potions'
import type { RecoveryReceipt } from './recovery-potions'

export function LeagueRecovery({ hero, enabled = true, drink }: { hero: PartyHero; enabled?: boolean; drink: (key: string) => boolean }) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('')
  const [failed, setFailed] = useState(false)
  const options = availableLeagueRecovery(hero)
  const selected = options.find(({ line }) => line.key === picked) ?? options[0]
  if (!selected) return null
  return <>
    <Button disabled={!enabled} aria-haspopup="dialog" onClick={() => { setOpen(true); setFailed(false) }}>
      {t('Beber poção', 'Drink potion')}
    </Button>
    {open && <PlayDialog title={t('Beber poção', 'Drink potion')} open onClose={() => setOpen(false)}
      footer={<Button variant="contained" disabled={!enabled} onClick={() => {
        if (drink(selected.line.key)) setOpen(false)
        else setFailed(true)
      }}>{t('Beber', 'Drink')}</Button>}>
      <label className="field">{t('Poção', 'Potion')}
        <select value={selected.line.key} onChange={(event) => setPicked(event.target.value)}>
          {options.map(({ line }) => <option key={line.key} value={line.key}>{displayName(language, line.item)} · {line.carried}</option>)}
        </select>
      </label>
      {failed && <Toast severity="error" onDismiss={() => setFailed(false)}>{t('O uso da poção não foi salvo.', 'Potion use was not saved.')}</Toast>}
    </PlayDialog>}
  </>
}

export function LeagueRecoveryResult({ receipt, name }: { receipt: RecoveryReceipt; name: string }) {
  const t = useT()
  const unit = receipt.resource === 'hp' ? t('PV', 'HP') : 'Mana'
  const heading = receipt.item.startsWith('potion-regeneration-') ? t('Regeneração', 'Regeneration') : t('Recuperação', 'Recovery')
  const faces = { ...receipt.roll, groups: receipt.roll.groups.map((group) => ({ ...group, damage: undefined })) }
  return <div>
    <p className="quiet" role="status">{heading} · {name} +{receipt.restored} {unit}</p>
    <details>
      <summary>{t('Rolagem da poção', 'Potion roll')}</summary>
      <DiceResults result={faces} />
      {!!receipt.penalty && <p className="quiet">{t(`Enjoado · −${receipt.penalty} na cura`, `Sickened · −${receipt.penalty} to healing`)}</p>}
    </details>
  </div>
}
