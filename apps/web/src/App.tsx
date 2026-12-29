import { jumpToSection } from './sheet/controls'
import { Toast } from './sheet/Toast'
import { potionModifiers } from '@vagabond/domain/item-use'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { itemCastingSource, storedCastingKind, updateEquipmentState } from '@vagabond/domain/relic-equipment'
import type { ItemCastingSource, StoredCasting } from '@vagabond/domain/relic-equipment'
import { ancestries } from '@vagabond/rulebook/people'
import { perkTitles, traitTitles } from '@vagabond/rulebook/editorial-names'
import { Fragment, lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Backpack, ClipboardList, Swords, Bookmark, Cloud, FolderOpen, ImagePlus, Info, LibraryBig, LogIn, LogOut, RotateCcw, UsersRound } from 'lucide-react'
import { SiteHeader } from './sheet/SiteHeader'
import { useDialogViewport } from './sheet/dialog-viewport'
import { gmCompactQuery } from './sheet/gm-compact'
import { initialLanguage, localTable, navigateTo, routeName, routePath, subscribeRoute } from './navigation'
import { deriveCharacter } from '@vagabond/domain/character'
import { noWornClothing } from '@vagabond/domain/gear'
import { startingPackLoadout } from '@vagabond/domain/gear-actions'
import { advanceLevel } from '@vagabond/domain/advance'
import { rewindClassChoices } from '@vagabond/domain/class-choices'
import { sameFeatureValue } from '@vagabond/domain/feature-revision'
import { initialProgress, recordProgress, resizeCreationProgress } from '@vagabond/domain/progress'
import type { LevelChoices, SessionProgress } from '@vagabond/domain/progress'
import { ancestryTrainingSkills, perkById, spellById } from '@vagabond/domain/abilities'
import { arrays, statIds, stats } from '@vagabond/domain/choices'
import { statusRules } from '@vagabond/rulebook/status'
import { currentResources, fatiguePreventsRush, modifierTotal, planSheetRecovery, reconcileSheetConditions, sheetConditionEffects, spendStudiedDie, tapResourcePatch, trackConcentration } from '@vagabond/domain/sheet-tracking'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { hasActiveHarpyFlight } from '@vagabond/domain/concentration'
import { activeDruidForm } from '@vagabond/domain/player-creatures'
import { recordRaisedGroup } from '@vagabond/domain/play-creatures'
import { desktopPlayColumns } from '@vagabond/domain/play-layout'
import type { PlayColumns, PlayPanelId } from '@vagabond/domain/play-layout'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import type { Decisions, Issue } from '@vagabond/domain/choices'
import { BackupSizeError, canBackUpCharacter } from '@vagabond/domain/backup'
import type { ImportedCharacter } from '@vagabond/domain/backup'
import type { SheetFormat } from './export/sheet'
import { ExportActions } from './sheet/ExportActions'
import { ClickOnlyHelp, HelperText } from './sheet/HelperText'
import { ImportBackup } from './sheet/ImportBackup'
import { focusIssue, Section, SectionJump } from './sheet/controls'
import { LanguageContext, displayName, englishStats, translate, useLanguage, useT } from './sheet/language'
import type { Language } from './sheet/language'
import { Abilities, Attributes, englishIssue, Identity, Training } from './sheet/PeopleSheet'
import type { SheetProps } from './sheet/PeopleSheet'
import { Alchemy, Magic } from './sheet/MagicSheet'
import { castingEquipmentWarning, Combat, Gear } from './sheet/GearSheet'
import { CardDrawer } from './sheet/CardDrawer'
import { SpellDeliveryCalculator } from './sheet/SpellDeliveryCalculator'
import { PlayGuideTopics } from './sheet/PlayGuideTopics'
// These pages must remain reachable if the connection drops during play.
import { About } from './sheet/About'
import { PlayerGuide } from './sheet/PlayerGuide'
import { prepareDeliveryDiagrams } from './sheet/DeliveryDiagram'
import { PlayCapabilityNotes } from './sheet/PlayCapabilityNotes'
import { catalogForPage, gmLibraryHref, gmLibraryRoute, referenceLabels, referencePages } from './sheet/reference-routes'
import { CharacterHeader } from './sheet/CharacterHeader'
import { EditorSummary } from './sheet/EditorSummary'
import { speedIcons } from './sheet/speed-icons'
import { SaveLabel, saveIcons } from './sheet/save-icons'
import type { SaveId } from './sheet/save-icons'
import type { SpeedScale } from './sheet/speed-icons'
import type { SheetMode } from './sheet/CharacterHeader'
import { PlayAlchemy, PlayAttributes, PlayMagic, PlaySkills, PlayTraits } from './sheet/PlayDetails'
import { PlayDesktopGrid, usePlayViewport } from './sheet/PlayDesktopGrid'
import { PlayDialog } from './sheet/PlayDialog'
import { PlayResources } from './sheet/PlayResources'
import { PlayHex } from './sheet/PlayHex'
import { PlayHunterMark } from './sheet/PlayHunterMark'
import { PlayVirtuoso } from './sheet/PlayVirtuoso'
import { PlaySaveModifiers, saveModifierInEnglish } from './sheet/PlaySaveModifiers'
import { QuickDiceRoller, type SheetRoll } from './sheet/QuickDiceRoller'
import { carriedCardDecks } from '@vagabond/domain/card-draw'
import { PlayConditions } from './sheet/PlayConditions'
import { PlayCreatureRegistration, PlayCreaturesPanel } from './sheet/PlayCreatures'
import { PlayRituals } from './sheet/PlayRituals'
import { PlayConcentration } from './sheet/PlayConcentration'
import type { FocusRequest } from './sheet/PlayConcentration'
import { PlayImbuedWeapon } from './sheet/PlayAttackAbilities'
import { PlayBeastSpeeds, PlayWildShape } from './sheet/PlayWildShape'
import { CreateProgress, PlayProgress } from './sheet/PlayProgress'
import { ManualInventory } from './sheet/ManualInventory'
import { feetPerSquare, formatDistance, formatSquares, formatTravelDistance } from '@vagabond/domain/distance'
import { characterRecord, initialDraft, loadDraft, writeDraft } from './sheet/draft'
import { removeCloudHeroDraft, storeCloudHeroDraft } from './cloud/hero-draft'
import { sheetHandMagic } from '@vagabond/domain/weapon-magic'
import { FormChange } from './art/FormChange'
import { SheetSprite } from './art/SheetSprite'
import { HeroPortrait } from './cloud/HeroPortrait'
import { readLocalPortrait, writeLocalPortrait } from './cloud/portrait-draft'
import type { PortraitDraft } from './cloud/portrait-draft'
import type { GmWorkspaceHandle } from './sheet/GmWorkspace'
import type { CampaignConnection } from './cloud/campaign-desk'
import type { CloudHero } from './cloud/hero-draft'
import type { AccountAccess } from './cloud/CloudLibrary'
import './sheet/play-sheet.css'
import './sheet/desktop-play.css'
import './sheet/illustrated-play.css'
import './sheet/decisions.css'

const CloudLibrary = lazy(() => import('./cloud/CloudLibrary'))
const HeroPortraitEditor = lazy(() => import('./cloud/HeroPortraitEditor'))
const GmWorkspace = lazy(() => import('./sheet/GmWorkspace'))
const GmLibrary = lazy(() => import('./sheet/GmLibrary'))
const GmGuide = lazy(() => import('./sheet/GmGuideLibrary'))
const RulesReference = lazy(() => import('./sheet/RulesReference').then(({ RulesReference }) => ({ default: RulesReference })))

function currentPage() {
  const hash = routeName()
  if (localTable && (!hash || hash === 'index.html')) return 'gm'
  if (hash === 'gm' || gmLibraryRoute(hash)) return hash
  if (hash === 'herois') return hash
  if (hash === 'sobre') return 'sobre'
  if (hash === 'guia' || hash.startsWith('guia-')) return 'guia'
  const catalog = catalogForPage(hash)
  return catalog ? referencePages[catalog] : 'ficha'
}

type Editor = {
  state: Decisions
  removed: { pt: string; en: string }[]
  removalNoticeVersion?: number
  undo?: Decisions
  rulesInput?: Decisions
  // Session-only. Saves contain just the active character's selected look.
  looks?: Record<string, Decisions['appearance']>
}
type Edit = { patch: Partial<Decisions> } | { xp: number; session?: SessionProgress; apply?: boolean } | { import: Decisions }
  | { advance: { level: number; choices: LevelChoices } } | { creationLevel: number } | 'undo' | 'reset' | 'dismiss-removal-notice'

const resourceKeys = new Set<keyof SheetTracking>(['hp', 'mana', 'luck', 'counters'])

function onlyResourceAmountsChanged(before: SheetTracking, after: SheetTracking) {
  if (before.counters?.deadeye !== after.counters?.deadeye) return false
  return (Object.keys({ ...before, ...after }) as (keyof SheetTracking)[])
    .every((key) => resourceKeys.has(key) || before[key] === after[key])
}

function hasTrackedSpellEffect(tracking?: SheetTracking) {
  return Boolean(tracking?.wildShape || tracking?.snarerootGlyph || tracking?.localSpellEffects?.ward || tracking?.localSpellEffects?.tempo)
}

function restoreSheetConditions(state: Decisions): Decisions {
  if (!state.tracking || !state.tracking.conditions?.length && !state.tracking.organicMaul && !hasTrackedSpellEffect(state.tracking)) return state
  const tracking = reconcileSheetConditions(deriveCharacter(state), state.tracking)
  return tracking === state.tracking ? state : { ...state, tracking }
}

function editCharacter(editor: Editor, action: Edit): Editor {
  if (action === 'reset') return { state: initialDraft, removed: [] }
  if (action === 'undo') return editor.undo ? { state: editor.undo, removed: [], looks: editor.looks } : editor
  if (action === 'dismiss-removal-notice') return editor.removed.length ? { ...editor, removed: [], undo: undefined } : editor
  if ('import' in action) return { state: restoreSheetConditions(action.import), removed: [] }
  if ('xp' in action) {
    const current = editor.state.progress ?? initialProgress
    const progress = recordProgress(current, { type: 'xp', total: action.xp, session: action.session, apply: action.apply })
    return progress === current ? editor : { state: { ...editor.state, progress }, removed: [], looks: editor.looks }
  }
  if ('advance' in action) {
    const { level, choices } = action.advance
    const state = advanceLevel(editor.state, level, choices)
    return state === editor.state ? editor : { state, removed: [], looks: editor.looks }
  }
  const removalNoticeVersion = (editor.removalNoticeVersion ?? 0) + 1
  if ('creationLevel' in action) {
    const previous = editor.state.progress ?? initialProgress
    const progress = resizeCreationProgress(previous, action.creationLevel)
    if (progress === previous) return editor
    const lowering = action.creationLevel <= (previous.advances?.length ?? 0)
    const prior = lowering ? rewindClassChoices(editor.state, action.creationLevel) : editor.state
    const state = { ...prior, progress: prior.progress === editor.state.progress ? progress
      : resizeCreationProgress(prior.progress ?? initialProgress, action.creationLevel) }
    return lowering
      ? { looks: editor.looks, state: state.tracking?.organicMaul ? restoreSheetConditions(state) : state,
        removed: [{ pt: 'níveis acima do selecionado', en: 'levels above the selected level' }],
        removalNoticeVersion, undo: editor.state }
      : { state, removed: [], looks: editor.looks }
  }
  const updated = revise(editor, action.patch)
  const before = editor.state.tracking
  const after = action.patch.tracking
  if (!updated.removed.length && before && after && Object.keys(action.patch).length === 1 && onlyResourceAmountsChanged(before, after)) {
    return { ...updated, rulesInput: editor.rulesInput ?? editor.state }
  }
  if (updated.state.tracking?.organicMaul || !after && hasTrackedSpellEffect(updated.state.tracking)) {
    updated.state = restoreSheetConditions(updated.state)
  }
  return updated.removed.length ? { ...updated, removalNoticeVersion, undo: editor.state } : updated
}

