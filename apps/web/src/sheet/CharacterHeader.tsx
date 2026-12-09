import { useId } from 'react'
import type { ReactNode, Ref } from 'react'
import { Feather, PencilLine, RotateCcw, Swords } from 'lucide-react'
import { draconicName } from '@vagabond/rulebook/draconic'
import type { SheetProps } from './PeopleSheet'
import { displayName, useLanguage, useT } from './language'
import { useClassMarkers } from './ClassIndicators'
import { ancestryMarker, RuleMarkers } from './RuleMarker'

export type SheetMode = 'create' | 'play'

export function CharacterHeader({ state, sheet, change, mode, canPlay, switchMode, progressActions, portrait, onReset, saveSlot, syncSlot }: SheetProps & {
  mode: SheetMode; canPlay: boolean; switchMode: (mode: SheetMode) => void; progressActions?: ReactNode; portrait?: ReactNode;
  onReset?: () => void; saveSlot?: Ref<HTMLSpanElement>; syncSlot?: Ref<HTMLDivElement>
}) {
  const t = useT()
  const language = useLanguage()
  const classMarkers = useClassMarkers()
  const nameId = useId()
  const name = state.name.trim()
  const title = name || t('Novo Personagem', 'New Character')
  const initials = name ? name.split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase() : 'V'
  const ancestry = sheet.ancestry && draconicName(displayName(language, sheet.ancestry), sheet.draconicElement, language === 'en')
  const characterClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const hasPlayed = state.tracking !== undefined
  const DesignIcon = hasPlayed ? PencilLine : Feather
  const play = mode === 'play'
  const identityMarkers = play ? [
    sheet.ancestry && ancestryMarker(sheet.ancestry, language),
    sheet.heroClass && (classMarkers(sheet.heroClass)[0] ?? { icon: Swords, tone: 'melee', label: displayName(language, sheet.heroClass) }),
  ].flatMap((marker) => marker ? [{ ...marker, iconOnly: true as const }] : []) : []
  const progress = progressActions || <p className="character-edition">{t(`Nível ${sheet.level}`, `Level ${sheet.level}`)}</p>
  const reset = onReset && <button className="draft-reset" type="button" onClick={onReset}>
    <RotateCcw size={16} aria-hidden="true" />{t('Resetar ficha', 'Reset sheet')}
  </button>

  return <header className={`character-heading character-heading-${mode}`} data-portrait={!!portrait || undefined}>
    {portrait ?? (mode === 'create' && <div className="character-monogram" aria-hidden="true"><span>{initials}</span></div>)}
    <div className="character-heading-details">
      {!play && progress}
      <div className="character-name-line">
        <h1 id="hero-title" className={mode === 'create' ? 'sr-only' : undefined}>{title}</h1>
        {play && !!identityMarkers.length && <span className="character-identity-icons" aria-hidden="true">
          <RuleMarkers markers={identityMarkers} />
        </span>}
        {!play && <div className="character-name">
          <label className="sr-only" htmlFor={nameId}>{t('Nome do personagem', 'Character name')}</label>
          <input id={nameId} value={state.name} maxLength={120} placeholder={t('Novo personagem', 'New character')}
            onChange={(event) => change({ name: event.target.value })} />
          <PencilLine size={17} aria-hidden="true" />
        </div>}
      </div>
      {(ancestry || characterClass) && <p className="character-identity-line">{[ancestry, characterClass].filter(Boolean).join(' · ')}</p>}
      {play && progress}
    </div>
    {play ? <div className="character-play-actions">
      <div className="character-heading-actions" role="group" aria-label={t('Ações da ficha', 'Sheet actions')}>
        <button className="button sheet-edit-button" type="button" onClick={() => switchMode('create')}>
          <PencilLine size={17} aria-hidden="true" />{t('Editar', 'Edit')}
        </button>
        <span className="sheet-save-slot" ref={saveSlot} />
        {reset}
      </div>
      <div className="sheet-sync-status" ref={syncSlot} />
    </div> : <div className="character-heading-actions">
      <div className="sheet-mode" role="group" aria-label={t('Modo da ficha', 'Sheet view')}>
        <button type="button" aria-pressed="true" onClick={() => switchMode('create')}>
          <DesignIcon size={17} aria-hidden="true" />{hasPlayed ? t('Editar', 'Edit') : t('Criar', 'Create')}
        </button>
        <button type="button" aria-pressed="false" disabled={!canPlay}
          aria-describedby={canPlay ? undefined : 'creation-status'} onClick={() => switchMode('play')}><Swords size={17} aria-hidden="true" />{t('Jogar', 'Play')}</button>
      </div>
      {reset}
    </div>}
  </header>
}
