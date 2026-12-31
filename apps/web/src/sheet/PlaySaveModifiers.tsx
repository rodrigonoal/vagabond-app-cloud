import type { ReactNode } from 'react'
import { damageTypes } from './RuleMarker'
import { traitTitles } from '@vagabond/rulebook/editorial-names'
import { situationalSaveReminders } from '@vagabond/domain/save-reminders'
import { statusRules } from '@vagabond/rulebook/status'
import type { Character } from '@vagabond/domain/character'
import { holyDiverSaveInEnglish, holyDiverSaves } from '@vagabond/domain/class-modifiers'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { elementName } from '@vagabond/rulebook/draconic'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { beastStatText } from './beast-display'
import { conditionVisuals } from './condition-visuals'
import { displayName, useLanguage, useT } from './language'
import type { Language } from './language'

const saveNames = {
  endure: ['Fortitude', 'Endure'], reflex: ['Reflexo', 'Reflex'], will: ['Vontade', 'Will'],
} as const

function labeledSaveNote(text: string, label?: string) {
  const separator = text.indexOf(' · ')
  return separator === -1 ? { label, text } : { label: text.slice(0, separator), text: text.slice(separator + 3) }
}

export function saveModifierInEnglish(text: string) {
  const holyDiver = holyDiverSaveInEnglish(text)
  if (holyDiver) return holyDiver
  if (text.startsWith('Contra Amedrontado')) return 'Reroll a failed Save against becoming Frightened once per Save.'
  if (text.startsWith('Ignore')) return 'Ignore Hinder on Reflex Saves.'
  if (text.startsWith('Role')) return 'Roll two d20s and use the higher result.'
  return `Skirmisher reduces the armor penalty by up to ${text.match(/\d+/)?.[0] ?? 1}.`
}

type SaveNotes = Map<string, { label?: string; text: ReactNode }>

function SaveDelta({ children, benefit }: { children: ReactNode; benefit: boolean }) {
  return <span data-mechanical-delta={benefit ? 'benefit' : 'penalty'}>{children}</span>
}

function ownSaveNotes(sheet: Character, tracking: SheetTracking | undefined, language: Language, t: ReturnType<typeof useT>): SaveNotes {
  const notes: SaveNotes = new Map()
  const scavenger = sheet.saveConditions.find(({ id }) => id === 'scavenger')
  for (const { id, penalty, modifiers } of sheet.saves) {
    const [pt, en] = saveNames[id]
    const label = t(pt, en)
    if (penalty > 0) notes.set(`armor-${id}`, { label, text: <>
      {t('Penalidade da armadura', 'Armor penalty')}{' '}<SaveDelta benefit={false}>+{penalty}</SaveDelta>
    </> })
    for (const modifier of modifiers) {
      if (modifier === holyDiverSaves.bless.pt) continue
      notes.set(`${id}-${modifier}`, { label, text: t(modifier, saveModifierInEnglish(modifier)) })
    }
    if (id === 'endure' && scavenger) notes.set(scavenger.id, { label, text: t(scavenger.pt, scavenger.en) })
  }
  if (sheet.features.some(({ id }) => id === 'revelator-holy-diver')) {
    notes.set('bless', labeledSaveNote(t(holyDiverSaves.bless.pt, holyDiverSaves.bless.en)))
  }
  for (const { id, pt, en } of sheet.saveConditions) {
    if (id === 'scavenger') continue
    const label = id === 'sturdy' ? t(traitTitles.sturdy, 'Sturdy') : undefined
    notes.set(id, labeledSaveNote(t(pt, en), label))
  }
  if (sheet.immunities.length) notes.set('immunities', {
    label: t('Imunidades', 'Immunities'), text: sheet.immunities.map((id) => statusRules[id][language].name).join(', '),
  })
  if (sheet.damageImmunities.length) notes.set('damage-immunities', {
    label: t('Imunidades a dano', 'Damage immunities'),
    text: sheet.damageImmunities.map((damage) => t(damage, damageTypes[damage].name)).join(', '),
  })
  const reduction = sheet.damageReduction
  if (tracking?.virtuoso === 'resolve' && sheet.features.some(({ id }) => id === 'virtuoso')) {
    notes.set('virtuoso-resolve', { label: t('Resolução', 'Resolve'),
      text: t('Vantagem nos Testes de Resistência do grupo nesta rodada.', 'The party has Favor on Saves this Round.') })
  }
  if (sheet.gear.rageDamageReduction) notes.set('rage-damage-reduction', {
    label: t('Redução de dano', 'Damage reduction'),
    text: <><SaveDelta benefit>−{sheet.gear.rageDamageReduction}</SaveDelta>{' '}
      {t('por dado recebido · Fúria', 'per incoming damage die · Rage')}</>,
  })
  if (reduction) notes.set('ancestry-damage-reduction', {
    label: t('Redução de dano', 'Damage reduction'),
    text: <><SaveDelta benefit>−{reduction.amount}</SaveDelta> · {t(reduction.damage, damageTypes[reduction.damage].name)}</>,
  })
  if (sheet.draconicElement) notes.set('draconic-resilience', {
    label: t(traitTitles['draconic-resilience'], 'Draconic Resilience'),
    text: `${t('Metade do dano de', 'Half damage from')} ${elementName(sheet.draconicElement, language === 'en')}, ${t('arredondada para baixo', 'rounded down')}.`,
  })
  for (const { id, pt, en } of sheet.weaknesses) notes.set(id, { text: t(pt, en) })
  if (sheet.gear.equipped.length) notes.set('hold-defense', { label: t('Preparar', 'Hold'),
    text: t('Abra mão da Ação ou do Movimento preparado para dar Defesa às armas equipadas até rolar o dado de dano de cada uma.',
      'Give up a held Action or Move to give equipped weapons Defense until you roll each weapon’s damage die.') })
  if (sheet.gear.attacks.some(({ properties }) => properties.some(({ id, active }) => id === 'defense' && active))) {
    notes.set('defense', { label: t('Defesa', 'Defense'),
      text: t('Pode fazer um Teste de ataque no lugar de Reflexo. Em êxito, reduza o dano pelo maior dado das armas equipadas com Defesa.',
        'You can make an attack Check instead of a Reflex Save. On a pass, reduce damage by the highest die roll among equipped Defense weapons.')
        + (sheet.gear.hasShieldmaster ? t(' Com Mestre do Escudo, some os bônus do teste à redução.',
          ' With Shieldmaster, add your Check bonuses to the reduction.') : '') })
  }
  for (const { entry, text } of situationalSaveReminders(sheet)) {
    notes.set(entry.id, { label: displayName(language, entry), text: t(...text) })
  }
  return notes
}