function lookKey(state: Decisions) {
  return state.ancestry + '/' + (state.gender ?? 'masculine')
}

function revise(editor: Editor, patch: Partial<Decisions>): Editor {
  const previous = editor.state
  const state = { ...previous, ...patch }
  const removed: Editor['removed'] = []
  const mention = (pt: string, en: string) => removed.push({ pt, en })
  const ancestryChanged = state.ancestry !== previous.ancestry
  let looks = editor.looks
  if (lookKey(previous) !== lookKey(state)) {
    looks = { ...looks, [lookKey(previous)]: previous.appearance }
    // Undefined asks the catalog for this identity's curated defaults.
    if (!('appearance' in patch)) state.appearance = looks[lookKey(state)]
  }
  const classChanged = state.heroClass !== previous.heroClass
  if (previous.heroClass === 'jester' && state.heroClass !== 'jester') {
    delete state.jesterPath
    if (state.progress?.advances?.some(({ choices }) => choices.jesterFinale)) {
      state.progress = { ...state.progress, advances: state.progress.advances.map((advance) => {
        const { jesterFinale: _finale, ...choices } = advance.choices
        return { ...advance, choices }
      }) }
    }
  }
  if (state.array !== previous.array) {
    const values: number[] = state.array === null ? [] : [...arrays[state.array]]
    state.base = { ...state.base }
    for (const id of statIds) {
      const score = state.base[id]
      const index = score === undefined ? -1 : values.indexOf(score)
      if (index >= 0) values.splice(index, 1)
      else if (score !== undefined) delete state.base[id]
    }
  }
  if (ancestryChanged) {
    if (state.ancestry !== 'human' && state.potential) {
      state.potential = ''
      mention(traitTitles['strong-potential'], 'Strong Potential')
    }
    const ancestry = ancestries.find(({ id }) => id === state.ancestry)
    if (!ancestry?.innateCasting?.chooseSkill && state.ancestryCastSkill) {
      delete state.ancestryCastSkill
      mention('perícia de Conjuração ancestral', 'ancestry casting skill')
    }
    if (state.ancestry !== 'elf' && state.elfSkill) {
      state.elfSkill = ''
      mention('perícia élfica', 'elven skill')
    }
    if (state.ancestry !== 'draken' && state.resistance) {
      state.resistance = ''
      mention(traitTitles['draconic-resilience'], 'Draconic Resilience')
    }
  }
  const scopeChanged = ancestryChanged || classChanged || patch.spells !== undefined || patch.perks !== undefined || patch.rulings !== undefined
  const reconcileGrants = () => {
    let current = deriveCharacter(state)
    if (state.rulings['spell-overlap'] && (!current.overlap || (state.rulings['spell-overlap'] === previous.rulings['spell-overlap'] && (state.heroClass !== previous.heroClass
      || current.overlapSource !== deriveCharacter(previous).overlapSource
      || state.rulings['spell-overlap'] === 'class-and-elf-replacement' && !current.multipleOverlap)))) {
      state.rulings = { ...state.rulings }
      delete state.rulings['spell-overlap']
      current = deriveCharacter(state)
      mention('decisão sobre feitiço redundante', 'redundant spell ruling')
    }
    const activePerks = new Set(current.perkSlots.map(({ id }) => id))
    const formerClassSlot = `class-${previous.heroClass}`
    const classSlot = `class-${state.heroClass}`
    const formerClassPerk = state.perks[formerClassSlot]
    if (formerClassSlot !== classSlot && formerClassPerk && activePerks.has(classSlot) && !state.perks[classSlot]) {
      const perks = { ...state.perks, [classSlot]: formerClassPerk }
      delete perks[formerClassSlot]
      const candidate = deriveCharacter({ ...state, perks })
      if (candidate.perks.some(({ slot }) => slot === classSlot)) {
        state.perks = perks
        current = candidate
      }
    }
    state.perks = Object.fromEntries(Object.entries(state.perks).filter(([id, choice]) => {
      if (activePerks.has(id)) return true
      const perk = perkById.get(choice.id)
      mention(`habilidade ${perk?.name ?? choice.id} sem concessão`, `perk ${perk?.original ?? choice.id} with no grant`)
      return false
    }))

    const spellSlots = new Set(current.spellSlots.map(({ id }) => id))
    const spells = { ...state.spells }
    if (state.heroClass !== previous.heroClass && !current.overlap && spellSlots.has('elf') && spells['elf-replacement']) {
      // The ancestry spell was already chosen. Its replacement field disappears with the old class's mandatory grant.
      spells.elf = spells['elf-replacement']
      delete spells['elf-replacement']
    }
    const mandatory = current.heroClass?.casting?.requiredSpell
    if (mandatory && classChanged) {
      for (const [slot, id] of Object.entries(spells)) {
        if (!slot.startsWith('class-') || id !== mandatory) continue
        delete spells[slot]
        const spell = spellById.get(id)
        mention(`escolha de ${spell?.name ?? id}, agora concedido pela classe`, `choice of ${spell?.original ?? id}, now granted by the class`)
      }
    }
    if (current.innateSpell) {
      for (const [slot, id] of Object.entries(spells)) {
        if (!slot.startsWith('class-') || id !== current.innateSpell) continue
        delete spells[slot]
        const spell = spellById.get(id)
        mention('escolha de ' + (spell?.name ?? id) + ', agora concedido pela ancestralidade',
          'choice of ' + (spell?.original ?? id) + ', now granted by ancestry')
      }
    }
    const occupied = new Set([
      mandatory, current.innateSpell,
      ...Object.entries(spells).flatMap(([slot, id]) => spellSlots.has(slot) ? [id] : []),
      ...current.perks.flatMap(({ entry, decision }) => entry.id === 'magical-secret' ? [decision?.variant] : []),
    ])
    for (const [slot, id] of Object.entries(spells)) {
      if (spellSlots.has(slot)) continue
      const vacancy = slot.startsWith('class-') && !occupied.has(id)
        ? [...spellSlots].find((candidate) => candidate.startsWith('class-') && !spells[candidate])
        : undefined
      if (vacancy) {
        spells[vacancy] = id
        occupied.add(id)
      } else {
        const spell = spellById.get(id)
        mention(`feitiço ${spell?.name ?? id} sem concessão`, `spell ${spell?.original ?? id} with no grant`)
      }
      delete spells[slot]
    }
    state.spells = spells
    if (!current.maxFormulas && state.formulas.some(Boolean)) {
      state.formulas = []
      mention('fórmulas sem vaga', 'formulas with no slot')
    }
  }
  if (scopeChanged) reconcileGrants()

  const attributesChanged = state.array !== previous.array || state.potential !== previous.potential
    || statIds.some((id) => state.base[id] !== previous.base[id])
    || state.progress?.advances?.some(({ choices }, index) => choices.stat !== previous.progress?.advances?.[index]?.choices.stat)
  if (ancestryChanged || classChanged || attributesChanged) {
    const before = deriveCharacter(previous)
    const errors = (sheet: typeof before) => new Set(sheet.issues.filter(({ severity }) => severity === 'error')
      .map(({ area, field }) => `${area}:${field}`))
    const previousErrors = errors(before)
    const previouslyAdmitted = new Set(before.perks.flatMap(({ slot, decision }) =>
      decision && !previousErrors.has(`habilidades:studied-${slot}`) ? [slot] : []))
    const previousSelections = new Map(Object.entries(previous.perks))
    previous.progress?.advances?.forEach(({ choices }, index) => {
      const slot = `level-${index + 2}`
      if (choices.perk) previousSelections.set(slot, choices.perk)
      if (choices.fightingStyle) previousSelections.set(`${slot}-fighter`, choices.fightingStyle)
    })
    const removePerk = (slot: string, decision: Decisions['perks'][string], issue: string, invalid: Set<string>,
      missingTraining: ReadonlySet<string>) => {
      if (!invalid.has(issue) && !invalid.has(`habilidades:studied-${slot}`)) return false
      const priorSlot = classChanged && slot === `class-${state.heroClass}` && !previousSelections.has(slot)
        ? `class-${previous.heroClass}` : slot
      const selected = previousSelections.get(priorSlot)
      if (!selected || !sameFeatureValue(selected, decision)) return false
      const lostTraining = classChanged && missingTraining.has(slot) && !before.perksMissingTraining.has(priorSlot)
      if (!previouslyAdmitted.has(priorSlot) && !lostTraining) return false
      const perk = perkById.get(decision.id)
      mention(`habilidade ${perk?.name ?? decision.id} sem pré-requisitos`, `perk ${perk?.original ?? decision.id} no longer eligible`)
      return true
    }
    const removeSpell = (id: string) => {
      const spell = spellById.get(id)
      mention(`feitiço ${spell?.name ?? id} incompatível`, `incompatible spell ${spell?.original ?? id}`)
    }
    const removeTraining = () => mention('treino incompatível', 'incompatible training')

    // Removing a choice can also remove a training, spell or attribute that another choice requires.
    for (;;) {
      const current = deriveCharacter(state)
      const invalid = errors(current)
      const start = removed.length
      if (state.ancestryTraining && (!ancestryTrainingSkills(current.ancestry).length || invalid.has('treinos:ancestryTraining'))) {
        state.ancestryTraining = ''
        removeTraining()
      }
      state.trainings = Object.fromEntries(Object.entries(state.trainings).filter(([index]) => {
        if (!invalid.has(`treinos:train-${index}`)) return true
        removeTraining()
        return false
      }))
      if (state.classTrainings) {
        state.classTrainings = Object.fromEntries(Object.entries(state.classTrainings).filter(([index]) => {
          if (!invalid.has(`treinos:class-train-${index}`)) return true
          removeTraining()
          return false
        }))
      }
      state.spells = Object.fromEntries(Object.entries(state.spells).filter(([slot, id]) => {
        if (!invalid.has(`magia:spell-${slot}`)) return true
        removeSpell(id)
        return false
      }))
      const perks = Object.fromEntries(Object.entries(state.perks).filter(([slot, decision]) =>
        !removePerk(slot, decision, `habilidades:perk-${slot}`, invalid, current.perksMissingTraining)))
      const grantsChanged = Object.keys(perks).length !== Object.keys(state.perks).length
      state.perks = perks
      if (state.progress?.advances) {
        const advances = state.progress.advances.map((advance, index) => {
          const choices = { ...advance.choices }
          const slot = `level-${index + 2}`
          if (choices.training && invalid.has(`progressao:${slot}-training`)) {
            delete choices.training
            removeTraining()
          }
          if (choices.spell && invalid.has(`progressao:${slot}-spell`)) {
            removeSpell(choices.spell)
            delete choices.spell
          }
          if (choices.perk && removePerk(slot, choices.perk, `progressao:${slot}-perk`, invalid, current.perksMissingTraining)) delete choices.perk
          if (choices.fightingStyle && removePerk(`${slot}-fighter`, choices.fightingStyle, `progressao:${slot}-fightingStyle`, invalid, current.perksMissingTraining)) delete choices.fightingStyle
          return { ...advance, choices }
        })
        state.progress = { ...state.progress, advances }
      }
      if (removed.length === start) break
      if (grantsChanged) reconcileGrants()
    }
  }
  const inventoryChanged = patch.pack !== undefined || patch.purchases !== undefined || patch.stored !== undefined
  if (inventoryChanged || state.heldFocus || state.heldInstrument || state.heldLights || state.ritualDagger) {
    const current = deriveCharacter(state)
    const pack = current.gear.pack
    const newPack = pack && state.pack !== previous.pack
    if (inventoryChanged) {
      const keys = new Map(current.gear.lines.map((line) => [line.key, line.carried]))
      if (newPack) {
        const carriedFromPack = current.gear.lines.filter(({ carried, sources }) =>
          carried > 0 && sources.some(({ name }) => name === pack.name))
        for (const kind of ['armor', 'backpack'] as const) {
          const startingItem = carriedFromPack.find(({ item }) => item[kind])
          if (startingItem && patch[kind] === undefined) state[kind] = startingItem.key
        }
      }
      for (const id of ['armor', 'clothing', 'backpack'] as const) {
        if (id === 'clothing' && state.clothing === noWornClothing) continue
        if (state[id] && !keys.get(state[id])) {
          state[id] = ''
          mention('vestimenta indisponível', 'unavailable worn gear')
        }
      }
      if (!newPack) {
        const equipped = state.weapons.filter(({ item, copy }) => copy <= (keys.get(item) ?? 0))
        if (equipped.length !== state.weapons.length) mention('armas indisponíveis', 'unavailable weapons')
        state.weapons = equipped
      }
      const quantities = new Map(current.gear.lines.map(({ key, quantity }) => [key, quantity]))
      if (state.tracking?.boundRelics && state.tracking.boundRelics.length !== current.gear.boundRelics.length) {
        state.tracking = { ...state.tracking, boundRelics: current.gear.boundRelics.length ? current.gear.boundRelics : undefined }
      }
      state.stored = Object.fromEntries(Object.entries(state.stored).flatMap(([id, amount]) => {
        const quantity = quantities.get(id)
        if (quantity === undefined) return []
        return [[id, patch.stored === undefined ? Math.min(amount, quantity) : amount]]
      }))
    }
    if (state.heldFocus && !current.gear.heldFocus && (state.heldInstrument || current.gear.heldInstrument?.line.key !== state.heldFocus)) {
      delete state.heldFocus
      delete state.focusHand
      if (!newPack) mention('Foco em mãos indisponível', 'unavailable held Trinket')
    }
    if (state.heldLights && current.gear.heldLights.length !== Object.keys(state.heldLights).length) {
      state.heldLights = Object.fromEntries(current.gear.heldLights.map(({ hand, line }) => [hand, line.key]))
      if (!newPack) mention('iluminação em mãos indisponível', 'unavailable held light')
    }
    if (state.heldInstrument && !current.gear.heldInstrument) {
      delete state.heldInstrument
      delete state.instrumentHand
      if (!newPack) mention('instrumento em mãos indisponível', 'unavailable held instrument')
    }
    if (state.ritualDagger && !current.gear.ritualDagger) {
      delete state.ritualDagger
      if (!newPack) mention('adaga ritual indisponível', 'unavailable ritual dagger')
    }
    if (newPack) Object.assign(state, startingPackLoadout(current.gear, current.countPerk('athame') > 0))
  }
  return { state, removed, looks }
}

