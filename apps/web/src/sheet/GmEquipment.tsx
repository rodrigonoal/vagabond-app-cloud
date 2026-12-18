import { handMagic, heldKey } from '@vagabond/domain/weapon-magic'
import { useState } from 'react'
import { itemById, isMusicalInstrument } from '@vagabond/domain/gear'
import { handChoices, handIds } from '@vagabond/domain/gear-actions'
import { gmEquipHero, gmGearView, gmHeroKit } from '@vagabond/domain/gm-equipment'
import { gmHarpyFlight, gmPortraitPose } from '@vagabond/domain/gm-visual-status'
import type { GmHero, GmToken } from '@vagabond/domain/gm-table'
import { isPortableLight } from '@vagabond/domain/light-items'
import { Sprite } from '../art/Sprite'
import { PlayDialog } from './PlayDialog'
import { useT, useLanguage } from './language'

const catalog = [...itemById.values()].filter(
  (item) =>
    !item.service &&
    (item.weapon ||
      item.focus ||
      item.armor ||
      item.clothing ||
      item.backpack ||
      isPortableLight(item.id) ||
      isMusicalInstrument(item) ||
      item.id === 'trinket'),
)

export function GmEquipment({
  hero,
  mode,
  save,
  close,
}: {
  hero: GmHero
  mode?: GmToken['movementMode']
  save: (apply: (hero: GmHero) => GmHero) => void
  close: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const wearLabels = {
    armor: t('Armadura', 'Armor'),
    clothing: t('Roupa', 'Clothing'),
    backpack: t('Mochila', 'Backpack'),
  }
  const [kit, setKit] = useState(() => gmHeroKit(hero))
  const [add, setAdd] = useState('')
  const { gear, hands, sprite } = gmGearView(hero, kit)
  const airborne = gmHarpyFlight(sprite.ancestry, mode)
  const [override, setOverride] = useState(false)
  const locked = airborne && !override
  const magic=hero.combat?.weaponMagic?.filter(m=>!kit.expired?.includes(m.weapon))
  const name = (key: string) => kit.items.find((row) => row.key === key)?.names[english ? 1 : 0] ?? key
  const include = () => {
    const item = itemById.get(add)
    if (!item) return
    const present = kit.items.some((row) => row.key === add)
    const items = present
      ? kit.items.map((row) =>
          row.key === add ? { ...row, quantity: row.quantity + 1, carried: (row.carried ?? row.quantity) + 1 } : row,
        )
      : [...kit.items]
    if (!present) items.push({ key: add, names: [item.name, item.original], quantity: 1, carried: 1 })
    setKit({ ...kit, items })
    setAdd('')
  }
  return (
    <PlayDialog
      className="gm-refined-dialog gm-kit"
      title={t('Equipar', 'Equip') + ' · ' + hero.name}
      open
      onClose={close}
      footer={
        <>
          <button type="button" className="gm-button" onClick={close}>
            {t('Cancelar', 'Cancel')}
          </button>
          <button
            type="button"
            className="gm-button primary"
            disabled={locked && !!(kit.slots.left || kit.slots.right)}
            onClick={() => {
              save((current) => gmEquipHero(current, kit, { mode, override }))
              close()
            }}
          >
            {t('Aplicar na mesa', 'Apply to table')}
          </button>
        </>
      }
    >
      <div className="gm-kit-intro">
        <Sprite imbuements={handMagic({weaponMagic:magic,loadout:kit.slots})} portrait={gmPortraitPose(sprite, mode)} />
        <div>
          <strong>{hero.name}</strong>
          <p>
            {t(
              'As alterações ficam nesta mesa. A ficha original do jogador permanece intacta.',
              'Changes stay at this table. The player’s original sheet is unchanged.',
            )}
          </p>
        </div>
      </div>
      {hero.combat?.weaponMagic?.filter(m=>m.spell).map(({weapon,spell})=><label key={weapon}>
        <input type="checkbox" checked={!!kit.expired?.includes(weapon)} onChange={e=>setKit({...kit,expired:e.target.checked
          ? [...kit.expired??[],weapon] : kit.expired?.filter(k=>k!==weapon)})}/>
        {t('Encerrar imbuimento','End imbuement')} · {name(weapon.slice(0,weapon.lastIndexOf('-')))} #{weapon.split('-').at(-1)} · {spell}
      </label>)}
      {airborne && <>
        <p role="status">{t('Pouse antes de equipar itens nas mãos.', 'Land before equipping handheld items.')}</p>
        <label><input type="checkbox" checked={override} onChange={event => setOverride(event.target.checked)} />
          {t('Exceção do Mestre · permitir equipamento em voo', 'GM override · allow equipment in flight')}</label>
      </>}
      <div className="gm-kit-fields">
        {handIds.map((hand) => {
          const current = hands[hand]
          const choices = handChoices(gear, hands, hand)
          const other = hand === 'left' ? 'right' : 'left'
          return (
            <label className="field" key={hand}>
              {hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')}
              <select
                disabled={locked && !current}
                value={current?.id ?? ''}
                onChange={(event) => {
                  if (locked && event.target.value) return
                  const choice = choices.find((c) => c.id === event.target.value)
                  const slots = { ...kit.slots, [hand]: choice?.id }
                  if (choice?.hands === 2) slots[other] = choice.id
                  else if (current?.hands === 2) slots[other] = undefined
                  setKit({ ...kit, slots })
                }}
              >
                <option value="">{t('Livre', 'Empty')}</option>
                {!locked && choices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {name(c.line.key)}
                    {hero.combat?.released?.includes(heldKey(c.id)!)?t(' · recuperar',' · recover'):''}
                    {c.kind === 'weapon' && c.line.carried > 1 ? ' #' + c.copy : ''}
                    {c.kind === 'focus'
                      ? t(' · foco', ' · focus')
                      : c.hands === 2
                        ? t(' · duas mãos', ' · two hands')
                        : c.kind === 'weapon'
                          ? t(' · uma mão', ' · one hand')
                          : ''}
                  </option>
                ))}
              </select>
            </label>
          )
        })}
        {(['armor', 'clothing', 'backpack'] as const).map((slot) => (
          <label key={slot} className="field">
            {wearLabels[slot]}
            <select
              aria-label={wearLabels[slot]}
              value={kit.slots[slot] ?? ''}
              onChange={(event) => setKit({ ...kit, slots: { ...kit.slots, [slot]: event.target.value || undefined } })}
            >
              <option value="">{t('Nenhuma', 'None')}</option>
              {gear.lines
                .filter((line) => line.carried && line.item[slot])
                .map((line) => (
                  <option key={line.key} value={line.key}>
                    {name(line.key)}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
      <p className="quiet">
        {t(
          'Para usar um item de duas mãos, libere a outra mão. As luzes acendem ao equipar. Ajuste em Inspecionar mapa → Fontes de luz.',
          'Free the other hand for two-handed items. Lights turn on when equipped. Adjust under Inspect map → Light sources.',
        )}
      </p>
      <div className="gm-kit-add">
        <label className="field">
          {t('Adicionar ao inventário da mesa', 'Add to table inventory')}
          <select value={add} onChange={(event) => setAdd(event.target.value)}>
            <option value="">{t('Escolha um item', 'Choose an item')}</option>
            {catalog
              .map((item) => ({ id: item.id, name: english ? item.original : item.name }))
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        </label>
        <button type="button" className="gm-button" disabled={!add} onClick={include}>
          {t('Adicionar', 'Add')}
        </button>
      </div>
      {kit.items.length > 0 && (
        <p className="quiet">{kit.items.map((row) => row.names[english ? 1 : 0] + ' ×' + row.quantity).join(' · ')}</p>
      )}
    </PlayDialog>
  )
}
