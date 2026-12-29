import { Sprite } from '../art/Sprite'
import { Plate } from './Plate'
import { routeName, subscribeRoute } from '../navigation'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { creatureTypeMarker } from './identity-icons'
import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, Check, Lock, SlidersHorizontal, X } from 'lucide-react'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useDialogViewport } from './dialog-viewport'
import { gmCompactQuery } from './gm-compact'
import { alchemyItems, alchemyItemUse, spells } from '@vagabond/rulebook/magic'
import type { AlchemyKind } from '@vagabond/rulebook/magic'
import { englishSpells } from '@vagabond/rulebook/magic-en'
import { ancestries, classes, perks } from '@vagabond/rulebook/people'
import type { Perk } from '@vagabond/rulebook/people'
import { classHelp, describeAncestry, describeClass } from '@vagabond/rulebook/people-help'
import { characterName } from '@vagabond/rulebook/character-names'
import { creatureProfiles } from '@vagabond/rulebook/creature-profiles'
import { creatureDescriptions } from '@vagabond/rulebook/creature-descriptions'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { effectsOfSpell, spellEffects } from '@vagabond/rulebook/spell-effects'
import { money, skillIds, skills, statIds, stats } from '@vagabond/domain/choices'
import type { CharacterGender } from '@vagabond/domain/choices'
import { spellById } from '@vagabond/domain/abilities'
import { bestiaryLimits, eligibleBestiaryCreature } from '@vagabond/domain/player-creatures'
import { supportedLevel } from '@vagabond/domain/progress'
import { contains } from './controls'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { perkRequirementText } from './perk-text'
import { SpellDamage, SpellText } from './SpellText'
import { useSpellEffectLabels, useSpellMarkers } from './SpellIndicators'
import { ReferenceCategoryHeader } from './ReferenceCategoryHeader'
import { distanceText } from '@vagabond/domain/distance'
import { FormulaMetadata, alchemyDescription, alchemyKindName, FormulaText, useFormulaMarkers } from './FormulaText'
import { ancestryMarker, damageTypes, HomebrewIcon, RuleMarkers, spellbookPreviewMarker } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { ClassReference } from './ClassReference'
import { Complexity, useClassMarkers } from './ClassIndicators'
import { beastSize, beastStatText } from './BeastReference'
import { useBeastMarkers } from './BeastIndicators'
import { homebrewMarker, isSpellRequirement, PerkRequirements, usePerkPurposeMarkers } from './PerkIndicators'
import { AncestryReference } from './AdditionalReferences'
import { CreatureMeasures, CreatureReference, creatureType, creatureUses } from './CreatureReference'
import type { BestiaryUse } from './CreatureReference'
import { BookPages } from './BookPages'
import { matchesHomebrew, useHomebrewOptions } from './HomebrewFilter'
import { availableFilters, ReferenceFilter } from './reference-filters'
import { bestiaryUseForPage, referenceLabels, referencePages } from './reference-routes'
import type { ReferenceCatalog } from './reference-routes'

const defaultPerkFilters = { training: '', stat: '', spell: '' }
const defaultSpellFilters = { damage: '', effect: '' }
const defaultAlchemyFilters = { kind: '', maxPrice: '' }
const alchemyKinds = Object.keys(alchemyItemUse) as AlchemyKind[]
const alchemyPriceLimits = [5_000, 10_000, 50_000]
const requiredSpellIds = new Set(perks.flatMap(({ requires }) => requires.flatMap((rule) => rule.kind === 'spell' ? rule.any : [])))

const creatureRuleSearch = new Map(creatureProfiles.map(({ id, beast }) => {
  const rules = creatureActions[id]
  const words = beast ? [...beast.actions, ...beast.abilities].flatMap(({ pt, en }) => [pt, en])
    : [...rules?.actions ?? [], ...rules?.abilities ?? []].flatMap(({ pt, en }) => [pt.name, pt.text, en.name, en.text])
  return [id, words]
}))