function Resources({ sheet, play = false, tracking, shape, part }: Pick<SheetProps, 'sheet'> & {
  play?: boolean; tracking?: SheetTracking; shape?: CreatureProfile; part?: 'speeds' | 'saves'
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const distance = (feet: number | null) => feet === null ? '—' : formatDistance(feet, english, true)
  const effects = play ? sheetConditionEffects(sheet, tracking, shape) : undefined
  const fatigueBlocked = play && (tracking?.fatigue ?? 0) >= 5
  const blocked = fatigueBlocked || !!effects?.movementBlocked
  const dazed = !blocked && effects?.active.has('dazed')
  const prone = !blocked && effects?.active.has('prone')
  const fatigueNote = play && !blocked && !prone && fatiguePreventsRush(tracking?.fatigue, sheet.features.some(({ id }) => id === 'wrath') || sheet.countPerk('endless-stamina') > 0)
  const { speed: trackedSpeed, saves } = trackedStatistics(sheet, tracking)
  const speed = blocked ? 0 : trackedSpeed
  const crawl = blocked ? 0 : sheet.crawl
  const travel = formatTravelDistance(speed === null ? null : speed / feetPerSquare, english)
  const alternateModes = [
    ...sheet.modes.flatMap(({ name }) => name === 'Escalada' ? [t('Escalada', 'Climb')]
      : name === 'Natação' ? [t('Natação', 'Swim')] : []),
    ...(play && (hasActiveHarpyFlight(sheet, tracking?.concentration) || sheet.gear.relicFly) ? [t('Voo', 'Fly')] : []),
    ...(play && sheet.gear.relicClimb && !sheet.modes.some(({ name }) => name === 'Escalada') ? [t('Escalada', 'Climb')] : []),
  ]
  const potion = potionModifiers(tracking)
  const perTurn = (name: string, speedValue = speed) => ({
    name, scale: 'turn' as const, value: distance(speedValue), unit: t('por turno', 'per turn'),
    squares: speedValue === null ? undefined : formatSquares(speedValue, english),
  })
  const movement: { name: string; scale: SpeedScale; value: string; unit: string; squares?: string }[] = [
    perTurn(t('Combate', 'Combat')),
    ...alternateModes.map((name) => perTurn(name)),
    ...(potion.fly ? [perTurn(t('Voo · Poção', 'Fly · Potion'), blocked ? 0 : potion.fly)] : []),
    { name: t('Exploração', 'Crawl'), scale: 'scene', value: distance(crawl), unit: t('por cena', 'per scene'), squares: crawl === null ? undefined : formatSquares(crawl, english) },
    { name: t('Viagem', 'Travel'), scale: 'shift', value: travel, unit: t('por jornada', 'per shift') },
  ]
  return <>
    {part !== 'saves' && <Section id={play ? 'velocidades-jogo' : 'velocidades'} title={t('Velocidades', 'Speeds')}
      lead={play && <PlayGuideTopics label={t('Explorar e viajar', 'Explore and travel')} topics={['investigar', 'viajar', 'atividades']} sections={{
        investigar: { title: t('Exploração', 'Exploration') },
        viajar: { title: t('Viagem', 'Travel') },
        atividades: { title: t('Coleta e caça', 'Foraging and hunting'), rules: [t('Coletar', 'Forage'), t('Caçar', 'Hunt'), t('Outras atividades', 'Other activities')] },
      }} />}>
      {shape ? <PlayBeastSpeeds shape={shape} tracking={tracking} blocked={blocked} /> : <dl className="speed-grid" data-extra-modes={alternateModes.length > 0 || undefined}>
        {movement.map(({ name, scale, value, unit, squares }) => {
          const ScaleIcon = speedIcons[scale]
          return <div key={name} data-scale={scale}>
          <dt><ScaleIcon className="speed-icon" size={14} aria-hidden="true" />{play ? <HelperText toggle text={<>
            <p>{value} · {unit}</p>
            <p>{t('Velocidade base', 'Base Speed')} · {distance(sheet.speedBase)}</p>
            {scale !== 'scene' && (sheet.speedBonus !== 0 || trackedSpeed !== sheet.speed) && <ul className="play-context-notes">
              {!!sheet.speedParts.ancestry && sheet.ancestry && <li>{displayName(language, sheet.ancestry)} · +{distance(sheet.speedParts.ancestry)}</li>}
              {!!sheet.speedParts.class && sheet.heroClass && <li>{displayName(language, sheet.heroClass)} · +{distance(sheet.speedParts.class)}</li>}
              {!!sheet.speedParts.relic && <li>{t('Relíquia', 'Relic')} · +{distance(sheet.speedParts.relic)}</li>}
              {!!sheet.speedParts.skirmisher && <li>{t(perkTitles.skirmisher, 'Skirmisher')} · +{distance(sheet.speedParts.skirmisher)}</li>}
              {!!sheet.speedParts.treadsLightly && <li>{t(perkTitles['treads-lightly'], 'Treads Lightly')} · +{distance(sheet.speedParts.treadsLightly)}</li>}
              {trackedSpeed !== sheet.speed && <li>{t('Velocidade da ficha → com efeitos', 'Sheet Speed → with effects')} · {distance(sheet.speed)} → {distance(trackedSpeed)}</li>}
            </ul>}
            {blocked && <p>{t('O estado atual impede mover.', 'The current state prevents movement.')}</p>}
            {scale === 'turn' && <p>{t('Saltar usa metade da Velocidade. Correr concede um Movimento extra se permitido.',
              'Jump uses half Speed. Rush grants an extra Move when allowed.')}</p>}
            <PlayCapabilityNotes sheet={sheet} surface="movement" />
          </>}><button type="button" className="play-metric-help">{name}</button></HelperText> : name}</dt>
          <dd><strong>{value}</strong><small>{unit}</small>{squares && <small>{squares}</small>}</dd>
        </div>
        })}
      </dl>}
      {potion.size !== 0 && <p className="quiet">{t('Tamanho · ', 'Size · ')}{potion.size > 0
        ? t('uma categoria maior', 'one size larger') : t('uma categoria menor', 'one size smaller')}</p>}
      {shape && potion.fly > 0 && <p className="quiet">{t('Voo · Poção', 'Fly · Potion')} · {distance(blocked ? 0 : potion.fly)}</p>}
      {(dazed || prone || fatigueNote) && <ul className="play-rule-notes" aria-label={t('Modificadores de movimento', 'Movement modifiers')}>
        {dazed && <li><strong>{statusRules.dazed[language].name}</strong> · {t('Mover exige uma Ação.', 'Moving requires an Action.')}</li>}
        {prone && <li><strong>{statusRules.prone[language].name}</strong> · {t(
          'Só pode rastejar, gastando o dobro de Velocidade, e não pode Correr.',
          'You can only crawl, spending twice the Speed, and cannot Rush.',
        )} {t('Levantar-se custa', 'Standing costs')} {distance(sheet.countPerk('cat-like-reflexes') ? 5 : 10)}.</li>}
        {fatigueNote && <li><strong>{t('Fadiga', 'Fatigue')}</strong> · {t('Não pode Correr.', 'You cannot Rush.')}</li>}
      </ul>}
      {!play && sheet.gear.restrained && <p className="quiet speed-condition">{t('Contido', 'Restrained')}</p>}
    </Section>}
    {part !== 'speeds' && <Section id={play ? 'resistencias-jogo' : 'recursos'} title={t('Resistências', 'Saves')}>
      <SaveCards saves={shape ? saves.map((save) => ({ ...save,
        difficulty: save.difficulty === null ? null : save.difficulty - save.penalty,
      })) : saves} showModifiers={!play} failReflex={effects?.active.has('incapacitated')} />
      <PlaySaveModifiers sheet={sheet} tracking={tracking} shape={shape} />
    </Section>}
  </>
}

function SaveCards({ saves, showModifiers = true, failReflex }: {
  saves: SheetProps['sheet']['saves']; showModifiers?: boolean; failReflex?: boolean
}) {
  const t = useT()
  const descriptionId = useId()
  return <div className="save-grid">{saves.map(({ id, name, difficulty, penalty, text, modifiers, base, attributes }) => {
    const englishName = { endure: 'Endure', reflex: 'Reflex', will: 'Will' }[id] ?? name
    const specialRoll = modifiers.find((modifier) => modifier.startsWith('Role dois d20'))
    const failed = id === 'reflex' && failReflex
    const help = <>
      {!showModifiers && failed && <p><strong>{t('Falha automática.', 'Automatic failure.')}</strong></p>}
      {!showModifiers && !failed && specialRoll && <p><strong>{t(specialRoll, saveModifierInEnglish(specialRoll))}</strong></p>}
      <p>{t(text, id === 'endure' ? 'Withstand poisons, extreme temperatures and other physical harm.' : id === 'reflex' ? 'Evade attacks, explosions and sudden traps.' : 'Resist charms, terror and mental control.')}</p>
      {!showModifiers && base !== null && <p>{t('Dificuldade base', 'Base difficulty')} · {base}
        {difficulty !== base && ` → ${difficulty}`}{' · '}{attributes.map((attribute) => {
          const key = statIds.find((stat) => stats[stat] === attribute)
          return key ? t(attribute, englishStats[key]) : attribute
        }).join(' + ')}</p>}
      {!showModifiers && modifiers.filter((modifier) => modifier !== specialRoll).map((modifier) =>
        <p key={modifier}>{t(modifier, saveModifierInEnglish(modifier))}</p>)}
      {showModifiers && penalty > 0 && <p>{t('Penalidade da armadura', 'Armor penalty')} +{penalty}</p>}
      {showModifiers && modifiers.map((modifier) => <p key={modifier}>{t(modifier, saveModifierInEnglish(modifier))}</p>)}
    </>
    const helpId = `${descriptionId}-${id}`
    return <div key={id} data-save={id}>
      <HelperText toggle text={help}>
        <button type="button" className="tip-trigger" aria-describedby={helpId}>
          {id in saveIcons ? <SaveLabel save={id as SaveId}>{t(name, englishName)}</SaveLabel> : <span>{t(name, englishName)}</span>}<strong>{id === 'reflex' && failReflex ? t('Falha', 'Fail') : difficulty ?? '—'}</strong>
        </button>
      </HelperText>
      <div id={helpId} hidden>{help}</div>
    </div>
  })}</div>
}

const playColumns = {
  solo: [
    ['conditions', 'attacks', 'skills', 'inventory'],
    ['saves', 'traits', 'spells', 'attributes', 'formulas'],
  ],
  mobile: [
    ['resources', 'attacks', 'spells', 'traits', 'formulas', 'saves', 'skills', 'creatures', 'inventory', 'attributes'],
  ],
} as const

const playTitleIds: Record<PlayPanelId, string> = {
  resources: 'recursos-jogo', conditions: 'estados-jogo', attacks: 'combate', inventory: 'inventario-jogo',
  creatures: 'criaturas-jogo',
  speeds: 'velocidades-jogo', saves: 'resistencias-jogo', skills: 'pericias-jogo', attributes: 'atributos-jogo',
  spells: 'magia-jogo', formulas: 'alquimia-jogo', traits: 'habilidades-jogo', hex: 'maleficio-jogo',
  'hunter-mark': 'marca-do-cacador-jogo',
  'wild-shape': 'forma-selvagem-jogo', focus: 'concentracao-jogo', virtuoso: 'virtuoso-jogo',
}

function PlaySectionNavigation({ links }: { links: [string, string][] }) {
  const t = useT()
  const nav = useRef<HTMLElement>(null)
  const [extraLinks, setExtraLinks] = useState<[string, string][]>([])
  useLayoutEffect(() => {
    const board = nav.current?.parentElement
    const next = (['focus', 'wild-shape', 'creatures', 'hunter-mark', 'hex', 'virtuoso'] as const).flatMap((key) => {
      const id = playTitleIds[key]
      const title = board?.querySelector('#' + id + ' > .section-heading h2')?.textContent?.trim()
      return title ? [[id, title] as [string, string]] : []
    })
    setExtraLinks((previous) => previous.length === next.length && previous.every(([id, title], index) =>
      id === next[index][0] && title === next[index][1]) ? previous : next)
  })
  return <nav ref={nav} className="play-section-navigation" aria-label={t('Seções da ficha', 'Sheet sections')}>
    <button type="button" onClick={() => { document.getElementById('ficha')?.focus(); window.scrollTo(0, 0) }}><ClipboardList size={20} />{t('Ficha','Sheet')}</button>
    <button type="button" onClick={() => jumpToSection(playTitleIds.attacks)}><Swords size={20} />{t('Combate','Combat')}</button>
    <button type="button" onClick={() => jumpToSection(playTitleIds.inventory)}><Backpack size={20} />{t('Itens','Items')}</button>
    <SectionJump label={t('Ir para seção', 'Jump to section')} links={[...links, ...extraLinks]} placeholder={t('Mais', 'More')} updateLocation={false} />
  </nav>
}

function PlayBoard({ state, sheet, change, hasMagic, openCalculator, castItem, captureItem, calculatorBlocker, enableTransfiguration, stacked, confirmResourceSteps, showLuckRest }: Omit<SheetProps, 'change'> & {
  castItem?: (source: ItemCastingSource) => void; captureItem?: (target: ItemCastingSource['target']) => void
  hasMagic: boolean; change?: SheetProps['change']; openCalculator?: (spellId?: string, activation?: 'glyph' | 'imbue' | 'snareroot') => void; calculatorBlocker?: string; enableTransfiguration?: boolean
  stacked?: boolean; confirmResourceSteps?: boolean; showLuckRest?: boolean
}) {
  const t = useT()
  const viewportLayout = usePlayViewport()
  const desktop = viewportLayout !== 'mobile' && !stacked
  const desktopSize = viewportLayout === 'wide' ? 'wide' : 'compact'
  const [focusRequest, setFocusRequest] = useState<FocusRequest>()
  const [registeringCompanion, setRegisteringCompanion] = useState(false)
  const layout = stacked ? 'solo' : desktop ? desktopSize : 'mobile'
  const sectionLinks: [string, string][] = [
    [playTitleIds.resources, t('Recursos', 'Resources')],
    [playTitleIds.conditions, t('Estados', 'Conditions')],
    [playTitleIds.attacks, t('Ataques', 'Attacks')],
  ]
  if (hasMagic) sectionLinks.push([playTitleIds.spells, t('Feitiços', 'Spells')])
  if (sheet.traits.length || sheet.features.length || sheet.perks.length) {
    sectionLinks.push([playTitleIds.traits, t('Habilidades', 'Perks')])
  }
  if (sheet.formulas.length) sectionLinks.push([playTitleIds.formulas, t('Fórmulas alquímicas', 'Alchemical formulas')])
  sectionLinks.push(
    [playTitleIds.speeds, t('Velocidades', 'Speeds')],
    [playTitleIds.saves, t('Resistências', 'Saves')],
    [playTitleIds.skills, t('Perícias', 'Skills')],
    [playTitleIds.inventory, t('Inventário', 'Inventory')],
    [playTitleIds.attributes, t('Atributos', 'Attributes')],
  )
  const props = { state, sheet, change }
  const shape = stacked ? undefined : activeDruidForm(sheet, state.tracking)
  const recoveryActions = !stacked && !!change
  const hasRestReminder = recoveryActions && sheet.ancestry?.id === 'halfling'
    && planSheetRecovery(sheet, state.tracking, 'rest')?.luck != null
  const resources = <PlayResources {...props} shape={shape} confirmSteps={confirmResourceSteps} showLuckRest={showLuckRest} recoveryActions={recoveryActions} />
  const effects = sheetConditionEffects(sheet, state.tracking, shape)
  const incapacitated = effects.active.has('incapacitated')
  const conditions = <PlayConditions {...props} shape={shape} />
  const hasSpellStack = hasMagic || sheet.heroClass?.id === 'witch'
  const savedColumns = state.tracking?.playLayout?.[desktopSize]
  const defaultColumns: PlayColumns = hasSpellStack ? desktopPlayColumns[desktopSize] : desktopPlayColumns[desktopSize]
    .map((column) => column.flatMap<PlayPanelId>((panel) => panel === 'focus' ? [] : panel === 'virtuoso' ? ['focus', panel] : [panel]))
  const saveColumns = (columns?: PlayColumns) => {
    const playLayout = { ...state.tracking?.playLayout }
    if (columns && JSON.stringify(columns) !== JSON.stringify(defaultColumns)) playLayout[desktopSize] = columns
    else delete playLayout[desktopSize]
    change?.({ tracking: { ...state.tracking, playLayout: Object.keys(playLayout).length ? playLayout : undefined } })
  }
  const illustrated = desktop && !savedColumns && !!change
  const baseSections = {
    resources: desktop ? resources : <div className="play-resource-stack">{resources}{conditions}</div>,
    conditions,
    speeds: <Resources sheet={sheet} tracking={state.tracking} play shape={shape} part="speeds" />,
    saves: <div className="play-saves"><Resources sheet={sheet} tracking={state.tracking} play shape={shape}
      part={desktop ? 'saves' : undefined} /></div>,
    attacks: <Combat state={state} sheet={sheet} play shape={shape}
      quickCast={hasMagic && !calculatorBlocker && openCalculator && !stacked ? () => openCalculator() : undefined} hiddenAttacks={state.tracking?.hiddenAttacks}
      tracking={state.tracking} onEquipmentChange={!stacked ? change : undefined} onTrackingChange={!stacked && change ? (tracking) => change({ tracking }) : undefined}
      virtuosoValor={state.tracking?.virtuoso === 'valor' && sheet.features.some(({ id }) => id === 'virtuoso')}
      onHiddenAttacksChange={!stacked && change ? (hiddenAttacks) => change({ tracking: { ...state.tracking, hiddenAttacks } }) : undefined} />,
    skills: <PlaySkills canRoll={!!change && !stacked} sheet={sheet} desktop={desktop} conditions={effects.active} />,
    creatures: !stacked && change && <PlayCreaturesPanel {...props} change={change} />,
    attributes: <PlayAttributes sheet={sheet} expanded={illustrated} />,
    inventory: <ManualInventory {...props} desktop={desktop} castItem={castItem} captureItem={captureItem} />,
    formulas: <PlayAlchemy state={state} sheet={sheet} change={enableTransfiguration ? change : undefined} />,
  }
  const renderBoard = ({ focusAction, focus, hexAction, hex, markAction, mark }: {
    focusAction?: ReactNode; focus?: ReactNode; hexAction?: ReactNode; hex?: ReactNode; markAction?: ReactNode; mark?: ReactNode
  } = {}) => {
    const imbueAction = !stacked && change && <PlayImbuedWeapon sheet={sheet} tracking={state.tracking}
      castingBlocker={calculatorBlocker} cannotCast={incapacitated || effects.active.has('berserk')}
      onActivate={openCalculator && ((id) => openCalculator(id, 'imbue'))}
      onChange={(tracking) => change({ tracking })} />
    const magic = hasMagic && <PlayMagic sheet={sheet} castMax={trackedStatistics(sheet, state.tracking).castMax}
      openCalculator={openCalculator} calculatorBlocker={calculatorBlocker} imbueAction={imbueAction} hexAction={hexAction}
      heldEquipment={change && { state, change }} conditionHelp={incapacitated
        ? t('Incapacitado: não pode agir nem conjurar.', 'Incapacitated: cannot act or cast.')
        : effects.active.has('berserk') ? t('Em Fúria: não pode conjurar.', 'Berserk: cannot cast.') : undefined}
      tracking={state.tracking} onTrackingChange={change && ((tracking) => change({ tracking }))} />
    const traits = <PlayTraits state={state} sheet={sheet} change={stacked ? undefined : change} shape={shape} hasRestReminder={hasRestReminder}
      action={(focusAction || markAction || !stacked && change) && <>{focusAction}{markAction}{!stacked && change && <PlayRituals {...props} change={change}
        summonBlocked={!!effects.focusBlocker} incapacitated={incapacitated} />}</>}
      registerCompanion={!stacked && change ? () => setRegisteringCompanion(true) : undefined} incapacitated={incapacitated} />
    const wildShape = !stacked && change && (hasSpellStack || state.tracking?.potionForm) && <PlayWildShape {...props} shape={shape} change={change} />
    const virtuoso = !stacked && change && <PlayVirtuoso {...props} change={change} />
    const sections = {
      ...baseSections, hex, 'hunter-mark': mark, 'wild-shape': wildShape, focus, virtuoso,
      spells: !desktop && !stacked && change && (hasSpellStack || wildShape) ? <div className="play-spell-stack">
        {hex}{wildShape}{hasSpellStack && focus}{magic}
      </div> : magic,
      traits: !desktop && !stacked && change ? <div className="play-trait-stack">
        {!hasSpellStack && focus}{virtuoso}{mark}{traits}
      </div> : traits,
    }
    return <div className="play-board" data-illustrated={illustrated || undefined} data-magic={hasMagic} data-layout={layout}
      style={illustrated ? { gridRowEnd: `span ${defaultColumns.flat().length}` } : undefined}>
      {layout === 'mobile' && change && <PlaySectionNavigation links={sectionLinks} />}
      {layout === 'solo' && <div className="solo-sheet-resources">{resources}</div>}
      {layout === 'wide' || layout === 'compact' ? <PlayDesktopGrid key={layout} panels={sections} titleIds={playTitleIds}
        columns={savedColumns ?? defaultColumns} onChange={change ? saveColumns : undefined}
        onReset={change && savedColumns ? () => saveColumns() : undefined} />
        : playColumns[layout].map((column) => <div className="play-column" key={column[0]}>
          {column.map((section) => <Fragment key={section}>{sections[section]}</Fragment>)}
        </div>)}
    </div>
  }
  const renderActions = (focusAction: ReactNode, focus: ReactNode) => {
    if (change && sheet.heroClass?.id === 'witch') return <PlayHex {...props} change={change}>
      {(hexAction, hex) => renderBoard({ focusAction, focus, hexAction, hex })}
    </PlayHex>
    if (change && sheet.features.some(({ id }) => id === 'hunters-mark')) return <PlayHunterMark {...props} change={change}
      incapacitated={incapacitated}>
      {(markAction, mark) => renderBoard({ focusAction, focus, markAction, mark })}
    </PlayHunterMark>
    return renderBoard({ focusAction, focus })
  }
  return <ClickOnlyHelp>{!stacked && change ? <><PlayConcentration {...props} change={change} blocker={effects.focusBlocker}
    request={focusRequest} onActivate={openCalculator} onOpen={setFocusRequest} onClose={() => setFocusRequest(undefined)}>
    {renderActions}
  </PlayConcentration>
    {registeringCompanion && <PlayCreatureRegistration {...props} change={change} origin="companion"
      blocked={!!effects.focusBlocker} onClose={() => setRegisteringCompanion(false)} />}
  </> : renderBoard()}</ClickOnlyHelp>
}

function ViewHeroSheet({ state, change, stacked, confirmResourceSteps, showLuckRest }: {
  state: Decisions; change?: SheetProps['change']; stacked?: boolean; confirmResourceSteps?: boolean; showLuckRest?: boolean
}) {
  const t = useT()
  const sheet = useMemo(() => deriveCharacter(state), [state])
  return <>
    <PlayBoard state={state} sheet={sheet} hasMagic={sheet.spells.length > 0} change={change} stacked={stacked} confirmResourceSteps={confirmResourceSteps} showLuckRest={showLuckRest} />
    {state.notes.trim() && <Section id="notas-heroi" title={t('Anotações', 'Notes')}>
      <p className="hero-sheet-notes">{state.notes}</p>
    </Section>}
  </>
}

export default function App() {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  const [requestedPage, setPage] = useState(currentPage)
  const [access, setAccess] = useState<AccountAccess>()
  const [cloudCampaign, setCloudCampaign] = useState<CampaignConnection>()
  const cloudAccount = access?.owner
  const gm = localTable || access?.gm === true
  const activeCampaign = cloudCampaign && cloudAccount === cloudCampaign.owner && (gm || cloudCampaign.role === 'gm')
    ? cloudCampaign : undefined
  const localGmPreview = import.meta.env.DEV && import.meta.env.VITE_GM_LOCAL_PREVIEW === '1'
    && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  const deskAccess = gm || Boolean(activeCampaign) || localGmPreview
  const requestedLibrary = gmLibraryRoute(requestedPage)
  const legacyGmGuide = requestedLibrary?.category === 'guide'
  const restricted = requestedPage === 'gm' ? !deskAccess : !!requestedLibrary && !gm
  const page = restricted ? legacyGmGuide ? 'guia' : 'ficha'
    : requestedPage === 'herois' && !cloudAccount ? 'ficha' : requestedPage
  const [sheetVisited, setSheetVisited] = useState(() => page === 'ficha')
  const [guideVisited, setGuideVisited] = useState(() => page === 'guia')
  const [gmDeskVisited, setGmDeskVisited] = useState(false)
  const [gmLibraryVisited, setGmLibraryVisited] = useState(false)
  const previousView = useRef(page)
  const guide = page === 'guia' || gm && legacyGmGuide
  const about = page === 'sobre'
  const reference = catalogForPage(page)
  const editing = page === 'ficha'
  const heroesVisible = page === 'herois'
  const gmView = page === 'gm' ? page : undefined
  const gmLibrary = legacyGmGuide ? undefined : gmLibraryRoute(page)
  const gmReference = !!gmLibrary
  const t = translate(language)
  const english = language === 'en'
  const guideName = gm ? t('Guia do Mestre', 'GM Guide') : t('Guia do Jogador', 'Player Guide')
  const aboutTitle = t('Sobre o Vagabond Codex', 'About Vagabond Codex')
  const title = gmView === 'gm' ? t('Mesa do Mestre', 'GM Table')
    : gmLibrary ? t('Referência do Mestre', 'GM Reference')
    : guide ? guideName : about ? aboutTitle : heroesVisible ? t('Heróis', 'Heroes') : reference ? t(...referenceLabels[reference]) : t('Ficha de Personagem', 'Character Sheet')
  const [draftRecord] = useState(characterRecord)
  const [loaded] = useState(() => loadDraft(draftRecord))
  const [draftIssue, setDraftIssue] = useState(loaded.issue)
  const preserveDraft = draftIssue === 'version' || draftIssue === 'unreadable'
  const [editor, dispatch] = useReducer(editCharacter, loaded.state, (state): Editor => ({ state: restoreSheetConditions(state), removed: [] }))
  const { state, removed, undo } = editor
  const rulesInput = editor.rulesInput ?? state
  const [mode, setMode] = useState<SheetMode>(() => state.tracking ? 'play' : 'create')
  useEffect(() => {
    if (editing && mode === 'play' && !localTable) prepareDeliveryDiagrams()
  }, [editing, mode])
  const [createBaseline, setCreateBaseline] = useState<Decisions>()
  const [confirmCreation, setConfirmCreation] = useState(false)
  const [creationSaveError, setCreationSaveError] = useState(false)
  const [saved, setSaved] = useState(true)
  const [cloudOpen, setCloudOpen] = useState(() => requestedPage === 'gm' && new URLSearchParams(location.search).get('cloud') === '1')
  const [accountDialog, setAccountDialog] = useState(() => new URLSearchParams(location.search).get('cloud') === '1' && requestedPage !== 'gm')
  const [menuOpen, setMenuOpen] = useState(false)
  const [filesOpen, setFilesOpen] = useState(false)
  const [sheetSaveSlot, setSheetSaveSlot] = useState<HTMLSpanElement | null>(null)
  const [playSaveRequest, setPlaySaveRequest] = useState(0)
  const gmWorkspace = useRef<GmWorkspaceHandle>(null)
  const openCampaign = useCallback((campaign: CampaignConnection) => {
    setCloudCampaign(campaign)
    setCloudOpen(false)
    navigateTo(routePath('gm'))
  }, [])
  const leaveCampaign = useCallback((keepDraft = false) => {
    if (keepDraft) gmWorkspace.current?.cachePendingDraft()
    setCloudCampaign(undefined)
  }, [])
  const [cloudHero, setCloudHero] = useState<CloudHero>()
  // Keep the latest receipt and any pending operation with the originating sheet, even across navigation.
  const rolls = useMemo(() => new Map<string | undefined, SheetRoll>(), [cloudAccount])
  const rollOwner = cloudHero?.owner === cloudAccount ? cloudHero?.record.id : undefined
  const sheetRoll = useMemo<SheetRoll>(() => rolls.get(rollOwner) ?? {}, [rolls, rollOwner])
  useLayoutEffect(() => { rolls.set(rollOwner, sheetRoll) }, [rolls, rollOwner, sheetRoll])
  const [localPortrait, setLocalPortrait] = useState(readLocalPortrait)
  const [portraitEditorId, setPortraitEditorId] = useState<string>()
  const [resetOpen, setResetOpen] = useState(false)
  const [resetError, setResetError] = useState(false)
  const [downloadError, setDownloadError] = useState<SheetFormat | 'size'>()
  const [importNotice, setImportNotice] = useState(false)
  const [calculatorOpen, setCalculatorOpen] = useState(false)
  const [equipmentCast, setEquipmentCast] = useState<ItemCastingSource['target'] & { index?: number }>()
  const [captureTarget, setCaptureTarget] = useState<ItemCastingSource['target']>()
  const [calculatorRequest, setCalculatorRequest] = useState<{ spellId: string; activation?: 'glyph' | 'imbue' | 'snareroot' }>()
  const narrowSheet = useMediaQuery('(max-width: 49rem)')
  const compactViewport = useMediaQuery(gmCompactQuery)
  const narrowMasthead = useMediaQuery(`(width < ${cloudAccount || deskAccess ? 58 : 46}rem)`)
  const compactMasthead = narrowMasthead || compactViewport
  useEffect(() => { if (!compactMasthead) setMenuOpen(false) }, [compactMasthead])
  useEffect(() => { if (!cloudAccount) setMenuOpen(false) }, [cloudAccount])
  const compactSheetHeader = useMediaQuery('(max-width: 44rem), (max-width: 70rem) and (pointer: coarse)')
  const resetViewport = useDialogViewport(compactViewport && resetOpen)
  const baseCreation = useMemo(() => mode === 'create' && rulesInput.progress?.advances?.length
    ? deriveCharacter({ ...rulesInput, progress: { ...rulesInput.progress, advances: undefined } }) : undefined, [mode, rulesInput])
  const awaitingBase = !state.tracking && !createBaseline && baseCreation?.ready === false
  const sheet = useMemo(() => awaitingBase && baseCreation ? baseCreation : deriveCharacter(rulesInput), [awaitingBase, baseCreation, rulesInput])
  const calculatorBlocker = castingEquipmentWarning(sheet.gear, t)
  const itemSource = equipmentCast && itemCastingSource(sheet, state.tracking, equipmentCast, equipmentCast.index)
  const captureLine = captureTarget && sheet.gear.lines.find(({ key, carried }) => key === captureTarget.item && captureTarget.copy <= carried)
  const captureKind = captureLine && storedCastingKind(captureLine.item)
  const capturedInstance = captureTarget && state.tracking?.equipmentState?.find(({ item, copy }) => item === captureTarget.item && copy === captureTarget.copy)
  const calculatorActive = calculatorOpen && (captureKind || (equipmentCast ? !!itemSource : !calculatorBlocker))
  const captureActive = !!captureKind
  useEffect(() => { if (calculatorBlocker && !itemSource && !captureActive) setCalculatorOpen(false) }, [calculatorBlocker, !!itemSource, captureActive])
  const backupReady = canBackUpCharacter(sheet, state)
  const creation = baseCreation ?? sheet
  const latestEditor = useRef({ state, cloudHero, createBaseline })
  latestEditor.current = { state, cloudHero, createBaseline }
  // Following an external bookmark can unload the document before the
  // account listener runs. Preserve an unfinished edit without publishing it.
  useEffect(() => {
    if (!cloudHero || !createBaseline) return
    const rememberEdit = () => {
      const { state: editing, cloudHero: hero, createBaseline: baseline } = latestEditor.current
      if (hero && baseline && editing !== baseline) storeCloudHeroDraft(hero, editing, baseline)
    }
    window.addEventListener('pagehide', rememberEdit)
    return () => window.removeEventListener('pagehide', rememberEdit)
  }, [cloudHero, createBaseline])
  const lastDraft = useRef(state)
  useEffect(() => {
    if (createBaseline) return
    if (lastDraft.current === state) return
    lastDraft.current = state
    const saved = !preserveDraft && (cloudHero ? storeCloudHeroDraft(cloudHero, state) : writeDraft(state, draftRecord))
    setSaved(saved)
    if (saved) setDraftIssue(undefined)
  }, [cloudHero, createBaseline, preserveDraft, state, draftRecord])
  useEffect(() => {
    const navigate = () => {
      const next = currentPage()
      if (next !== 'ficha') {
        setCalculatorOpen(false)
        setFilesOpen(false)
        setPortraitEditorId(undefined)
        dispatch('dismiss-removal-notice')
      }
      setMenuOpen(false)
      setPage(next)
    }
    return subscribeRoute(navigate)
  }, [])
  useEffect(() => {
    if (access?.gm === false && restricted) navigateTo(routePath(legacyGmGuide ? 'guia' : 'ficha'), true)
    if (access && !cloudAccount && requestedPage === 'herois') {
      navigateTo(routePath('ficha'), true)
    }
  }, [access, cloudAccount, legacyGmGuide, requestedPage, restricted])
  useEffect(() => {
    if (guide) setGuideVisited(true)
    if (editing) setSheetVisited(true)
    if (gmView) setGmDeskVisited(true)
    if (gmReference) setGmLibraryVisited(true)
    if (!deskAccess) setGmDeskVisited(false)
    if (!gm) setGmLibraryVisited(false)
  }, [gm, deskAccess, editing, gmView, gmReference, guide])
  useEffect(() => {
    document.documentElement.lang = english ? 'en' : 'pt-BR'
    if (localTable && location.search) {
      const url = new URL(location.href)
      if (url.searchParams.has('lang') && url.searchParams.get('lang') !== language) {
        url.searchParams.set('lang', language)
        history.replaceState(history.state, '', url)
      }
    }
    try { sessionStorage.setItem('vagabond-language', english ? 'en' : 'pt') } catch { /* Tab storage can be disabled. */ }
    document.title = `Vagabond Codex · ${title}`
  }, [english, language, title])
  useEffect(() => {
    if (previousView.current === page) return
    previousView.current = page
    if (gmLibraryRoute(page) && !legacyGmGuide) return
    const id = legacyGmGuide ? 'guia' : page
    const arrive = (main: HTMLElement) => {
      main.focus({ preventScroll: true })
      const target = document.getElementById(routeName())
      if (target && target !== main) target.scrollIntoView()
      else window.scrollTo(0, 0)
    }
    const main = document.getElementById(id)
    if (main) return arrive(main)
    // A cold route can still be loading when the navigation drawer closes.
    const observer = new MutationObserver(() => {
      const destination = document.getElementById(id)
      if (!destination) return
      observer.disconnect()
      if (document.activeElement === document.body || document.activeElement?.matches('.masthead-toggle')) {
        arrive(destination)
      }
    })
    observer.observe(document.getElementById('root')!, { childList: true })
    return () => observer.disconnect()
  }, [page, legacyGmGuide])
  const props = { state, sheet: mode === 'create' ? creation : sheet, change: (patch: Partial<Decisions>) => dispatch({ patch }) }
  const canPlay = sheet.ready || state.tracking !== undefined
  const creationChanged = () => createBaseline !== undefined && JSON.stringify(createBaseline) !== JSON.stringify(state)
  const current = currentResources(sheet, state.tracking)
  const enterPlay = (sync = false) => {
    if (sync && cloudAccount) setPlaySaveRequest((request) => request + 1)
    setCreateBaseline(undefined)
    setConfirmCreation(false)
    setMode('play')
    setCalculatorOpen(false)
  }
  const switchMode = (next: SheetMode) => {
    if (next === mode) return
    if (next === 'create') {
      setCreateBaseline(state)
      setMode('create')
      setCalculatorOpen(false)
      return
    }
    if (!canPlay) return
    if (createBaseline) {
      if (creationChanged()) {
        setCreationSaveError(false)
        setConfirmCreation(true)
      } else enterPlay(true)
      return
    }
    if (!state.tracking) dispatch({ patch: { tracking: {
      hp: current.hp ?? undefined, mana: current.mana ?? undefined, luck: current.luck ?? undefined,
    } } })
    enterPlay(true)
  }
  const saveCreation = () => {
    if (!backupReady) return
    const updated = { ...state, tracking: { ...state.tracking,
      hp: current.hp ?? undefined, mana: current.mana ?? undefined, luck: current.luck ?? undefined,
    } }
    if (!(cloudHero ? storeCloudHeroDraft(cloudHero, updated) : writeDraft(updated, draftRecord))) {
      setCreationSaveError(true)
      return
    }
    lastDraft.current = updated
    dispatch({ import: updated })
    setSaved(true)
    enterPlay(true)
  }
  const discardCreation = () => {
    if (!createBaseline) return
    let restored = createBaseline
    if (cloudHero) {
      const remote = cloudHero.record.estado
      if (JSON.stringify(remote) === JSON.stringify(restored)) {
        restored = remote
        removeCloudHeroDraft(cloudHero)
      } else storeCloudHeroDraft(cloudHero, restored)
    }
    dispatch({ import: restored })
    lastDraft.current = restored
    enterPlay()
  }
  const hasMagic = sheet.spells.length > 0 || (sheet.heroClass?.id === 'wizard' && sheet.level >= 10)
  const openCalculator = (spellId?: string, activation?: 'glyph' | 'imbue' | 'snareroot') => {
    if (calculatorBlocker && !activation) return
    setEquipmentCast(undefined)
    setCaptureTarget(undefined)
    setCalculatorRequest(spellId ? { spellId, activation } : undefined)
    setCalculatorOpen(true)
  }
  const showCloudHero = useCallback((hero: CloudHero, value: Decisions, editingBaseline?: Decisions) => {
    lastDraft.current = value
    setCloudHero(hero)
    dispatch({ import: value })
    setCreateBaseline(editingBaseline)
    setDraftIssue(undefined)
    setSaved(true)
    setImportNotice(false)
    setMode(value.tracking && !editingBaseline && canBackUpCharacter(deriveCharacter(value), value) ? 'play' : 'create')
    setCalculatorOpen(false)
  }, [])
  const leaveCloudHero = useCallback((keepDraft = false) => {
    const { state: editing, cloudHero: hero, createBaseline: baseline } = latestEditor.current
    if (keepDraft && hero && (baseline ? baseline !== editing : JSON.stringify(hero.record.estado) !== JSON.stringify(editing))) {
      storeCloudHeroDraft(hero, editing, baseline)
    }
    const guest = loadDraft(draftRecord)
    setCloudHero(undefined)
    lastDraft.current = guest.state
    dispatch({ import: guest.state })
    setCreateBaseline(undefined)
    setDraftIssue(guest.issue)
    setSaved(true)
    setImportNotice(false)
    setMode(guest.state.tracking ? 'play' : 'create')
    setCalculatorOpen(false)
  }, [draftRecord])
  const saveCloudHero = (hero: CloudHero, snapshot: Decisions) => {
    setCloudHero((current) => current?.owner === hero.owner && current.record.id === hero.record.id
      ? { ...hero, record: { ...hero.record, portraitVersion: current.record.portraitVersion } } : hero)
    const { state: editing, createBaseline: baseline } = latestEditor.current
    if (snapshot === editing) removeCloudHeroDraft(hero)
    else storeCloudHeroDraft(hero, editing, baseline)
  }
  const updatePortrait = (id: string, version: string | null, owner: string) => {
    setCloudHero((current) => current?.owner === owner && current.record.id === id
      ? { ...current, record: { ...current.record, portraitVersion: version } } : current)
  }
  const saveLocalPortrait = (portrait: PortraitDraft | null) => {
    if (!writeLocalPortrait(portrait)) return false
    setLocalPortrait(portrait ?? undefined)
    return true
  }
  const importCharacter = ({ state: imported, character }: ImportedCharacter) => {
    if (!writeDraft(imported, draftRecord)) return false
    saveLocalPortrait(null)
    setCloudHero(undefined)
    lastDraft.current = imported
    dispatch({ import: imported })
    setCreateBaseline(undefined)
    setMode(imported.tracking && canBackUpCharacter(character, imported) ? 'play' : 'create')
    setSaved(true)
    setDraftIssue(undefined)
    setDownloadError(undefined)
    setImportNotice(true)
    setFilesOpen(false)
    return true
  }
  const resetCharacter = () => {
    if (cloudHero) {
      leaveCloudHero()
      setFilesOpen(false)
      setResetOpen(false)
      return
    }
    if (!writeDraft(initialDraft, draftRecord)) {
      setResetError(true)
      return
    }
    saveLocalPortrait(null)
    lastDraft.current = initialDraft
    dispatch('reset')
    setCreateBaseline(undefined)
    setSaved(true)
    setDraftIssue(undefined)
    setMode('create')
    setDownloadError(undefined)
    setImportNotice(false)
    setFilesOpen(false)
    setResetOpen(false)
  }
  const selectClass = (id: string) => {
    if (id === state.heroClass) return
    dispatch({ patch: { heroClass: id } })
  }
  const undoChanges = () => {
    if (!undo) return
    const field = undo.heroClass !== state.heroClass ? 'heroClass' : undo.ancestry !== state.ancestry ? 'ancestry' : null
    dispatch('undo')
    if (field && mode === 'create') requestAnimationFrame(() => { focusIssue({ area: 'identidade', field }) })
    else document.getElementById('ficha')?.focus({ preventScroll: true })
  }
  // Spells come before abilities: some abilities depend on known spells, so the player meets them in that order.
  const areaOrder: Issue['area'][] = ['identidade', 'atributos', 'treinos', 'magia', 'habilidades', 'alquimia', 'equipamento', 'progressao']
  const byArea = (a: Issue, b: Issue) => areaOrder.indexOf(a.area) - areaOrder.indexOf(b.area)
  const errors = sheet.issues.filter(({ severity }) => severity === 'error').sort(byArea)
  const pending = sheet.issues.filter((issue, index) => issue.severity === 'pending' && sheet.issues.findIndex(
    ({ area, severity }) => area === issue.area && severity === 'pending',
  ) === index).sort(byArea)
  const errorCount = errors.length
  const pendingCount = pending.length
  const progress = sheet.ready ? t('Ficha completa', 'Sheet complete') : [
    pendingCount && `${pendingCount} ${pendingCount === 1 ? t('seção a concluir', 'section to complete') : t('seções a concluir', 'sections to complete')}`,
    errorCount && `${errorCount} ${errorCount === 1 ? t('erro', 'error') : t('erros', 'errors')}`,
  ].filter(Boolean).join(' · ')
  const pendingLink = (issue: Issue) => {
    if (issue.severity === 'pending') {
      if (statIds.some((id) => id === issue.field)) return t('Distribua os atributos.', 'Assign the stat values.')
      if (issue.field.startsWith('spell-') && issue.field !== 'spell-overlap') return t('Escolher feitiços', 'Choose spells')
      if (issue.area === 'alquimia') return t('Escolha as fórmulas restantes.', 'Finish choosing formulas.')
    }
    return english ? englishIssue(issue) : issue.text
  }
  const issueLinks = [...errors, ...pending].map((issue) => ({ ...issue, text: pendingLink(issue) }))
  const openReset = state === initialDraft && !preserveDraft ? undefined : () => {
    setResetError(false)
    setResetOpen(true)
  }
  const accountLabel = cloudAccount ? t('Sair da conta', 'Sign out') : t('Entrar na conta', 'Sign in')
  const AccountIcon = cloudAccount ? LogOut : LogIn
  const campaignLabel = t('Campanhas na nuvem', 'Cloud campaigns')
  const resetLabel = t('Resetar ficha', 'Reset sheet')
  const filesLabel = t('Arquivos da ficha', 'Sheet files')
  const portraitName = state.name.trim() || t('Novo Personagem', 'New Character')
  const portraitHero = cloudHero ? { ...cloudHero.record, name: portraitName } : { id: 'local-draft', name: portraitName, deletedAt: null }
  const localSource = cloudHero ? undefined : localPortrait?.preview
  const hasPortrait = !!(cloudHero?.record.portraitVersion || localSource)
  const portraitForm = mode === 'play' ? activeDruidForm(sheet, state.tracking) : undefined
  const portraitStates = mode === 'play' && sheet.heroClass?.id === 'barbarian' && !portraitForm
    ? sheetConditionEffects(sheet, state.tracking).active : undefined
  const harpyInFlight = mode === 'play' && sheet.sprite.ancestry === 'harpy' &&
    (hasActiveHarpyFlight(sheet, state.tracking?.concentration) || sheet.gear.bootsInFlight)
  const portraitRage = portraitStates?.has('berserk') && !portraitStates.has('incapacitated')
  const portraitLabel = hasPortrait ? t('Editar retrato', 'Edit portrait') : t('Adicionar retrato', 'Add portrait')
  const editorSummary = mode === 'create' && <EditorSummary sheet={sheet} tracking={state.tracking} compact={narrowSheet}
    progress={progress} issues={issueLinks}>
    <Resources sheet={sheet} tracking={state.tracking} />
    <Combat state={state} sheet={sheet} />
  </EditorSummary>
  return <LanguageContext.Provider value={language}>
    <a className="skip-link" href={gmLibrary ? gmLibraryHref(gmLibrary.category) : routePath(page)}>{t('Ir para o conteúdo', 'Skip to content')}</a>
    <SiteHeader compact={compactMasthead} open={menuOpen} onOpenChange={setMenuOpen}
      sheetActive={editing} deskAccess={deskAccess} deskActive={!!gmView} setLanguage={setLanguage}
      links={<>
          {cloudAccount && <a href={routePath('herois')} aria-current={heroesVisible ? 'page' : undefined}>
            <UsersRound size={16} aria-hidden="true" />{t('Heróis', 'Heroes')}
          </a>}
      </>}
      libraryActive={guide || !!reference || gmReference || about}
      library={<>
          <a href={routePath('guia')} aria-current={guide ? 'page' : undefined}><LibraryBig size={16} aria-hidden="true" />{guideName}</a>
          <a href={routePath(reference ? page : referencePages.spells)} aria-current={reference ? 'page' : undefined}><Bookmark size={16} aria-hidden="true" />{t('Referência', 'Reference')}</a>
          {gm && <>
            <a href={gmLibraryHref(gmLibrary?.category === 'tables' ? 'tables' : 'bestiary')}
              aria-current={gmLibrary && gmLibrary.category !== 'guide' ? 'page' : undefined}><Bookmark size={16} aria-hidden="true" />{t('Referência do Mestre', 'GM Reference')}</a>
          </>}
          <a href={routePath('sobre')} aria-current={about ? 'page' : undefined}><Info size={16} aria-hidden="true" />{t('Sobre', 'About')}</a>
      </>}
      account={<>
          {(gmView || heroesVisible) && cloudAccount && <button className="button header-cloud" type="button"
            aria-label={campaignLabel} title={campaignLabel} aria-haspopup="dialog" onClick={(event) => {
              if (compactMasthead) event.currentTarget.focus({ preventScroll: true })
              setCloudOpen(true)
            }}>
            <Cloud size={17} aria-hidden="true" /><span>{campaignLabel}</span>
          </button>}
          {localTable ? <span className="quiet">{t('Mesa local', 'Local table')}</span> :
          <button className="button header-cloud" type="button" aria-label={accountLabel} title={accountLabel} aria-haspopup="dialog" onClick={(event) => {
            if (compactMasthead) event.currentTarget.focus({ preventScroll: true })
            setAccountDialog(true)
          }}>
            <AccountIcon size={17} aria-hidden="true" /><span>{accountLabel}</span>
          </button>}
      </>} />
    {!localTable && <Suspense fallback={null}><CloudLibrary campaignsOpen={cloudOpen && (!!gmView || heroesVisible)} heroesVisible={heroesVisible} sheetVisible={editing}
      onClose={() => setCloudOpen(false)} accountDialog={accountDialog} closeAccountDialog={() => setAccountDialog(false)}
      onSessionChange={setAccess} sheetSaveSlot={mode === 'play' ? sheetSaveSlot : null} playSaveRequest={playSaveRequest} renderHero={(hero) => <ViewHeroSheet state={hero.estado} />}
      portraitSheet={props} editingSheetPortrait={editing && !!portraitEditorId && portraitEditorId === cloudHero?.record.id}
      onCloseSheetPortrait={() => setPortraitEditorId(undefined)} onPortraitChange={updatePortrait}
      localPortrait={localPortrait}
      campaign={activeCampaign} onOpenCampaign={openCampaign} onLeaveCampaign={leaveCampaign}
      active={cloudHero} state={state} saveReady={backupReady && Boolean(state.name.trim())} canCopyDraft={!createBaseline}
      onOpenHero={showCloudHero} onLeaveHero={leaveCloudHero} onSaveHero={saveCloudHero} /></Suspense>}
    {editing && !cloudHero && portraitEditorId === portraitHero.id && <Suspense fallback={null}>
      <HeroPortraitEditor editor={props} hero={portraitHero} close={() => setPortraitEditorId(undefined)}
        target={{ kind: 'local', portrait: localPortrait, onSave: saveLocalPortrait }} />
    </Suspense>}
    {(guide || guideVisited) && (gm ? <Suspense fallback={null}>
      <GmGuide hidden={!guide} entry={legacyGmGuide ? requestedLibrary?.entry : undefined} />
    </Suspense> : <PlayerGuide hidden={!guide} />)}
    {reference && <Suspense fallback={null}><RulesReference catalog={reference} gender={state.gender} /></Suspense>}
    {about && <About title={aboutTitle} />}
    {deskAccess && (gmView || gmDeskVisited) && <Suspense fallback={<p role="status" className="library-page">{t('Carregando a mesa…', 'Loading the GM table…')}</p>}>
      <GmWorkspace ref={gmWorkspace} key={activeCampaign?.instance ?? 'local'} view={gmView} cloud={activeCampaign}
        account={gm || activeCampaign ? cloudAccount : undefined} onReopenCloud={openCampaign}
        renderHeroSheet={(hero) => <ViewHeroSheet state={hero.estado} />} />
    </Suspense>}
    {gm && (gmLibrary || gmLibraryVisited) && <Suspense fallback={<p role="status" className="library-page">{t('Carregando a consulta…', 'Loading the reference…')}</p>}>
      <GmLibrary route={gmLibrary} />
    </Suspense>}
    {(sheetVisited || editing) && !heroesVisible && <main className="character-sheet" data-view={mode} id="ficha" hidden={!editing} tabIndex={-1}>
        <CharacterHeader {...props} sheet={sheet} mode={mode} canPlay={canPlay} switchMode={switchMode} hasAccount={!!cloudAccount} saveSlot={setSheetSaveSlot}
          compactSaveAndPlay={compactSheetHeader && mode === 'create' && backupReady && creationChanged()}
          filesButton={<Button type="button" className="sheet-files-trigger" variant="text" aria-haspopup="dialog" aria-label={filesLabel}
            onClick={() => setFilesOpen(true)} startIcon={<FolderOpen size={17} aria-hidden="true" />}>
            <span className="sheet-files-label">{filesLabel}</span>
            <span className="sheet-files-label-short">{t('Arquivos', 'Files')}</span>
          </Button>}
          portrait={<div className="character-portrait-display">
            <FormChange form={portraitForm?.id}>
              {hasPortrait && !portraitForm && !portraitRage ? <HeroPortrait hero={portraitHero} source={localSource} /> :
                <SheetSprite form={portraitForm?.id} rage={portraitRage} imbuements={sheetHandMagic(sheet,rulesInput)}
                  portrait={harpyInFlight ? { ...sheet.sprite, airborne: true } : sheet.sprite} blank={state === initialDraft} />}
            </FormChange>
            <HelperText text={portraitLabel}>
              <button type="button" className="character-portrait-button" aria-label={portraitLabel} aria-haspopup="dialog"
                onClick={() => setPortraitEditorId(portraitHero.id)}>
                <span className="character-portrait-edit"><ImagePlus size={14} aria-hidden="true" /></span>
              </button>
            </HelperText>
          </div>}
          progressActions={editing && <PlayProgress state={state} sheet={sheet}
            onSetCreationLevel={mode === 'create' ? (creationLevel) => dispatch({ creationLevel }) : undefined}
            onXp={(xp, session, apply) => dispatch({ xp, session, apply })} onAdvance={(level, choices) => dispatch({ advance: { level, choices } })} />} />
        {mode === 'play' && !sheet.ready && <p className="quiet export-pending">
          {backupReady ? t('Você pode salvar uma cópia JSON agora. Ajuste a carga para exportar PDF ou Markdown.',
            'You can save a JSON backup now. Adjust the load to export PDF or Markdown.')
            : t('Conclua a ficha em Editar para exportar.', 'Complete the sheet in Edit to export it.')}
        </p>}
        {importNotice && <Toast severity="success" onDismiss={() => setImportNotice(false)}>
          {t('Ficha importada e salva neste navegador.', 'Character imported and saved in this browser.')}
        </Toast>}
        {removed.length > 0 && <Toast key={editor.removalNoticeVersion}
          onDismiss={() => dispatch('dismiss-removal-notice')}
          action={<Button size="small" onClick={undoChanges}>{t('Desfazer', 'Undo')}</Button>}>
          {t('Escolhas retiradas após a alteração', 'Choices removed after the change') + ' · ' + removed.map((entry) => t(entry.pt, entry.en)).join(', ') + '.'}
        </Toast>}
        {draftIssue && <Toast severity="warning">
          {preserveDraft ? t('Há um rascunho incompatível ou ilegível neste navegador. Ele será preservado até você confirmar uma importação ou usar Resetar ficha.',
            'This browser has an incompatible or unreadable draft. It will be kept until you confirm an import or use Reset sheet.')
            : t('O armazenamento local está indisponível neste navegador.', 'Local storage is unavailable in this browser.')}
        </Toast>}
        {!saved && state !== initialDraft && !draftIssue && <Toast severity="warning" role="status">
          {!cloudHero && draftRecord.conflict
            ? t('Outra janela alterou a ficha. Exporte suas mudanças antes de recarregar.', 'Another window changed the sheet. Export your changes before reloading.')
            : t('O rascunho não pôde ser salvo neste navegador.', 'The draft could not be saved in this browser.')}
        </Toast>}
        {downloadError && <Toast severity="error" onDismiss={() => setDownloadError(undefined)}>{downloadError === 'pdf'
          ? t('Não foi possível gerar o PDF. Tente novamente.', 'Could not generate the PDF. Try again.')
          : downloadError === 'size' ? t('A cópia passa de 1 MB. Reduza as anotações ou remova registros dispensáveis.',
            'The backup exceeds 1 MB. Shorten notes or remove records you no longer need.')
            : t('O navegador não conseguiu baixar a ficha. Tente novamente.', 'The browser could not download the sheet. Try again.')}</Toast>}
        {mode === 'create' ? <div className="editor-grid" data-editing={state.tracking ? 'established' : 'new'}
          data-current-area={(issueLinks.find(({ severity }) => severity === 'error') ?? issueLinks[0])?.area}>
          {narrowSheet && editorSummary}
          <div className="editor-column" data-layout={narrowSheet ? 'mobile' : undefined}>
            <Identity {...props} sheet={sheet} selectClass={selectClass} />
            <Attributes {...props} />
            <Training {...props} />
            <Magic {...props} knownSheet={sheet} />
            <Abilities {...props} knownSheet={sheet} />
            <CreateProgress state={state} sheet={sheet} awaitingBase={awaitingBase}
              change={(progress) => props.change({ progress })} />
            <Alchemy {...props} />
            <Gear {...props} sheet={sheet} />
          </div>
          {!narrowSheet && editorSummary}
        </div> : editing && <>
          <PlayBoard {...props} hasMagic={hasMagic} openCalculator={openCalculator} captureItem={(target) => {
            setEquipmentCast(undefined)
            setCaptureTarget(target)
            setCalculatorRequest({ spellId: '' })
            setCalculatorOpen(true)
          }} castItem={(source) => {
            setCaptureTarget(undefined)
            setEquipmentCast({ ...source.target, index: source.castingIndex })
            setCalculatorRequest({ spellId: source.spellId })
            setCalculatorOpen(true)
          }} calculatorBlocker={calculatorBlocker} enableTransfiguration />
          {(hasMagic || itemSource || captureKind) && <SpellDeliveryCalculator itemSource={itemSource}
              capture={captureKind && captureTarget ? { target: captureTarget, kind: captureKind,
                limit: captureKind === 'ring' ? Math.min(5, 10 - (capturedInstance?.castings?.reduce((sum, { cost }) => sum + cost, 0) ?? 0))
                  : captureKind === 'scroll' ? 100 : current.maxMana ?? 0,
                onStore: (casting: StoredCasting) => {
                  const existing = capturedInstance?.castings ?? []
                  if (captureKind === 'ring' ? casting.cost > 5 || existing.reduce((sum, { cost }) => sum + cost, 0) + casting.cost > 10 || existing.length >= 20
                    : existing.length > 0) return
                  const tracking = updateEquipmentState(state.tracking, captureTarget, { castings: [...existing, casting] })
                  props.change({ tracking })
                  setCalculatorOpen(false)
                  setCaptureTarget(undefined)
                },
              } : undefined} dialog={{ open: !!calculatorActive, onClose: () => setCalculatorOpen(false) }}
              sheet={sheet} requestedSpell={calculatorRequest} currentMana={current.mana} maximumMana={current.maxMana}
              currentHp={current.hp} castMaxModifier={modifierTotal(state.tracking, 'cast-max')}
              conditionIds={[...sheetConditionEffects(sheet, state.tracking, activeDruidForm(sheet, state.tracking)).active]}
              account={cloudAccount} heroId={cloudHero?.owner === cloudAccount ? cloudHero?.record.id : undefined}
              concentration={state.tracking?.concentration} hex={state.tracking?.hex}
              tracking={state.tracking}
              hasSustainedRaise={state.tracking?.creatures?.raised?.some((group) => group.sustained)}
              onRecordCast={calculatorActive ? ({ cost, focus, hex, raised, beasts, localTarget, polymorph, supplemental, snarerootGlyph, triggeredGlyph, itemCharges, usedStored }) => {
                let previous = state.tracking
                let equipmentPatch: Partial<Decisions> = {}
                if (usedStored) {
                  const source = itemCastingSource(sheet, previous, usedStored, usedStored.index)
                  const line = sheet.gear.lines.find(({ key }) => key === usedStored.item)
                  if (!source?.fixed || !line) return
                  if (source.kind === 'scroll') {
                    const removal = planInventoryChange(state, sheet, { id: line.item.id, quantity: line.quantity - 1, carried: line.carried - 1, removeCopy: usedStored.copy })
                    if (removal.error) return
                    equipmentPatch = removal.patch
                    previous = removal.patch.tracking
                  } else if (source.kind === 'ring' || source.kind === 'reserve') {
                    const record = previous?.equipmentState?.find(({ item, copy }) => item === usedStored.item && copy === usedStored.copy)
                    previous = updateEquipmentState(previous, usedStored, { castings: record?.castings?.filter((_, index) => index !== usedStored.index) })
                  }
                }
                if (itemCharges) {
                  const fresh = itemCastingSource(sheet, previous, itemCharges)
                  if (!fresh || fresh.charges === undefined || fresh.charges < itemCharges.cost || itemCharges.cost < 1) return
                  const record = previous?.equipmentState?.find(({ item, copy }) => item === itemCharges.item && copy === itemCharges.copy)
                  previous = updateEquipmentState(previous, itemCharges, { resources: { ...record?.resources, charges: fresh.charges - itemCharges.cost } })
                }
                const prior = triggeredGlyph?.snareroot ? { ...previous, snarerootGlyph: undefined }
                  : triggeredGlyph ? trackConcentration(previous, (previous?.concentration ?? []).filter((id) => id !== triggeredGlyph.spellId)) : previous
                const tracking = focus ? trackConcentration(prior, focus.active, {
                  ...focus, imbueTarget: focus.delivery === 'imbue' ? state.tracking?.concentrationImbueTargets?.[focus.spellId] : undefined,
                }) : polymorph && prior?.concentration?.includes('polymorph')
                  ? trackConcentration(prior, prior.concentration.filter((id) => id !== 'polymorph')) : prior
                const paidStudy = supplemental && spendStudiedDie(tracking)
                if (usedStored || itemCharges || cost || focus || hex || raised || beasts || localTarget || polymorph || paidStudy || snarerootGlyph || triggeredGlyph) props.change({ ...equipmentPatch, tracking: { ...tracking,
                  ...(snarerootGlyph && { snarerootGlyph }),
                  ...(paidStudy && { counters: paidStudy.counters, lastSupplementalCast: supplemental }),
                  ...(polymorph && { wildShape: polymorph.form, polymorphEffect: {
                    upcast: polymorph.upcast, duration: polymorph.duration, skill: polymorph.skill,
                  } }),
                  ...(localTarget && { localSpellEffects: { ...tracking?.localSpellEffects, [localTarget.id]: {
                    target: localTarget.target, speedFeet: localTarget.speedFeet, minute: localTarget.minute,
                    relicPowers: localTarget.relicPowers, relicMana: localTarget.relicMana, additionalItems: localTarget.additionalItems, viaItem: localTarget.viaItem,
                    ...(focus && { sustained: true }),
                  } } }),
                  ...(hex && { hex }),
                  ...(raised && { creatures: recordRaisedGroup(tracking?.creatures, raised) }),
                  ...(beasts && { creatures: recordRaisedGroup(tracking?.creatures, beasts, 'beasts') }),
                  ...(cost?.mana && current.mana != null && { mana: current.mana - cost.mana }),
                  ...(cost?.hp && current.hp != null && tapResourcePatch(current.hp, state.tracking, cost.hp)),
                } })
                setCalculatorOpen(false)
              } : undefined}
              onManaChange={calculatorActive ? (mana) => props.change({ tracking: { ...state.tracking, mana } }) : undefined} />}
        </>}
    </main>}
    {editing && state.tracking && <CardDrawer decks={carriedCardDecks(props.sheet.gear.inventoryLines)}
      saved={state.tracking.cardDecks} alongsideDice={mode === 'play'} onChange={(key, pile) => {
        props.change({ tracking: { ...state.tracking, cardDecks: { ...state.tracking?.cardDecks, [key]: pile } } })
        setCreateBaseline((baseline) => baseline && ({
          ...baseline, tracking: { ...baseline.tracking, cardDecks: { ...baseline.tracking?.cardDecks, [key]: pile } },
        }))
      }} />}
    {((editing && mode === 'play') || gmView || gmLibrary) && <QuickDiceRoller key={JSON.stringify([cloudAccount,editing,cloudHero?.record.id])} account={cloudAccount} sheetRoll={editing ? sheetRoll : undefined}
      heroId={editing && cloudHero && cloudHero.owner === cloudAccount ? cloudHero.record.id : undefined} />}
    <PlayDialog title={t('Salvar alterações?', 'Save changes?')} open={confirmCreation} onClose={() => setConfirmCreation(false)}
      className="creation-confirm-dialog" focusClose={false} describedBy="creation-confirm-description"
      footer={<>
        <Button autoFocus variant={backupReady ? 'outlined' : 'contained'} onClick={() => setConfirmCreation(false)}>
          {t('Continuar editando', 'Keep editing')}
        </Button>
        <Button variant="contained" disabled={!backupReady} onClick={saveCreation}>{t('Salvar e jogar', 'Save and play')}</Button>
        <Button color="error" onClick={discardCreation}>{t('Descartar alterações', 'Discard changes')}</Button>
      </>}>
      <div id="creation-confirm-description">
        {backupReady ? <p>{t('Salve as alterações antes de voltar a jogar ou descarte-as para retomar a ficha salva.',
          'Save your changes before returning to play, or discard them to resume with the saved sheet.')}</p>
          : <Alert severity="warning" role="note">
            <strong>{t('A ficha ainda não pode ser salva', 'The sheet cannot be saved yet')}</strong>
            <div>{t('Continue editando e resolva as pendências no Resumo da Ficha. Se descartar as alterações, você voltará à versão salva.',
              'Keep editing and resolve the remaining issues in the Sheet Summary. Discarding changes returns you to the saved version.')}</div>
          </Alert>}
      </div>
      {creationSaveError && <Toast severity="error" onDismiss={() => setCreationSaveError(false)}>{t('Não foi possível salvar neste navegador. Tente novamente.',
        'Could not save in this browser. Try again.')}</Toast>}
    </PlayDialog>
    {editing && <PlayDialog title={filesLabel} open={filesOpen} onClose={() => setFilesOpen(false)} className="sheet-files-dialog">
      <div className="sheet-files-actions">
        <ImportBackup replace={state !== initialDraft || preserveDraft} onImport={importCharacter} />
        <ExportActions ready={sheet.ready} backupReady={backupReady} onExport={async (format) => {
          setDownloadError(undefined)
          try {
            const { downloadSheet } = await import('./export/sheet')
            await downloadSheet(state, english, format)
          }
          catch (error) { setDownloadError(error instanceof BackupSizeError ? 'size' : format) }
          finally { setFilesOpen(false) }
        }} />
        {openReset && <div className="sheet-files-reset">
          <Button type="button" color="error" aria-haspopup="dialog" onClick={openReset}
            startIcon={<RotateCcw size={17} aria-hidden="true" />}>{resetLabel}</Button>
        </div>}
      </div>
    </PlayDialog>}
    <Dialog open={resetOpen} onClose={() => setResetOpen(false)} aria-labelledby="reset-draft-title" aria-describedby="reset-draft-description"
      style={resetViewport} className={compactViewport ? 'play-dialog' : undefined} data-compact={compactViewport || undefined}
      onTransitionExited={() => {
        if (state === initialDraft) requestAnimationFrame(() => { focusIssue({ area: 'identidade', field: 'ancestry' }) })
      }}>
      <DialogTitle id="reset-draft-title">{t('Apagar a Ficha?', 'Clear The Character Sheet?')}</DialogTitle>
      <DialogContent>
        <p id="reset-draft-description">{t('A ficha salva será apagada deste navegador. Você voltará a uma ficha em branco.',
          'The saved sheet will be cleared from this browser. You will return to a blank sheet.')}</p>
        {resetError && <Toast severity="error" onDismiss={() => setResetError(false)}>{t('Não foi possível apagar a ficha salva neste navegador. Tente novamente.',
          'Could not clear the sheet saved in this browser. Try again.')}</Toast>}
      </DialogContent>
      <DialogActions>
        <Button autoFocus onClick={() => setResetOpen(false)}>{t('Cancelar', 'Cancel')}</Button>
        <Button color="error" onClick={resetCharacter}>{t('Apagar ficha', 'Clear sheet')}</Button>
      </DialogActions>
    </Dialog>
  </LanguageContext.Provider>
}
