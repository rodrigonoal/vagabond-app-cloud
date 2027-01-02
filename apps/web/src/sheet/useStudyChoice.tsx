import { useState } from 'react'
import { classChoiceOptions, classChoiceSources, jesterChoices } from '@vagabond/domain/class-choices'
import { featureKey } from '@vagabond/domain/feature-revision'
import { planStudy } from '@vagabond/domain/sheet-study'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { perkById, spellById } from '@vagabond/domain/abilities'
import { beingTypes, money } from '@vagabond/domain/choices'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import type { ActivityProps } from './PlayActivity'
import { displayName, useT, useLanguage } from './language'
import { statOptions, skillOptions } from './PeopleSheet'
import { SelectField } from './controls'
import { SpellPicker } from './SpellPicker'

export function useStudyChoice({ state, sheet }: Pick<ActivityProps, 'state' | 'sheet'>, method: 'study' | 'recall') {
  const t = useT(),
    language = useLanguage(),
    english = language === 'en'
  const [key, setKey] = useState('')
  const [choice, setChoice] = useState('')
  const [variant, setVariant] = useState('')
  const [accept, setAccept] = useState(false)
  const { tracking } = state
  const dice = tracking?.counters?.study ?? 0
  const spent = !!tracking?.counters?.['esoteric-recall']
  const recall = method === 'recall'
  const sources = classChoiceSources(state, sheet, method)
  const source = sources.find((row) => featureKey(row.location) === key)
  const options = source ? classChoiceOptions(state, sheet, method, source) : []
  const selected = options.find(({ entry }) => entry.id === choice)
  const variants = selected?.variants ?? []
  const reset = (id: string) => {
    setKey(id)
    setChoice('')
    setVariant('')
    setAccept(false)
  }
  const typeName = (id: string) =>
    english ? id[0].toUpperCase() + id.slice(1) : (beingTypes[id as keyof typeof beingTypes] ?? id)
  const variantName = (id: string) => {
    const spell = spellById.get(id)
    return spell
      ? displayName(language, spell)
      : ([...statOptions(english), ...skillOptions(english)].find((row) => row.id === id)?.name ?? typeName(id))
  }
  const sourceName = ({ current, location }: (typeof sources)[number]) => {
    const item =
      typeof current === 'string'
        ? (spellById.get(current) ??
          sheet.formulas.find((f) => f.id === current) ??
          jesterChoices[current as keyof typeof jesterChoices])
        : perkById.get(current.id)
    return [
      item ? displayName(language, item) : String(current),
      typeof current !== 'string' && current.variant && variantName(current.variant),
      'level' in location && t('Nível ', 'Level ') + location.level,
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const replacement =
    source && selected && (!variants.length || variants.includes(variant))
      ? {
          method,
          location: source.location,
          before: source.current,
          after: source.perk ? { id: choice, variant: variant || undefined } : choice,
        }
      : undefined
  const spellChoice = source && /spell|secret/.test(source.location.kind)
  const perk = source?.perk && perkById.get(choice)
  const patch = recall
    ? replacement && planStudy(state, sheet, { method: 'recall', replacement, acceptFatigue: accept })
    : key && !replacement ? undefined : planStudy(state, sheet, { method: 'study', replacement })
  const next = patch?.tracking
  const revised = patch?.progress && deriveCharacter({ ...state, ...patch })
  const after = revised && currentResources(revised, next)
  const now = currentResources(sheet, tracking)
  const summary = source && selected
    ? [sourceName(source) + ' → ' + displayName(language, selected.entry), variant && variantName(variant)].filter(Boolean).join(' ')
    : undefined
  const fields = (
    <>
      {sources.length > 0 ? (
        <SelectField
          id="study-source"
          label={t('Trocar uma escolha', 'Swap one choice')}
          blank={recall ? t('Escolher feitiço', 'Choose spell') : t('Apenas estudar', 'Just study')}
          options={sources.map((row) => ({ id: featureKey(row.location), name: sourceName(row) }))}
          value={key}
          onChange={reset}
        />
      ) : (
        <p>{recall ? t('Sem feitiços elegíveis.', 'No eligible spells.') : t('Apenas estudar', 'Just study')}</p>
      )}
      {source?.location.kind.includes('formula') && <p className="quiet">
        {t('Fórmulas ainda não conhecidas de até ', 'Unknown formulas worth up to ')}{money(sheet.maxPrice, english)}
      </p>}
      {source &&
        (spellChoice ? (
          <SpellPicker
            id="study-spell"
            label={t('Novo feitiço', 'New spell')}
            value={choice}
            available={(spell) => options.some(({ entry }) => entry.id === spell.id)}
            canRoll={() => false}
            onChange={setChoice}
          />
        ) : (
          <SelectField
            id="study-choice"
            label={t('Nova escolha', 'New choice')}
            options={options.map(({ entry }) => ({ id: entry.id, name: displayName(language, entry) }))}
            value={choice}
            onChange={(id) => {
              setChoice(id)
              setVariant('')
            }}
            searchable
          />
        ))}
      {perk && (
        <p className="quiet">
          {english
            ? (perk.englishText ?? englishPeopleText[`${perk.page}:${perk.original}`] ?? perk.text)
            : perk.text}
        </p>
      )}
      {!!variants.length && (
        <SelectField
          id="study-variant"
          label={t('Especialização', 'Specialization')}
          value={variant}
          onChange={setVariant}
          options={variants.map((id) => ({ id, name: variantName(id) }))}
        />
      )}
      {summary && <p><strong>{summary}</strong></p>}
      {after && (
        <>
          {[
            [t('PV máximos', 'Max HP'), now.maxHp, after.maxHp],
            [t('Mana máxima', 'Max Mana'), now.maxMana, after.maxMana],
            [t('Sorte base', 'Base Luck'), sheet.luck, revised?.luck],
          ].map(
            ([label, from, to]) =>
              from !== to && (
                <p key={label}>
                  {label} · {from ?? '—'} → {to ?? '—'}
                </p>
              ),
          )}
        </>
      )}
      {source && !options.length && <p>{t('Sem substituição válida.', 'No valid replacement.')}</p>}
      {replacement && !patch && !(recall && spent && !accept) && (
        <p className="warning">
          {t(
            'Troca indisponível. Verifique os pré-requisitos, condições e efeitos ativos.',
            'Swap unavailable. Check prerequisites, conditions and active effects.',
          )}
        </p>
      )}
    </>
  )
  return { fields, summary, replacement, patch, key, setKey, reset, accept, setAccept, spent, dice, typeName, now }
}