function matchesPerkFilters({ requires }: Perk, filters: typeof defaultPerkFilters) {
  const { training, stat, spell } = filters
  const matchingTraining = !training || requires.some((rule) => rule.kind === 'training' && (training === 'required' || rule.any.includes(training)))
  const matchingStat = !stat || requires.some((rule) => {
    if (stat === 'required') return rule.kind === 'stat' || rule.kind === 'chosen-stat'
    return rule.kind === 'stat' && rule.stat === stat
  })
  const matchingSpell = !spell || requires.some((rule) => {
    if (spell === 'required') return isSpellRequirement(rule)
    if (spell === 'creates-object') return rule.kind === 'object-spell'
    if (rule.kind !== 'spell') return false
    return spell === 'any-known' ? rule.any.length === 0 : rule.any.includes(spell)
  })
  return matchingTraining && matchingStat && matchingSpell
}

function matchesSpellFilters(entry: (typeof spells)[number], filters: typeof defaultSpellFilters & { homebrew: string }) {
  const { damage, effect, homebrew } = filters
  return matchesHomebrew(entry, homebrew)
    && (!damage || (damage === 'none' ? entry.damageBase === null : entry.damageBase === damage))
    && (!effect || effectsOfSpell(entry.id).some((id) => effect === id))
}

function matchesAlchemyFilters(entry: (typeof alchemyItems)[number], filters: typeof defaultAlchemyFilters & { homebrew: string }) {
  const { kind, maxPrice, homebrew } = filters
  return matchesHomebrew(entry, homebrew) && (!kind || entry.kind === kind) && (!maxPrice || entry.price <= Number(maxPrice))
}

function matchesCreatureFilters(entry: (typeof creatureProfiles)[number], { homebrew, hitDice }: { homebrew: string; hitDice: string }) {
  return matchesHomebrew(entry, homebrew) && (!hitDice || entry.hd === Number(hitDice))
}

