import { useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import { canBackUpCharacter, type ImportedCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { Magic } from './MagicSheet'
import { Abilities, englishIssue } from './PeopleSheet'
import { CreateLevel } from './PlayProgress'
import { PlayDialog } from './PlayDialog'
import { useT, useLanguage } from './language'

const priorNames: Record<string, string> = {
  'briar-healer': 'Cura Espinhosa', 'favors-the-bold': 'A Sorte Favorece os Ousados',
  patience: 'Paciência', 'wander-the-wooded': 'Andarilho da Mata',
}

export function ImportChoices({ backup, cancel, save, validate, allowEditor }: {
  backup: ImportedCharacter
  cancel: () => void
  save: (updated: ImportedCharacter) => boolean
  validate?: (updated: ImportedCharacter) => string | undefined
  allowEditor?: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [state, setState] = useState(backup.state)
  const [failed, setFailed] = useState(false)
  const character = useMemo(() => deriveCharacter(state), [state])
  const sheet = useMemo(() => deriveCharacter({ ...state, progress: undefined }), [state])
  const removed = backup.retiredChoices ?? []
  const spells = removed.filter(row => row.level === 1 && row.kind === 'spell').map(row => row.slot)
  const perks = removed.filter(row => row.level === 1 && row.kind !== 'spell').map(row => row.slot)
  if (backup.character.issues.some(issue => issue.field === 'elfSkill')) spells.push('elfSkill')
  const change = (patch: Partial<Decisions>) => setState(prior => ({ ...prior, ...patch }))
  const props = { state, sheet, knownSheet: character, change }
  const updated = { state, character, legacy: backup.legacy }
  const ready = canBackUpCharacter(character, state)
  const validation = ready && validate?.(updated)
  const submit = () => setFailed(!save(updated))
  const progress = state.progress
  return <PlayDialog open wide title={t('Substituir escolhas removidas', 'Replace retired choices')} onClose={cancel} footer={<>
    <Button onClick={cancel}>{t('Cancelar', 'Cancel')}</Button>
    {allowEditor && !ready && <Button onClick={submit}>{t('Concluir no editor', 'Finish in editor')}</Button>}
    <Button variant="contained" disabled={!ready || !!validation} onClick={submit}>{t('Aplicar e importar', 'Apply and import')}</Button>
  </>}>
    <div className="backup-fields">
      <p><strong>{state.name || t('Sem nome', 'Unnamed')}</strong> · {t('Escolha substitutos para os feitiços e habilidades que saíram do catálogo.',
        'Choose replacements for spells and perks removed from the catalog.')}</p>
      <ul>{removed.map(({ level, id, kind, slot }) => <li key={level + '-' + kind + '-' + slot}>
        {t('Nível ', 'Level ')}{level} · {kind === 'spell' || kind === 'variant' ? t('Feitiço', 'Spell') : t('Habilidade', 'Perk')}
        {' · '}<strong>{!english && priorNames[id] && priorNames[id] + ' · '}{id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}</strong>
      </li>)}</ul>
      {spells.length > 0 && <Magic {...props} repair={spells} />}
      {perks.length > 0 && <Abilities {...props} repair={perks} />}
      {progress?.advances?.map(({ choices }, index, advances) => removed.some(row => row.level === index + 2) &&
        <section key={index}>
          <h3>{t('Nível ', 'Level ')}{index + 2}</h3>
          <CreateLevel repair={removed.filter(row => row.level === index + 2).map(row => row.slot)} state={state} progress={progress} index={index} choices={choices} change={next =>
            change({ progress: { ...progress, advances: advances.map((advance, slot) => slot === index ? { ...advance, choices: next } : advance) } })} />
        </section>)}
      {!ready && <ul className="quiet" aria-live="polite">{character.issues.map((issue, index) =>
        <li key={index}>{english ? englishIssue(issue) : issue.text}</li>)}</ul>}
      {validation && <Alert severity="warning">{validation}</Alert>}
      {failed && <Alert severity="error">{t('Não foi possível salvar. Tente de novo.', 'Unable to save. Try again.')}</Alert>}
    </div>
  </PlayDialog>
}
