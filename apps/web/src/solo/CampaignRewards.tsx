import { useState } from 'react'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import type { SoloState } from './engine'
import type { CampaignRecord } from './library'
import type { HeroLink } from './PlayArea'
import { outstandingRewards } from './rewards'
import type { RewardKind, RewardSubmission } from './rewards'

export function CampaignRewards({ campaign, state, heroes, recipients, close, save }: {
  campaign: CampaignRecord; state: SoloState; heroes: HeroLink[]; recipients: HeroLink[]
  close: () => void; save: (input: RewardSubmission) => Promise<boolean>
}) {
  const t = useT()
  const [hero, setHero] = useState(recipients[0]?.id ?? '')
  const [kind, setKind] = useState<RewardKind>('xp')
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const sheet = recipients.find(member => member.id === hero)
  const receipts = new Set(kind === 'xp' ? sheet?.rewardReceipts : heroes.flatMap(member => member.rewardReceipts ?? []))
  const entries = outstandingRewards(campaign, state, hero, kind, receipts)
  const pending = entries.filter(entry => selected.includes(entry.key))
  const total = pending.reduce((sum, entry) => sum + entry.amount, 0)
  const submit = async (alreadyRecorded: boolean) => {
    if (!sheet || !total || busy) return
    setBusy(true)
    setNotice('')
    try {
      if (await save({ hero, kind, keys: pending.map(entry => entry.key), alreadyRecorded })) {
        setSelected([])
        setNotice(alreadyRecorded ? t('Recompensas marcadas como registradas.', 'Rewards marked as recorded.')
          : t('Recompensas creditadas na ficha de ', 'Rewards credited to ') + sheet.name + '.')
      } else setNotice(t('A ficha ou as recompensas mudaram. Confira a seleção e tente de novo.',
        'The sheet or rewards changed. Check the selection and try again.'))
    } finally { setBusy(false) }
  }
  return <PlayDialog title={t('Recompensas da campanha', 'Campaign rewards')} open wide className="solo-reward-dialog" onClose={close}>
    <div className="solo-reward-controls">
      <label className="field">{t('Ficha que recebe', 'Receiving sheet')}
        <select value={hero} disabled={busy} onChange={event => {
          setHero(event.currentTarget.value)
          setSelected([])
          setNotice('')
        }}>{recipients.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
      </label>
      <label className="field">{t('Tipo de recompensa', 'Reward type')}
        <select value={kind} disabled={busy} onChange={event => {
          setKind(event.currentTarget.value as RewardKind)
          setSelected([])
          setNotice('')
        }}><option value="xp">XP</option><option value="silver">{t('Pratas', 'Silver')}</option></select>
      </label>
    </div>
    {notice && <p role="status">{notice}</p>}
    {entries.length === 0 ? <p>{t('Nenhuma recompensa pendente nesta seleção.', 'There are no pending rewards for this selection.')}</p> :
      <fieldset className="solo-reward-list" disabled={busy}>
        <legend>{t('Recompensas pendentes', 'Pending rewards')}</legend>
        <label className="solo-reward-entry">
          <input type="checkbox" checked={pending.length === entries.length}
            onChange={event => setSelected(event.currentTarget.checked ? entries.map(entry => entry.key) : [])} />
          <strong>{t('Selecionar todas', 'Select all')}</strong>
        </label>
        {entries.map(entry => <label key={entry.key} className="solo-reward-entry">
          <input type="checkbox" checked={selected.includes(entry.key)} onChange={event => {
            setSelected(event.currentTarget.checked ? [...selected, entry.key] : selected.filter(key => key !== entry.key))
          }} />
          <span>{t(...entry.title)}{entry.place && <small>{t(...entry.place)}</small>}</span>
          <strong>{entry.amount} {kind === 'xp' ? 'XP' : t('pratas', 'silver')}</strong>
        </label>)}
      </fieldset>}
    {entries.length > 0 && <div className="solo-actions solo-reward-submit">
      <button type="button" className="button solo-primary" disabled={!total || busy} onClick={() => void submit(false)}>
        {t('Creditar', 'Credit')} {total} {kind === 'xp' ? 'XP' : t('pratas', 'silver')}</button>
      <button type="button" className="button" disabled={!total || busy} onClick={() => void submit(true)}>
        {t('Marcar como já registrado', 'Mark as already recorded')}</button>
    </div>}
  </PlayDialog>
}