export function ReferenceCard({ illustration, title, preview, kind, markers = [], metadata, prerequisites, open, actionLabel, origin, catalog, select }: {
  illustration?: ReactNode; title: string; preview: string; kind: ReferenceCatalog;
  markers?: RuleMarker[]; metadata?: ReactNode; prerequisites?: ReactNode
  open: (markers: RuleMarker[]) => void; actionLabel?: string; origin?: RuleMarker
  /** Visual catalog identity when it differs from `kind` (for example, GM tables reuse the bestiary reader). */
  catalog?: string
  /** Choosing from the catalog inside the editor: an explicit action, the current choice, or why it is unavailable. */
  select?: { id: string; onSelect: () => void; selected?: boolean; unavailable?: ReactNode; inspected?: boolean; detailsId?: string }
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const markerId = useId()
  const categoryId = useId()
  const metadataId = useId()
  const prerequisitesId = useId()
  const action = {
    spells: t('Ler feitiço', 'Read spell'),
    perks: t('Ler habilidade', 'Read perk'),
    alchemy: t('Ler item alquímico', 'Read alchemical item'),
    classes: t('Ver classe', 'View class'),
    bestiary: t('Ver ficha de', 'View stat block for'),
    ancestries: t('Ver ancestralidade', 'View ancestry'),
  }[kind]
  const homebrew = origin?.tone === 'homebrew' || markers.some(m => m.tone === 'homebrew')
  const titleMarkers = select ? markers.filter(({ lead }) => lead) : markers
  const categories = select ? markers.filter(({ lead, tone }) => !lead && tone !== 'class-suggested' && tone !== 'homebrew')
    .map((marker) => ({ ...marker, amount: undefined })) : []
  const descriptionIds = [titleMarkers.length && markerId, categories.length && categoryId, metadata && metadataId,
    prerequisites && prerequisitesId].filter(Boolean).join(' ') || undefined
  return <Card component="li" variant="outlined" className="reference-card" data-catalog={catalog ?? kind}
    data-selectable={select ? true : undefined} data-selected={select?.selected || undefined} data-unavailable={select?.unavailable ? true : undefined}
    data-choice-id={select?.id} data-inspected={select?.inspected || undefined}>
    <div className="reference-title-line">
      <h2 className="reference-card-title">{illustration}{title}</h2>
      {homebrew && <span className="reference-card-origin"><HomebrewIcon /></span>}
      <RuleMarkers markers={titleMarkers} id={markerId} />
    </div>
    {prerequisites && <div className="reference-card-prerequisites" id={prerequisitesId}>{prerequisites}</div>}
    <p className="reference-preview">{distanceText(preview, english)}</p>
    {metadata && <div className={kind === 'classes' && !select ? 'reference-metadata reference-card-difficulty' : 'reference-metadata'} id={metadataId}>{metadata}</div>}
    {select ? <>
      {select.unavailable && <p className="reference-card-unavailable"><Lock size={13} aria-hidden="true" /><strong>{t('Requer', 'Requires')}</strong> {select.unavailable}</p>}
      {/* Inspecting and choosing are separate, explicit actions in the editor. */}
      <div className="reference-card-select">
        {/* The read action stretches over the whole card, so clicking the card inspects it without choosing it. */}
        <button type="button" className="reference-card-read" aria-label={`${actionLabel ?? action} ${title}`}
          aria-current={select.inspected || undefined} aria-controls={select.detailsId}
          aria-describedby={descriptionIds} onClick={() => open(markers)}>
          <RuleMarkers markers={categories} id={categoryId} full />
        </button>
        {select.selected ? <span className="reference-card-current"><Check size={15} aria-hidden="true" />{t('Escolha atual', 'Current choice')}</span>
          : !select.unavailable && <button type="button" className="reference-card-choose" onClick={select.onSelect}
            aria-label={`${t('Escolher', 'Choose')} ${title}`}>{t('Escolher', 'Choose')}</button>}
      </div>
    </> : <button className="reference-card-action" type="button" aria-haspopup="dialog"
      aria-label={`${actionLabel ?? action} ${title}`}
      aria-describedby={descriptionIds}
      onClick={() => open(markers)}><BookOpen size={17} aria-hidden="true" /></button>}
  </Card>
}

/** The labelled characteristic chips at the top of a Reference detail (class trainings, damage, effects…). */
export function ReferenceDetailMarkers({ markers }: { markers: RuleMarker[] }) {
  const t = useT()
  if (!markers.length) return null
  return <ul className="reference-detail-markers" aria-label={t('Marcadores', 'Markers')}>
    {markers.map(({ icon: Icon, tone, label, iconOnly, color }) => <li key={label}>
      <Icon className={`reference-marker reference-marker-${tone}`} size={16} role={iconOnly ? 'img' : undefined} aria-label={iconOnly ? label : undefined}
        aria-hidden={iconOnly ? undefined : true} style={color ? { color } : undefined} />{!iconOnly && label}
    </li>)}
  </ul>
}

export function RulesReference({ catalog, gender }: { catalog: ReferenceCatalog; gender?: CharacterGender }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [queries, setQueries] = useState<Partial<Record<ReferenceCatalog, string>>>({})
  const [spellFilters, setSpellFilters] = useState(defaultSpellFilters)
  const [perkFilters, setPerkFilters] = useState(defaultPerkFilters)
  const [alchemyFilters, setAlchemyFilters] = useState(defaultAlchemyFilters)
  const [creatureUse, setCreatureUse] = useState<BestiaryUse>(() => bestiaryUseForPage(routeName()) ?? 'druid')
  const [hitDice, setHitDice] = useState('')
  const [homebrewFilters, setHomebrewFilters] = useState<Partial<Record<ReferenceCatalog, string>>>({})
  const homebrew = homebrewFilters[catalog] ?? ''
  const setHomebrew = (value: string) => setHomebrewFilters((current) => ({ ...current, [catalog]: value }))
  const [detail, setDetail] = useState<{ title: string; markers: RuleMarker[]; artwork?: ReactNode; content: ReactNode }>()
  const [showFilters, setShowFilters] = useState(false)
  const detailTitle = useId()
  const filtersId = useId()
  const creatureUseHelp = useId()
  const fullScreen = useMediaQuery(gmCompactQuery)
  const readerViewport = useDialogViewport(fullScreen && Boolean(detail))
  useEffect(() => { setDetail(undefined) }, [catalog, language])
  useEffect(() => { setShowFilters(false) }, [catalog])
  useEffect(() => {
    const selectLinkedUse = () => {
      const use = bestiaryUseForPage(routeName())
      if (!use) return
      setCreatureUse(use)
      setHitDice('')
      setQueries((current) => ({ ...current, bestiary: '' }))
    }
    return subscribeRoute(selectLinkedUse)
  }, [])
  const searchLabel = {
    spells: t('Buscar feitiços', 'Search spells'),
    perks: t('Buscar habilidades', 'Search perks'),
    alchemy: t('Buscar itens alquímicos', 'Search alchemical items'),
    bestiary: creatureUse !== 'familiar' ? t('Buscar criaturas', 'Search creatures') : undefined,
    classes: t('Buscar classes', 'Search classes'),
    ancestries: t('Buscar ancestralidades', 'Search ancestries'),
  }[catalog]
  const query = queries[catalog] ?? ''
  const words = distanceText(query, english).trim().split(/\s+/).filter(Boolean)
  const effectLabels = useSpellEffectLabels()
  const spellMarkersFor = useSpellMarkers()
  const perkMarkersFor = usePerkPurposeMarkers()
  const beastMarkersFor = useBeastMarkers()
  const markersFor = useFormulaMarkers()
  const classMarkersFor = useClassMarkers()
  const homebrewOptions = useHomebrewOptions()
  const matches = (searchable: (string | null | undefined)[]) => {
    if (!words.length) return true
    const text = distanceText(searchable.join(' '), english)
    return words.every((word) => contains(text, word))
  }
  const compare = (a: string, b: string) => a.localeCompare(b, english ? 'en' : 'pt-BR')
  const sortOptions = (options: { id: string; name: string }[]) => options.sort((a, b) => compare(a.name, b.name))
  const spellCandidates = catalog === 'spells' ? spells.filter((entry) => {
    const spell = english ? englishSpells[entry.id] ?? entry : entry
    return matches([entry.name, entry.original, ...(entry.aliases ?? []), spell.damageBase,
      spell.description, spell.duration, spell.critical, spell.upcast, ...effectsOfSpell(entry.id).map((id) => effectLabels[id])])
  }) : []
  const spellSelection = { ...spellFilters, homebrew }
  const spellOptions = availableFilters(spellCandidates, spellSelection, matchesSpellFilters)
  const spellResults = spellCandidates.filter((entry) => matchesSpellFilters(entry, spellSelection))
    .sort((a, b) => compare(displayName(language, a), displayName(language, b)))
  const perkCandidates = catalog === 'perks' ? perks.map((entry) => {
    const description = english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text
    const requirements = entry.requires.map((rule) => perkRequirementText(rule, language))
    const requiredSpellNames = entry.requires.flatMap((rule) => rule.kind === 'spell' ? rule.any : []).flatMap((id) => {
      const spell = spellById.get(id)
      return spell ? [spell.name, spell.original, ...(spell.aliases ?? [])] : []
    })
    return { entry, name: displayName(language, entry), description, requirements, requiredSpellNames }
  }).filter(({ entry, description, requirements, requiredSpellNames }) =>
    matches([entry.name, entry.original, ...(entry.aliases ?? []), description, ...requirements, ...requiredSpellNames])) : []
  const perkSelection = { ...perkFilters, homebrew }
  const matchesPerkSelection = ({ entry }: (typeof perkCandidates)[number], filters: typeof perkSelection) =>
    matchesHomebrew(entry, filters.homebrew) && matchesPerkFilters(entry, filters)
  const perkOptions = availableFilters(perkCandidates, perkSelection, matchesPerkSelection)
  const perkResults = perkCandidates.filter((candidate) => matchesPerkSelection(candidate, perkSelection))
    .sort((a, b) => compare(a.name, b.name))
  const alchemyCandidates = catalog === 'alchemy' ? alchemyItems.map((entry) => {
    const name = displayName(language, entry)
    const description = alchemyDescription(entry, english)
    const metadata = [entry.kind && alchemyKindName(entry.kind, english), money(entry.price, english)].filter(Boolean).join(' · ')
    return { entry, name, description, metadata }
  }).filter(({ entry, description, metadata }) => matches([entry.name, entry.original, description, metadata])) : []
  const alchemySelection = { ...alchemyFilters, homebrew }
  const alchemyOptions = availableFilters(alchemyCandidates, alchemySelection, ({ entry }, filters) => matchesAlchemyFilters(entry, filters))
  const alchemyResults = alchemyCandidates.filter(({ entry }) => matchesAlchemyFilters(entry, alchemySelection))
    .sort((a, b) => compare(a.name, b.name))
  const classResults = catalog === 'classes' ? classes.map((entry) => ({
    entry, title: titleCase(characterName(entry, gender, english)), preview: describeClass(entry, gender, english),
  })).filter(({ entry, title, preview }) => matches([title, entry.name, entry.original, preview]))
    .sort((a, b) => compare(a.title, b.title)) : []
  const ancestryResults = catalog === 'ancestries' ? ancestries.map((entry) => ({
    entry, title: titleCase(characterName(entry, gender, english)), preview: describeAncestry(entry, english),
  })).filter(({ entry, title, preview }) => matches([title, entry.name, entry.original, preview]))
    .sort((a, b) => compare(a.title, b.title)) : []
  const bestiaryProfiles = catalog === 'bestiary' ? creatureProfiles.filter((entry) => eligibleBestiaryCreature(entry, creatureUse)) : []
  const bestiaryHelp = {
    druid: t(`Feras de até ${bestiaryLimits.druid} DV para um Druida de nível ${supportedLevel} com Selvageria.`,
      `Beasts up to ${bestiaryLimits.druid} HD for a level ${supportedLevel} Druid with Savagery.`),
    summon: t(`O nível limita os DV da invocação. Até ${bestiaryLimits.summon} DV nesta ficha, ao custo de 1 Mana por DV.`,
      `Your level caps the summon's HD. Up to ${bestiaryLimits.summon} HD on this sheet, at 1 Mana per HD.`),
    companion: t(`Feras com DV até o seu nível (máximo de ${bestiaryLimits.companion} nesta ficha). A fera precisa estar não hostil para ser treinada.`,
      `Beasts with HD up to your level (maximum ${bestiaryLimits.companion} on this sheet). The beast must be non-hostile for training.`),
    familiar: t('Seres Pequenos com 1 DV.', 'Small Beings with 1 HD.'),
  }[creatureUse]
  const hitDiceOptions = [...new Set(bestiaryProfiles.map(({ hd }) => hd))].sort((a, b) => a - b)
  const creatureCandidates = bestiaryProfiles
    .map((entry) => {
      const type = creatureTypeMarker(entry.type, creatureType(entry.type, english))
      const markers = beastMarkersFor(entry.beast ?? entry)
      return { entry, markers: type ? [type, ...markers] : markers }
    })
    .filter(({ entry, markers }) => {
      if (!words.length) return true
      const facts = Object.values(entry.stats).flatMap((value) => [value, beastStatText(value, false)])
      return matches([entry.name, entry.original, entry.type, creatureType(entry.type, false), entry.size, beastSize(entry.size, false),
        entry.beast?.description[language], creatureDescriptions[entry.id]?.[language],
        ...facts, ...creatureRuleSearch.get(entry.id) ?? [], ...markers.map(({ label }) => label)])
    })
  const creatureSelection = { homebrew, hitDice }
  const creatureOptions = availableFilters(creatureCandidates, creatureSelection, ({ entry }, filters) => matchesCreatureFilters(entry, filters))
  const creatureResults = creatureCandidates.filter(({ entry }) => matchesCreatureFilters(entry, creatureSelection))
    .sort((a, b) => compare(displayName(language, a.entry), displayName(language, b.entry)))
  const hasResults = {
    spells: spellResults.length, perks: perkResults.length, alchemy: alchemyResults.length,
    classes: classResults.length, bestiary: creatureResults.length, ancestries: ancestryResults.length,
  }[catalog] > 0
  const filterValues = {
    spells: Object.values(spellFilters), perks: Object.values(perkFilters), alchemy: Object.values(alchemyFilters),
    bestiary: [hitDice], classes: undefined, ancestries: undefined,
  }[catalog]
  const hasActiveFilters = Boolean(homebrew) || filterValues?.some(Boolean)
  const sourceOptions = ({
    spells: spellOptions, perks: perkOptions, alchemy: alchemyOptions, bestiary: creatureOptions,
    classes: undefined, ancestries: undefined,
  })[catalog]?.('homebrew', homebrewOptions) ?? []
  const showFilterGroup = catalog === 'bestiary' || Boolean(hasActiveFilters || spellCandidates.length || perkCandidates.length || alchemyCandidates.length)
  const collapsibleFilters = fullScreen && showFilterGroup && catalog !== 'bestiary'
  return <main className="library-page reference-page" id={referencePages[catalog]} tabIndex={-1}>
    <ReferenceCategoryHeader catalog={catalog} />
    {(searchLabel || showFilterGroup) && <div className="reference-toolbar" data-collapsible={collapsibleFilters}
      data-mobile-only={catalog === 'classes' || catalog === 'ancestries' || undefined}>
      {searchLabel && <div role="search" className="reference-search" aria-label={searchLabel}>
        <label className="field" htmlFor="reference-query">
          <span>{searchLabel}</span>
          <input name="reference-query" type="search" id="reference-query" value={query}
            onChange={(event) => setQueries({ ...queries, [catalog]: event.target.value })} />
        </label>
      </div>}
      {collapsibleFilters && <Button className="reference-filter-toggle" variant="outlined" aria-expanded={showFilters}
        aria-controls={filtersId} startIcon={<SlidersHorizontal size={16} aria-hidden="true" />} onClick={() => setShowFilters(!showFilters)}>
        {t('Filtros', 'Filters')}
      </Button>}
      {showFilterGroup && <div id={filtersId} className="reference-filters" role="group"
        hidden={collapsibleFilters && !showFilters} aria-label={t('Filtros da referência', 'Reference filters')}>
        {catalog === 'spells' ? <>
          <ReferenceFilter id="reference-damage" label={t('Tipo de dano', 'Damage type')} value={spellFilters.damage}
            blank={t('Todos os tipos', 'All damage types')} options={spellOptions('damage', [
              ...sortOptions(Object.entries(damageTypes).map(([id, { name, icon, tone }]) => ({
                id, name: t(id, name), titleIndicators: <RuleMarkers markers={[{ icon, tone, label: t(id, name) }]} tooltips={false} full />,
              }))),
              { id: 'none', name: t('Sem dano direto', 'No direct damage') },
            ])} onChange={(damage) => setSpellFilters({ ...spellFilters, damage })} />
          <ReferenceFilter id="reference-effect" label={t('Efeito do feitiço', 'Spell effect')} value={spellFilters.effect}
            blank={t('Todos os efeitos', 'All effects')} options={spellOptions('effect', spellEffects.map((id) => ({ id, name: effectLabels[id] })))}
            onChange={(effect) => setSpellFilters({ ...spellFilters, effect })} />
        </> : catalog === 'perks' ? <>
          <ReferenceFilter id="reference-training" label={t('Treinamento exigido', 'Required training')} value={perkFilters.training}
            blank={t('Todas as habilidades', 'All perks')} options={perkOptions('training', [
              { id: 'required', name: t('Exige algum treino', 'Requires training') },
              ...sortOptions(skillIds.map((id) => ({ id, name: t(skills[id].name, englishSkills[id]) }))),
            ])} onChange={(training) => setPerkFilters({ ...perkFilters, training })} />
          <ReferenceFilter id="reference-stat" label={t('Atributo exigido', 'Required stat')} value={perkFilters.stat}
            blank={t('Todas as habilidades', 'All perks')} options={perkOptions('stat', [
              { id: 'required', name: t('Exige algum atributo', 'Requires a stat') },
              ...sortOptions(statIds.map((id) => ({ id, name: t(stats[id], englishStats[id]) }))),
            ])} onChange={(stat) => setPerkFilters({ ...perkFilters, stat })} />
          <ReferenceFilter id="reference-spell" label={t('Feitiço exigido', 'Required spell')} value={perkFilters.spell}
            blank={t('Todas as habilidades', 'All perks')} options={perkOptions('spell', [
              { id: 'required', name: t('Tem pré-requisito de feitiço', 'Has a spell prerequisite') },
              { id: 'any-known', name: t('Aceita qualquer feitiço conhecido', 'Accepts any known spell') },
              { id: 'creates-object', name: t('Exige um feitiço que crie objetos', 'Requires a spell that creates objects') },
              ...sortOptions(spells.filter(({ id }) => requiredSpellIds.has(id)).map((entry) => ({ id: entry.id, name: displayName(language, entry) }))),
            ])} onChange={(spell) => setPerkFilters({ ...perkFilters, spell })} />
        </> : catalog === 'alchemy' ? <>
          <ReferenceFilter id="reference-alchemy-kind" label={t('Tipo de item', 'Item type')} value={alchemyFilters.kind}
            blank={t('Todos os tipos', 'All item types')} options={alchemyOptions('kind', sortOptions(alchemyKinds.map((id) => ({ id, name: alchemyKindName(id, english) }))))}
            onChange={(kind) => setAlchemyFilters({ ...alchemyFilters, kind })} />
          <ReferenceFilter id="reference-alchemy-price" label={t('Valor máximo', 'Maximum price')} value={alchemyFilters.maxPrice}
            blank={t('Qualquer valor', 'Any price')} options={alchemyOptions('maxPrice', alchemyPriceLimits.map((price) => ({ id: String(price), name: money(price, english) })))}
            onChange={(maxPrice) => setAlchemyFilters({ ...alchemyFilters, maxPrice })} />
        </> : catalog === 'bestiary' && <>
          <ChoiceField className="field" label={t('Consultar', 'Browse')}>
            <Selection id="reference-creature-use" value={creatureUse} aria-describedby={creatureUseHelp} onChange={(selectedValue) => {
              setCreatureUse(selectedValue as BestiaryUse)
              setHitDice('')
              setQueries({ ...queries, bestiary: '' })
            }}>
              {Object.entries(creatureUses)
                .filter(([use]) => use === creatureUse || creatureProfiles.some((entry) =>
                  matchesHomebrew(entry, homebrew) && eligibleBestiaryCreature(entry, use as BestiaryUse)))
                .map(([use, [pt, en]]) => <ChoiceOption key={use} value={use}>{t(pt, en)}</ChoiceOption>)}
            </Selection>
          </ChoiceField>
          {creatureUse !== 'familiar' && <ReferenceFilter id="reference-hit-dice" label={t('Dados de Vida', 'Hit Dice')}
            value={hitDice} blank={t('Qualquer DV', 'Any HD')} onChange={setHitDice}
            options={creatureOptions('hitDice', hitDiceOptions.map((hd) => ({ id: String(hd), name: String(hd) })))} />}
        </>}
        <ReferenceFilter id="reference-homebrew" label={t('Origem', 'Source')} value={homebrew} onChange={setHomebrew}
          blank={t('Todo o conteúdo', 'All content')} options={sourceOptions} />
        {hasActiveFilters && <Button type="button" className="reference-clear-filters" onClick={() => {
          if (catalog === 'spells') setSpellFilters(defaultSpellFilters)
          else if (catalog === 'perks') setPerkFilters(defaultPerkFilters)
          else if (catalog === 'alchemy') setAlchemyFilters(defaultAlchemyFilters)
          else if (catalog === 'bestiary') setHitDice('')
          setHomebrew('')
          document.getElementById(catalog === 'bestiary' ? 'reference-creature-use' : 'reference-query')?.focus()
        }}>{t('Limpar filtros', 'Clear filters')}</Button>}
      </div>}
    </div>}
    {catalog === 'bestiary' && <p className="quiet reference-use-hint" id={creatureUseHelp}>{bestiaryHelp}</p>}
    <p className={hasResults ? 'sr-only' : 'reference-empty quiet'} role="status">
      {!hasResults && t('Nenhum resultado encontrado.', 'No results found.')}
    </p>
    {hasResults && <ul className="reference-grid" aria-label={t(...referenceLabels[catalog])}>
      {spellResults.map((entry) => {
        const spell = english ? englishSpells[entry.id] ?? entry : entry
        const title = displayName(language, entry)
        return <ReferenceCard key={entry.id} title={title} preview={spell.description} kind="spells" markers={spellMarkersFor(entry)} metadata={entry.damageBase && <SpellDamage entry={entry} />}
          open={(markers) => setDetail({ title, markers, content: <SpellText entry={entry} showDamage={false} /> })} />
      })}
      {perkResults.map(({ entry, name, requirements, description }) => <ReferenceCard key={entry.id} title={name} preview={description} kind="perks"
        markers={perkMarkersFor(entry)}
        prerequisites={entry.requires.length > 0 ? <PerkRequirements entry={entry} /> : undefined}
        origin={entry.homebrew ? homebrewMarker : undefined}
        open={(markers) => setDetail({ title: name, markers: entry.homebrew ? [...markers, homebrewMarker] : markers, content: <>
          <MechanicalParagraphs text={description} />
          {requirements.length > 0 && <p className="reference-requirements">
            <strong>{t('Pré-requisitos', 'Prerequisites')}</strong> · {requirements.join(' · ')}
          </p>}
          {!entry.homebrew && <BookPages pages={[entry.page]} />}
        </> })} />)}
      {alchemyResults.map(({ entry, name, description }) => <ReferenceCard key={entry.id} title={name} preview={description}
        kind="alchemy" markers={markersFor(entry)} metadata={<FormulaMetadata entry={entry} />} open={(markers) => setDetail({ title: name, markers, content: <FormulaText entry={entry} /> })} />)}
      {classResults.map(({ entry, title, preview }) =>
        <ReferenceCard key={entry.id} title={title} illustration={<Plate id={entry.id} />} preview={preview} kind="classes" markers={entry.spellbookPreview ? [...classMarkersFor(entry), spellbookPreviewMarker] : classMarkersFor(entry)}
          metadata={<Complexity value={classHelp[entry.id].complexity} />}
          open={(markers) => setDetail({ title, artwork: <Plate id={entry.id} />, markers, content: <ClassReference entry={entry} description={preview} /> })} />,
      )}
      {creatureResults.map(({ entry, markers }) => {
        const title = displayName(language, entry)
        const preview = `${creatureType(entry.type, english)} · ${beastSize(entry.size, english)}`
        return <ReferenceCard key={entry.id} title={title} kind={catalog} preview={preview} markers={markers}
          metadata={<CreatureMeasures hd={entry.hd} hp={entry.hp} />}
          open={(markers) => setDetail({ title, artwork: <Sprite id={entry.id} />, markers, content: <CreatureReference profile={entry} use={creatureUse} /> })} />
      })}
      {ancestryResults.map(({ entry, title, preview }) => {
        const marker = ancestryMarker(entry, language)
        const markers = marker ? [marker] : []
        if (entry.spellbookPreview) markers.push(spellbookPreviewMarker)
        return <ReferenceCard key={entry.id} title={title} illustration={<Plate id={entry.id} />} kind="ancestries" preview={preview} markers={markers} origin={entry.homebrew ? homebrewMarker : undefined}
          open={(markers) => setDetail({ title, artwork: <Plate id={entry.id} />, markers: entry.homebrew ? [...markers, homebrewMarker] : markers, content: <AncestryReference entry={entry} /> })} />
      })}
    </ul>}
    <Dialog open={Boolean(detail)} fullScreen={fullScreen} aria-labelledby={detailTitle} style={readerViewport}
      className="reference-dialog" data-editorial-catalog={catalog} onClose={() => setDetail(undefined)}>
      <DialogTitle component="div" id={`${detailTitle}-header`} className="reference-dialog-title">
        <h2 id={detailTitle}>{detail?.title}{detail?.markers.some(m => m.tone === 'homebrew') && <HomebrewIcon />}</h2>
        <button className="icon-action" type="button" aria-label={t('Fechar descrição', 'Close description')}
          autoFocus onClick={() => setDetail(undefined)}><X size={21} aria-hidden="true" /></button>
      </DialogTitle>
      <DialogContent dividers>
        {detail?.artwork && <figure className="reader-art" aria-hidden="true">{detail.artwork}</figure>}
        {detail && <ReferenceDetailMarkers markers={detail.markers.filter(m => m.tone !== 'homebrew')} />}
        {detail?.content}
      </DialogContent>
    </Dialog>
  </main>
}
