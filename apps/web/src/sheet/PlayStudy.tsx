import { useState } from 'react'
import { planStudy, studyEvents } from '@vagabond/domain/sheet-study'
import { perkById } from '@vagabond/domain/abilities'
import { useStudyChoice } from './useStudyChoice'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { ActivityModes, PlayActivity, type ActivityProps } from './PlayActivity'
import { displayName, useT, useLanguage } from './language'
import { SelectField } from './controls'

type Mode = 'study' | 'recall' | 'dice' | 'correct'
export function PlayStudy(props: ActivityProps) {
  const { state, sheet } = props
  const t = useT(),
    language = useLanguage(),
    english = language === 'en'
  const [mode, setMode] = useState<Mode>('study')
  const { tracking } = state
  const recall = mode === 'recall'
  const swap = useStudyChoice(props, recall ? 'recall' : 'study')
  const { key, setKey, reset, accept, setAccept, spent, dice, typeName, now } = swap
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
  const patch = correction
    ? key === 'recall'
      ? { tracking: { ...tracking, counters: { ...tracking?.counters, 'esoteric-recall': spent ? 0 : 1 } } }
      : undefined
    : mode === 'dice'
      ? event && planStudy(state, sheet, { method: 'dice', id: event.id })
      : swap.patch
  const next = patch?.tracking
  const modes: [Mode, string][] = [
    ['study', t('Estudar', 'Study')],
    ['dice', t('Dados', 'Dice')],
  ]
  if (sheet.countPerk('esoteric-recall')) modes.push(['recall', t('Repertório flexível', 'Esoteric Recall')])
  if (spent || sheet.countPerk('esoteric-recall')) modes.push(['correct', t('Ajustar', 'Adjust')])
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
      {(mode === 'study' || recall) && swap.fields}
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
                : t('Confira os dados disponíveis.', 'Check the available dice.')}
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
