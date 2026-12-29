import { jumpToSection } from './controls'
import { Plate } from './Plate'
import { useId } from 'react'
import type { ReactNode, Ref } from 'react'
import { PencilLine, Swords } from 'lucide-react'
import { draconicName } from '@vagabond/rulebook/draconic'
import type { SheetProps } from './PeopleSheet'
import { displayName, useLanguage, useT } from './language'
import { useClassMarkers } from './ClassIndicators'
import { ancestryMarker, HomebrewIcon, RuleMarkers } from './RuleMarker'

export type SheetMode = 'create' | 'play'

export function CharacterHeader({
  state, sheet, change, mode, canPlay, switchMode, progressActions, portrait, filesButton, hasAccount, saveSlot, compactSaveAndPlay,
}: SheetProps & {
  mode: SheetMode; canPlay: boolean; switchMode: (mode: SheetMode) => void; progressActions: ReactNode;
  portrait: ReactNode; filesButton: ReactNode; hasAccount: boolean; saveSlot?: Ref<HTMLSpanElement>
  compactSaveAndPlay?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const classMarkers = useClassMarkers()
  const nameId = useId()
  const title = state.name.trim() || t('Novo personagem', 'New character')
  const ancestry = sheet.ancestry && draconicName(displayName(language, sheet.ancestry), sheet.draconicElement, language === 'en')
  const characterClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const play = mode === 'play'
  const identityMarkers = [
    sheet.ancestry && ancestryMarker(sheet.ancestry, language),
    ...(sheet.heroClass ? classMarkers(sheet.heroClass) : []),
  ].flatMap((marker) => marker ? [{ ...marker, iconOnly: true as const }] : [])

  return <header className={`character-heading character-heading-${mode}`}>
    {play && <div className="hero-landscape"><Plate id="valley" /></div>}
    {portrait}
    <div className="character-heading-details">
      <div className="character-heading-identity">
        <div className="character-name-line">
          <div className="character-name">
            <h1 id="hero-title">{title}</h1>
            {!play && <>
              <label className="sr-only" htmlFor={nameId}>{t('Nome do personagem', 'Character name')}</label>
              <input id={nameId} value={state.name} maxLength={120} placeholder={t('Novo personagem', 'New character')}
                onChange={(event) => change({ name: event.target.value })} />
              <PencilLine size={17} aria-hidden="true" />
            </>}
          </div>
          {!!identityMarkers.length && <span className="character-identity-icons" aria-hidden="true">
            <RuleMarkers markers={identityMarkers} />
          </span>}
        </div>
        {(ancestry || characterClass) && <p className="character-identity-line">{ancestry}{sheet.ancestry?.homebrew && <HomebrewIcon />}{ancestry && characterClass && ' · '}{characterClass}</p>}
      </div>
      {progressActions}
    </div>
    <div className="character-heading-controls">
      {play && <strong className="turn-title">{t('Em jogo', 'In play')}</strong>}
      <div className="sheet-mode" role="group" aria-label={t('Modo da ficha', 'Sheet view')}>
        <button type="button" aria-pressed={!play} onClick={() => switchMode('create')}>
          <PencilLine size={17} aria-hidden="true" />{t('Editar', 'Edit')}
        </button>
        <button type="button" aria-pressed={play} disabled={!canPlay}
          aria-describedby={canPlay ? undefined : 'creation-next'} onClick={() => switchMode('play')}>
          <Swords size={17} aria-hidden="true" />{compactSaveAndPlay ? t('Salvar e jogar', 'Save and play') : t('Jogar', 'Play')}
        </button>
      </div>
      <div className="character-heading-actions" role="group" aria-label={t('Ações da ficha', 'Sheet Actions')}>
        <span className="sheet-save-slot" data-account={hasAccount || undefined} ref={saveSlot} />
      </div>
      {filesButton}
    </div>
    {!play && <nav className="creation-sections" data-next={sheet.ancestry ? "class" : "ancestry"} aria-label={t('Etapas de criação', 'Creation sections')}>
      {[
        ['ancestry', t('Ancestralidade','Ancestry')], ['heroClass', t('Classe','Class')],
        ['atributos', t('Atributos','Stats')], ['treinos', t('Treinamentos','Training')],
        ['habilidades', t('Talentos','Perks')], ['equipamento', t('Equipamento','Gear')],
      ].map(([id, label]) => <button key={id} type="button" onClick={() => {
        const chooser = document.querySelector<HTMLButtonElement>(`#${id} .catalog-chooser-trigger`)
        if (chooser && !chooser.disabled) chooser.click()
        else jumpToSection(id)
      }}>{label}</button>)}
    </nav>}
  </header>
}