export function PlaySaveModifiers({ sheet, tracking, shape }: { sheet: Character; tracking?: SheetTracking; shape?: CreatureProfile }) {
  const t = useT()
  const language = useLanguage()
  const notes: SaveNotes = shape ? new Map() : ownSaveNotes(sheet, tracking, language, t)
  if (shape) {
    const stats = [
      ['Senses', t('Sentidos', 'Senses')],
      ['Immune', t('Imunidades a dano', 'Damage immunities')],
      ['Weak', t('Fraquezas', 'Weaknesses')],
      ['Status Immunities', t('Imunidades a condições', 'Condition immunities')],
    ] as const
    for (const [id, label] of stats) {
      const value = shape.stats[id]
      if (value) notes.set(id, { label, text: beastStatText(value, language === 'en') })
    }
    const armorType = shape.stats.Armor?.match(/\[(.+)\]/)?.[1]
    if (armorType) notes.set('beast-armor', { label: t('Armadura da fera', 'Beast armor'), text: beastStatText(armorType, language === 'en') })
    const tempest = Math.floor((sheet.level + 2) / 4)
    if (tempest > 0) notes.set('tempest-within', { label: t('Tempestade interior', 'Tempest Within'),
      text: t(`−${tempest} de dano de Frio, Fogo e Choque.`, `−${tempest} Cold, Fire, and Shock damage.`) })
  }
  if (tracking?.localSpellEffects?.bless?.target === 'self') {
    notes.set('bless', { label: t('Bênção', 'Bless'), text: t('+d4 em Testes de Resistência.', '+d4 on Saves.') })
  }
  for (const [index, { kind, amount, note }] of (tracking?.modifiers ?? []).entries()) {
    if (kind !== 'endure' && kind !== 'reflex' && kind !== 'will') continue
    if (!amount && !note.trim()) continue
    const signed = amount > 0 ? `−${amount}` : `+${-amount}`
    const [pt, en] = saveNames[kind]
    notes.set(`tracked-${index}`, { label: t(pt, en), text: <>
      {amount !== 0 && <>{t('Dificuldade', 'Difficulty')}{' '}<SaveDelta benefit={amount > 0}>{signed}</SaveDelta></>}
      {amount !== 0 && note.trim() && ' · '}{note.trim()}
    </> })
  }
  const { active } = sheetConditionEffects(sheet, tracking, shape)
  if (active.has('confused')) notes.set('confused', { label: statusRules.confused[language].name, text: statusRules.confused[language].text })
  if (active.has('invisible')) notes.set('invisible', { label: statusRules.invisible[language].name, text: statusRules.invisible[language].text })
  if (active.has('berserk')) {
    notes.set('berserk', { label: statusRules.berserk[language].name, text: t('Você não pode ficar Amedrontado.', 'You cannot become Frightened.') })
  }
  if (active.has('vulnerable')) {
    notes.set('vulnerable', { label: statusRules.vulnerable[language].name,
      text: t('Desvantagem nas Resistências contra ataques.', 'Hinder on Saves against attacks.') })
  }
  if (active.has('incapacitated')) {
    notes.set('incapacitated', { label: t('Reflexo', 'Reflex'), text: t('Falha automática enquanto Incapacitado.', 'Automatically fail while Incapacitated.') })
  }
  if (active.has('prone')) notes.set('prone', { label: statusRules.prone[language].name,
    text: t('Vulnerável contra ataques corpo a corpo e em Resistências de Reflexo.', 'Vulnerable against Melee attacks and on Reflex Saves.') })

  if (!shape && sheet.effectiveSize) notes.set('effective-size', {
    label: t(traitTitles.hulking, 'Hulking'),
    text: t('Grande para Agarrar e Empurrar.', 'Large for Grappling and Shoving.'),
  })

  return notes.size > 0 && <ul className="play-rule-notes" aria-label={t('Modificadores de Resistência', 'Save modifiers')}>
    {[...notes].map(([id, { label, text }]) => {
      const Icon = id in conditionVisuals ? conditionVisuals[id as keyof typeof conditionVisuals] : undefined
      return <li key={id} data-condition={Icon ? id : undefined}>
        {label && <><strong>{Icon && <Icon size={14} aria-hidden="true" />}{label}</strong> · </>}{text}
      </li>
    })}
  </ul>
}
