import { namedRelicById } from '@vagabond/domain/relic-equipment'
import { gearRulings, inventoryRules, weaponProperties } from '@vagabond/rulebook/gear'
import type { GearItem, Metal } from '@vagabond/rulebook/gear'
import { gearDescriptionsEn, gearRulingsEn, gearUnitsEn, metalsEn, weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { relicPowerById, relicPowerIsBonus } from '@vagabond/rulebook/relic-powers'
import { alchemyItems } from '@vagabond/rulebook/magic'
import { gripNames, isValuedSupply, outsideInventory, rangeNames } from '@vagabond/domain/gear'
import { distanceText, formatTravelDistance } from '@vagabond/domain/distance'
import { money } from '@vagabond/domain/choices'
import { isCustomGearId } from '@vagabond/domain/custom-gear'
import { FormulaText } from './FormulaText'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))
const ranges = { close: 'Close', near: 'Near', far: 'Far' }
const grips = { '1h': 'One-handed', '2h': 'Two-handed', versatile: 'Versatile' }

export function groupedSlotLabel(t: ReturnType<typeof useT>) {
  const group = inventoryRules.zeroSlotGroup
  return t(`1 espaço a cada ${group} unidades ou fração`, `1 slot per ${group} units, rounded up`)
}

export function EquipmentReference({ item, metal, relic, relicEffects, potency }:  { item: GearItem; metal?: Metal; relic?: { power: 'loyalty'; bound: boolean };
  relicEffects?: { id: string; base: number; effective: number; manual: boolean }[]; potency?: number }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const namedRelic = namedRelicById.get(item.id)
  const weights = { light: t('Leve', 'Light'), medium: t('Média', 'Medium'), heavy: t('Pesada', 'Heavy') }
  const alchemy = alchemyById.get(item.id)
  const description = english ? gearDescriptionsEn[item.id] ?? item.description : item.description
  if (alchemy) return <FormulaText entry={alchemy} potency={potency} />
  return <div className="spell-text">
    <p className="quiet">{item.service ? t('Serviço', 'Service') : outsideInventory(item) ? t('Fora do inventário pessoal', 'Outside personal inventory') : item.slots === null ? t('Ocupação ausente no catálogo', 'Slot cost missing from catalog')
      : isValuedSupply(item.id) ? t('1 espaço por ouro completo na carga, somado por tipo de insumo', '1 slot per full gold of carried value, totaled by supply type')
      : item.slots === 0 ? groupedSlotLabel(t) : t(`${item.slots.toLocaleString('pt-BR')} ${item.slots <= 1 ? 'espaço' : 'espaços'} por unidade`,
        `${item.slots} ${item.slots === 1 ? 'slot' : 'slots'} per unit`)}
      {item.unit && !isValuedSupply(item.id) && ` · ${english ? gearUnitsEn[item.unit] ?? item.unit : distanceText(item.unit, false)}`}</p>
    {!namedRelic && description && <p><MechanicalText text={description} /></p>}
    {relic && <>
      <p><strong>{t('Relíquia · Foco · Lealdade', 'Relic · Trinket · Loyalty')}</strong> · {relic.bound ? t('Vinculada', 'Bound') : t('Sem Vínculo', 'Unbound')}</p>
      <p>{t('Quando vinculada, volta à sua mão após um ataque de arremesso.', 'While Bound, returns to your hand after a thrown attack.')}</p>
      {item.price !== null && <p>{t('Preço unitário', 'Unit price')} · {money(item.price * (metal?.multiplier ?? 1), english)}</p>}
    </>}
    {isCustomGearId(item.id) && <p>{t('Preço unitário', 'Unit price')} · {item.price === null ? t('Desconhecido', 'Unknown') : money(item.price, english)}</p>}
    {relicEffects?.map(({ id, base, effective, manual }) => {
      const power = relicPowerById.get(id)
      if (!power) return null
      const format = (value: number) => relicPowerIsBonus(id) ? `+${value}` : t(`Grau ${value}`, `Rank ${value}`)
      return <p key={id}><strong>{t(power.name, power.original)} · {format(effective)}</strong>
        {effective !== base && <> · {t('base', 'base')} {format(base)} · {t('Toque de Midas', 'Midas Touch')}</>}
        {' · '}<MechanicalText text={english ? power.text.en : power.text.pt} />
        {manual && <> · {t('Resolva o grau efetivo na mesa.', 'Resolve the effective rank at the table.')}</>}
      </p>
    })}
    {namedRelic && <p><MechanicalText text={namedRelic.text[language]} /></p>}
    {item.materialName && <p>{t('Material', 'Material')} · {item.materialName}</p>}
    {item.id === 'ingredients' && <p>{t('10 punhados custam 1 ouro.', '10 handfuls cost 1 gold.')}</p>}
    {item.armor && <p>{t('Armadura', 'Armor')} {item.armor.rating}{item.armorWeight && ` · ${weights[item.armorWeight]}`}
      {' · '}{t('Força requerida', 'Might required')} {item.armor.might}.</p>}
    {item.weapon && <p>{english ? grips[item.weapon.grip] : gripNames[item.weapon.grip]} · {english ? ranges[item.weapon.range] : rangeNames[item.weapon.range]} · {t('Dano', 'Damage')} {item.weapon.die ? 'd' : ''}{item.weapon.damage}</p>}
    {item.weapon?.properties.map((id) => {
      const { name, description } = (english ? weaponPropertiesEn : weaponProperties)[id]
      return <p key={id}><strong>{name}</strong> · <MechanicalText text={description} /></p>
    })}
    {item.transport !== undefined && <p>{t('Capacidade de transporte', 'Transport capacity')} · {item.transport} {t('espaços', 'slots')}{item.travelSpeed !== undefined && ` · ${formatTravelDistance(item.travelSpeed, english)}/${t('jornada', 'shift')}`}</p>}
    {item.ruling && item.ruling !== 'materials' && <p className="hint">{(english ? gearRulingsEn : gearRulings)[item.ruling].description}</p>}
    {metal?.description && <p>{english ? metalsEn[metal.id] : metal.description}</p>}
    {item.page > 0 && <small className="quiet">{t('pág.', 'p.')} {item.page}</small>}
  </div>
}
