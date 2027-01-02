import { useState } from 'react'
import Button from '@mui/material/Button'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { InventoryItemGroups, InventoryItemRow } from '../sheet/InventoryEquipControls'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import { LeagueEnchantment } from './LeagueEnchantment'
import { readLeagueScroll } from './enchantment'
import { eligiblePartyHero } from './party-save'

export function TownEquipment({ state, close, save }: {
  state: Decisions; close: () => void; save: (patch: Partial<Decisions>) => boolean
}) {
  const language = useLanguage()
  const t = useT()
  const [original] = useState(state)
  const [draft, setDraft] = useState(state)
  const before = deriveCharacter(original).gear
  const sheet = deriveCharacter(draft)
  const { gear } = sheet
  const valid = eligiblePartyHero(draft, sheet)
  const details = (load: typeof gear) => [
    t('Carga', 'Load') + ' ' + load.occupied + '/' + load.capacity,
    t('Mãos', 'Hands') + ' ' + load.hands + '/2',
    t('Armadura', 'Armor') + ' ' + load.armorRating,
  ].join(' · ')
  return <PlayDialog title={t('Equipamento', 'Equipment') + ' · ' + state.name} open onClose={close} wide
    className="league-equipment" footer={<>
      <Button onClick={close}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!valid || original !== state || draft === original}
        onClick={() => { if (save(draft)) close() }}>{t('Aplicar equipamento', 'Apply equipment')}</Button>
    </>}>
    <div className="league-equipment-summary">
      <p>{details(before)}</p>
      <small>{t('E · Mão esquerda', 'L · Left hand')}　{t('D · Mão direita', 'R · Right hand')}</small>
      <strong role="status">{draft === original ? t('Escolha o que equipar.', 'Choose what to equip.') : '→ ' + details(gear)}</strong>
      {!valid && <p role="alert">{t('Confira a carga e libere as mãos antes de aplicar.', 'Check your load and free your hands before applying.')}</p>}
      {original !== state && <p role="alert">{t('A ficha mudou. Reabra para ver a versão atual.', 'Your sheet changed. Reopen to see the current version.')}</p>}
    </div>
    <LeagueEnchantment state={draft} sheet={sheet} mode="town" read={weapon => {
      const updated = readLeagueScroll(draft, weapon)
      if (updated) setDraft(updated)
      return !!updated
    }} />
    <InventoryItemGroups gear={gear} hideEmpty>{line => <InventoryItemRow key={line.key} state={draft} sheet={sheet}
      change={patch => setDraft(previous => ({ ...previous, ...patch }))} line={line}>
      <span>{displayName(language, line.item)}{line.metal && ' · ' + displayName(language, line.metal)}
        {line.carried === line.quantity ? ' ×' + line.quantity : ' · ' + line.carried + '/' + line.quantity + t(' na carga', ' carried')}</span>
    </InventoryItemRow>}</InventoryItemGroups>
  </PlayDialog>
}
