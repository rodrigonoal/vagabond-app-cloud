import { useState } from 'react'
import { classChoiceOptions, classChoiceSources, jesterChoices } from '@vagabond/domain/class-choices'
import { featureKey } from '@vagabond/domain/feature-revision'
import { planStudy, studyEvents } from '@vagabond/domain/sheet-study'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { perkById, spellById } from '@vagabond/domain/abilities'
import { beingTypes } from '@vagabond/domain/choices'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { ActivityModes, PlayActivity, type ActivityProps } from './PlayActivity'
import { displayName, useT, useLanguage } from './language'
import { statOptions, skillOptions } from './PeopleSheet'
import { SelectField } from './controls'
import { SpellPicker } from './SpellPicker'

type Mode = 'study' | 'recall' | 'dice' | 'correct'
export function PlayStudy(props: ActivityProps) {
  const { state, sheet } = props
  const t = useT(),
    language = useLanguage(),
    english = language === 'en'
  const [mode, setMode] = useState<Mode>('study')
  const [key, setKey] = useState('')
  const [choice, setChoice] = useState('')
  const [variant, setVariant] = useState('')
  const [accept, setAccept] = useState(false)
  const { tracking } = state
  const dice = tracking?.counters?.study ?? 0
  const spent = !!tracking?.counters?.['esoteric-recall']
  const recall = mode === 'recall'
  const method = recall ? 'recall' : 'study'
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
          method: method as 'study' | 'recall',
          location: source.location,
          before: source.current,
          after: source.perk ? { id: choice, variant: variant || undefined } : choice,
        }
      : undefined
  const spellChoice = source && /spell|secret/.test(source.location.kind)
  const perk = source?.perk && perkById.get(choice)
  const bonus = sheet.countPerk('bookworm')
  const fatigue = tracking?.fatigue ?? 0
  const events = studyEvents(sheet)
  const event = events.find((row) => row.id === (key || 'favor'))
  const eventText = (id: string) => {
    if (id === 'favor') return t('Vantagem em um d20 seu', 'Favor one of your d20 rolls')
    if (id === 'eureka')
      return (
        t('Eureca · passe em Ofício por ', 'Eureka · pass Craft by ') + (10 - Math.floor((sheet.level - 2) / 4)) + '+'
      )
    if (id === 'mix')
      return t(
        'Misturar · Usar dois itens alquímicos juntos. A mistura fica inerte no próximo turno.',
        'Mix · Use to combine two alchemical items. The mixture goes inert on your next Turn.',
      )
    if (id === 'prima-materia')
      return t(
        'Prima Materia · fabrique um item alquímico de até 10g sem materiais.',
        'Prima Materia · Craft an alchemical item worth up to 10g without materials.',
      )
    const entry = perkById.get(id.startsWith('crypto-') ? 'cryptozoologist' : id)
    return entry ? displayName(language, entry) + (id.startsWith('crypto-') ? ' · ' + typeName(id.slice(7)) : '') : id
  }
  const eventPerk = event && perkById.get(event.id.startsWith('crypto-') ? 'cryptozoologist' : event.id)
  const correction = mode === 'correct'
  const crypto = tracking?.details?.cryptozoologist
  const patch = correction
    ? key === 'crypto' && crypto
      ? { tracking: { ...tracking, details: { ...tracking?.details, cryptozoologist: '' } } }
      : key === 'recall'
        ? { tracking: { ...tracking, counters: { ...tracking?.counters, 'esoteric-recall': spent ? 0 : 1 } } }
        : undefined
    : mode === 'dice'
      ? event && planStudy(state, sheet, { method: 'dice', id: event.id })
      : recall
        ? replacement && planStudy(state, sheet, { method: 'recall', replacement, acceptFatigue: accept })
        : key && !replacement
          ? undefined
          : planStudy(state, sheet, { method: 'study', replacement })
  const next = patch?.tracking
  const revised = patch?.progress && deriveCharacter({ ...state, ...patch })
  const after = revised && currentResources(revised, next)
  const now = currentResources(sheet, tracking)
  const modes: [Mode, string][] = [
    ['study', t('Estudar', 'Study')],
    ['dice', t('Dados', 'Dice')],
  ]
  if (sheet.countPerk('esoteric-recall')) modes.push(['recall', t('Repertório flexível', 'Esoteric Recall')])
  if (crypto || spent || sheet.countPerk('esoteric-recall')) modes.push(['correct', t('Ajustar', 'Adjust')])
  return (
    <PlayActivity
      {...props}
      title={t('Estudar', 'Study')}
      patch={patch}
      confirm={
        mode === 'study'
          ? t('Confirmar estudo', 'Confirm Study')
          : recall
            ? t('Confirmar troca', 'Confirm swap')
            : t('Confirmar', 'Confirm')
      }
    >
      <ActivityModes
        modes={modes}
        current={mode}
        select={(id) => {
          setMode(id)
          reset('')
        }}
      />
      {mode === 'study' && (
        <>
          <p>
            {t('Uma Jornada (6 horas) · +1d6', 'One Shift (6 hours) · +1d6')}
            {bonus > 0 && (
              <strong>
                {' '}
                +{bonus}d6 · {t('Rato de biblioteca', 'Bookworm')}
              </strong>
            )}
          </p>
          <p className="quiet">
            {t(
              'Use cada dado em até um dia (quatro Jornadas). Remova dados vencidos no contador.',
              'Use each die within a Day (four Shifts). Remove expired dice on the counter.',
            )}
          </p>
        </>
      )}
      {recall && (
        <>
          <p>
            {t(
              'Use uma Ação ou abra mão do Movimento para trocar um feitiço conhecido. Sem custo em dados.',
              'Use an Action or skip your Move to swap one known spell. No dice cost.',
            )}
          </p>
          {spent ? (
            <label>
              <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
              {t('Usar de novo antes de descansar · Fadiga', 'Use again before resting · Fatigue')} {fatigue} →{' '}
              {fatigue + 1}
              {fatigue === 4 && (
                <strong className="warning">
                  {' '}
                  · {t('PV atuais e máximos', 'Current and maximum HP')} {now.hp}/{now.maxHp} → 0/0
                </strong>
              )}
            </label>
          ) : (
            <p>{t('Primeiro uso desde o Descanso · sem Fadiga.', 'First use since Rest · no Fatigue.')}</p>
          )}
        </>
      )}
      {(mode === 'study' || recall) && (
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
          {source && selected && (
            <p>
              <strong>
                {sourceName(source)} → {displayName(language, selected.entry)} {variant && variantName(variant)}
              </strong>
            </p>
          )}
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
      )}
      {mode === 'dice' && (
        <>
          <SelectField
            id="study-event"
            label={t('Registrar uso ou ganho', 'Record use or gain')}
            value={event?.id ?? ''}
            onChange={setKey}
            options={events.map(({ id, delta }) => ({ id, name: (delta === 1 ? '+1 · ' : '−1 · ') + eventText(id) }))}
          />
          {eventPerk && (
            <p>
              {english
                ? (eventPerk.englishText ??
                  englishPeopleText[`${eventPerk.page}:${eventPerk.original}`] ??
                  eventPerk.text)
                : eventPerk.text}
            </p>
          )}
          {event && !patch && (
            <p className="warning">
              {dice === 0
                ? t('Sem dados disponíveis.', 'No dice available.')
                : t('Encerre o efeito anterior em Ajustar.', 'Clear the previous effect in Adjust.')}
            </p>
          )}
          {sheet.heroClass?.id === 'wizard' && (
            <p>
              {t(
                'Mestre dos Grimórios · gaste um dado em Feitiços para aprender um feitiço por uma Jornada.',
                'Page Master · spend a die in Spells to learn a spell for a Shift.',
              )}
              {sheet.level >= 6 &&
                t(
                  ' Disciplina Extracurricular · após passar no teste, veja a revisão da Conjuração.',
                  ' Extracurricular · on a successful check, see the cast review.',
                )}
            </p>
          )}
        </>
      )}
      {correction && (
        <SelectField
          id="study-correction"
          label={t('Correção manual', 'Manual correction')}
          value={key}
          onChange={setKey}
          options={[
            ...(spent || sheet.countPerk('esoteric-recall')
              ? [
                  {
                    id: 'recall',
                    name:
                      t('Repertório flexível', 'Esoteric Recall') +
                      ' · ' +
                      (spent ? t('Restaurar uso', 'Restore use') : t('Marcar como usado', 'Mark used')),
                  },
                ]
              : []),
            ...(crypto
              ? [{ id: 'crypto', name: t('Encerrar fraqueza', 'End weakness') + ' · ' + typeName(crypto) }]
              : []),
          ]}
        />
      )}
      {(mode === 'study' || mode === 'dice') && (
        <p aria-live="polite">
          <strong>
            {t('Dados de Estudo', 'Studied Dice')} · {dice}
            {next && ' → ' + next.counters?.study}
          </strong>
        </p>
      )}
    </PlayActivity>
  )
}
