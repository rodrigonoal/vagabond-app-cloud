import { HomebrewIcon } from './RuleMarker'
import { gmProtectedArmor } from '@vagabond/domain/gm-resolution'
import { Toast } from './Toast'
import { handMagic } from '@vagabond/domain/weapon-magic'
import { legacyIdentity } from '@vagabond/domain/appearance'
import { Sprite } from '../art/Sprite'
import { ChoiceField, ChoiceGroup, ChoiceOption, Selection } from './Selection'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { barbarianRage, gmBarbarian, gmHarpyFlight, gmPortraitPose, gmRageBlocked } from '@vagabond/domain/gm-visual-status'
import { Angry, Archive, ArrowDown, ArrowUp, Flag, MapPin, MapPinOff, Minus, PencilLine, Plus, RefreshCw, Trash2, UserRound, X } from 'lucide-react'
import type { CampaignPartyHero } from '@vagabond/contracts/campaigns'
import type { Page } from '@vagabond/contracts/api'
import type { HeroRecord, HeroSummary } from '@vagabond/contracts/heroes'
import { ancestries, classes } from '@vagabond/rulebook/people'
import { statusRules } from '@vagabond/rulebook/status'
import { sessionCriteria, sessionXpQuestions } from '@vagabond/rulebook/session-xp'
import type { SessionCriterion } from '@vagabond/rulebook/session-xp'
import { characterName, currentAncestryName } from '@vagabond/rulebook/character-names'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroAppearance, linkedToken, gmLimits, tokenColors, tokenSymbols } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter, GmHero, GmLink, GmSession, GmToken } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmDruidProfile, gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmTacticalConditions } from '@vagabond/domain/gm-tactical-events'
import { maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import { ImportChoices } from './ImportChoices'
import type { ImportedCharacter } from '@vagabond/domain/backup'
import { fold } from './controls'
import { loadDraft } from './draft'
import { cloud as cloudRequest } from '../cloud/api'
import { kilometersPerTravelUnit } from '@vagabond/domain/distance'
import { GmCounters } from './GmCounters'
import { GmInspectorFacts, GmInspectorGroup, GmInspectorIdentity, gmParticipantInspectorId, participantDetails } from './GmParticipantInspector'
import type { GmInspectorView } from './GmParticipantInspector'
import { GmActedButton, GmRosterStatus, GmRoster } from './GmRoster'
import { initials, markerIcons } from './gm-marker-icons'
import { HelperText } from './HelperText'
import { GmEquipment } from './GmEquipment'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'
import { SaveLabel } from './save-icons'
import { conditionVisuals } from './condition-visuals'

export const colorNames = { green: ['Verde', 'Green'], red: ['Vermelho', 'Red'], blue: ['Azul', 'Blue'], purple: ['Roxo', 'Purple'],
  amber: ['Âmbar', 'Amber'], ink: ['Grafite', 'Charcoal'], teal: ['Verde-petróleo', 'Teal'], rose: ['Rosa-escuro', 'Dark rose'],
  copper: ['Cobre', 'Copper'], olive: ['Verde-oliva', 'Olive'], gold: ['Dourado', 'Gold'], cyan: ['Azul-ciano', 'Cyan'],
  walnut: ['Castanho', 'Walnut'], navy: ['Azul-marinho', 'Navy'], fuchsia: ['Fúcsia', 'Fuchsia'], steel: ['Cinza-aço', 'Steel gray'],
  indigo: ['Índigo', 'Indigo'], berry: ['Vinho', 'Berry'], ocher: ['Ocre', 'Ocher'],
} as const satisfies Record<GmHero['color'], readonly [string, string]>
export const symbolNames = { initials: ['Iniciais', 'Initials'], shield: ['Escudo', 'Shield'], sword: ['Espadas', 'Swords'], skull: ['Crânio', 'Skull'],
  star: ['Estrela', 'Star'], person: ['Pessoa', 'Person'], box: ['Caixa', 'Box'], flag: ['Bandeira', 'Flag'], gem: ['Gema', 'Gem'],
  wall: ['Parede', 'Wall'], door: ['Porta', 'Door'], compass: ['Bússola', 'Compass'], pickaxe: ['Picareta', 'Pickaxe'],
  leaf: ['Folha', 'Leaf'], clover: ['Trevo', 'Clover'], flame: ['Chama', 'Flame'], moon: ['Lua', 'Moon'], axe: ['Machado', 'Axe'],
  feather: ['Pena', 'Feather'], mountain: ['Montanha', 'Mountain'], paw: ['Pata', 'Paw'], sparkles: ['Faíscas', 'Sparkles'], sun: ['Sol', 'Sun'],
  lightbulb: ['Lâmpada', 'Light bulb'], wind: ['Vento', 'Wind'], eye: ['Olho', 'Eye'], biceps: ['Braço', 'Flexed arm'],
  waves: ['Ondas', 'Waves'], snowflake: ['Floco de neve', 'Snowflake'], zap: ['Relâmpago', 'Lightning'],
  droplet: ['Gota', 'Droplet'], cloud: ['Nuvem', 'Cloud'], rabbit: ['Coelho', 'Rabbit'], cat: ['Gato', 'Cat'],
  'brick-wall': ['Muro de tijolos', 'Brick wall'], masks: ['Máscaras', 'Masks'], horseshoe: ['Ferradura', 'Horseshoe'],
} as const satisfies Record<GmHero['symbol'], readonly [string, string]>
export const heroLabel = (hero: GmHero, roster: readonly GmHero[]) => roster.some((item) => item.id !== hero.id && item.name === hero.name)
  ? `${hero.name} · #${hero.id}` : hero.name

function HeroAvatar({ hero, mode }: { hero: GmHero; mode?: GmToken['movementMode'] }) {
  const rage = barbarianRage(hero, hero.conditions)
  const sprite = <Sprite rage={rage} imbuements={handMagic(hero.combat)} portrait={gmPortraitPose(hero.combat?.sprite ?? legacyIdentity(hero.ancestry), mode)} />
  return rage ? <span className="gm-rage-portrait">{sprite}</span> : sprite
}

export function GmAvatar({ name, color, symbol }: { name: string; color: GmHero['color']; symbol: GmHero['symbol'] }) {
  const Icon = markerIcons[symbol]
  return <span className="gm-avatar" data-color={color} aria-hidden="true">{Icon ? <Icon size={13} /> : initials(name)}</span>
}

export function GmAppearance({ entry, heroDefaults = false }: {
  entry?: { color?: GmHero['color']; symbol?: GmHero['symbol'] }; heroDefaults?: boolean
}) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  return <>
    <ChoiceField className="field" label={t('Cor', 'Color')}><Selection name="color" defaultValue={entry?.color ?? (heroDefaults ? '' : 'blue')}>
      {heroDefaults && <ChoiceOption value="">{t('Da classe', 'From class')}</ChoiceOption>}
      {tokenColors.map((color) => <ChoiceOption key={color} value={color}
        icon={<span className="choice-swatch" data-color={color} aria-hidden="true" />}>{colorNames[color][language]}</ChoiceOption>)}
    </Selection></ChoiceField>
    <ChoiceField className="field" label={t('Símbolo', 'Symbol')}><Selection name="symbol" defaultValue={entry?.symbol ?? (heroDefaults ? '' : 'initials')}>
      {heroDefaults && <ChoiceOption value="">{t('Da ancestralidade', 'From ancestry')}</ChoiceOption>}
      {tokenSymbols.map((symbol) => {
        const Icon = markerIcons[symbol]
        return <ChoiceOption key={symbol} value={symbol} icon={Icon && <Icon size={16} aria-hidden="true" />}>{symbolNames[symbol][language]}</ChoiceOption>
      })}
    </Selection></ChoiceField>
  </>
}

function catalogId(entries: readonly (typeof ancestries[number] | typeof classes[number])[], name: string) {
  const match = fold(name)
  return entries.find((entry) => [entry.id, entry.name, entry.original, characterName(entry, 'feminine'), characterName(entry, 'masculine')]
    .some((label) => fold(label) === match))?.id
}

export function GmPresence({ placed, onSelect, onPlace }: {
  placed: boolean; onSelect?: () => void; onPlace?: () => void
}) {
  const t = useT()
  const label = placed ? t('No mapa', 'On the map') : t('Fora do mapa', 'Off the map')
  const Icon = placed ? MapPin : MapPinOff
  if (placed && onSelect) {
    const selectLabel = t('Selecionar no mapa', 'Select on map')
    return <HelperText text={selectLabel}><button type="button" className="gm-button gm-inspector-map-pin"
      aria-label={selectLabel} onClick={onSelect}><Icon size={15} aria-hidden="true" /></button></HelperText>
  }
  if (!placed && onPlace) {
    const placeLabel = t('Colocar no mapa', 'Place on map')
    return <HelperText text={`${label} · ${placeLabel}`} focusVisibleOnly>
      <button type="button" className="text-button gm-presence" aria-label={placeLabel} onClick={onPlace}>
        <Icon size={14} aria-hidden="true" />
      </button>
    </HelperText>
  }
  return <HelperText text={label}><span className="gm-presence" data-placed={placed} role="img" tabIndex={0} aria-label={label}>
    <Icon size={14} aria-hidden="true" />
  </span></HelperText>
}

export function GmResource({ value, max, change, mana = false }: { value: number; max: number; change: (delta: number) => void; mana?: boolean }) {
  const t = useT()
  return <div className="gm-hp">
    <button className="gm-button" type="button" disabled={value === 0} onClick={() => change(-1)}
      aria-label={mana ? t('Reduzir Mana em 1', 'Reduce Mana by 1') : t('Reduzir PV em 1', 'Reduce HP by 1')}>
      <Minus size={15} aria-hidden="true" /></button>
    <output aria-label={mana ? 'Mana' : t('Pontos de vida', 'Hit points')}><strong>{value}</strong>/{max}</output>
    <button className="gm-button" type="button" disabled={value === max} onClick={() => change(1)}
      aria-label={mana ? t('Aumentar Mana em 1', 'Increase Mana by 1') : t('Aumentar PV em 1', 'Increase HP by 1')}>
      <Plus size={15} aria-hidden="true" /></button>
  </div>
}

export function GmConditions({ values, change, add, immune }: {
  values: GmCondition[]; change: (values: GmCondition[]) => void; add?: boolean; immune?: GmCondition[]
}) {
  const t = useT()
  const language = useLanguage()
  return <>
    {values.length > 0 && <ul className="gm-tags" aria-label={t('Estados ativos', 'Active conditions')}>
      {values.map((condition) => {
        const Icon = conditionVisuals[condition]
        const { name, text } = statusRules[condition][language]
        return <li key={condition} className="condition-chip" data-condition={condition}>
          <HelperText text={text} toggle>
            <button className="gm-condition-name" type="button"><Icon size={15} aria-hidden="true" />{name}</button>
          </HelperText>
          <button type="button" className="gm-condition-remove" aria-label={t(`Retirar ${name}`, `Remove ${name}`)}
            onClick={() => change(values.filter((item) => item !== condition))}><X size={15} aria-hidden="true" /></button>
        </li>
      })}
    </ul>}
    {add && <GmConditionPicker values={values} change={change} immune={immune} />}
  </>
}

function GmConditionPicker({ values, change, immune }: {
  values: GmCondition[]; change: (values: GmCondition[]) => void; immune?: GmCondition[]
}) {
  const t = useT()
  const language = useLanguage()
  return <div className="field gm-inspector-condition-picker">
      <Selection aria-label={t('Adicionar estado', 'Add condition')} value="" onChange={(selectedValue) => {
        const condition = selectedValue as GmCondition
        if (condition && !values.includes(condition) && !immune?.includes(condition)) change([...values, condition])
      }}>
        <ChoiceOption value="">{t('Adicionar estado', 'Add condition')}</ChoiceOption>
        {(Object.keys(statusRules) as GmCondition[]).filter((condition) => !values.includes(condition) && !immune?.includes(condition)).map((condition) => {
          const Icon = conditionVisuals[condition]
          return <ChoiceOption key={condition} value={condition}
            icon={<Icon className="condition-choice-icon" data-condition={condition} size={16} aria-hidden="true" />}>
            {statusRules[condition][language].name}
          </ChoiceOption>
        })}
      </Selection>
  </div>
}

export function GmInspectorConditions({ values, change, immune }: {
  values: GmCondition[]; change: (values: GmCondition[]) => void; immune?: GmCondition[]
}) {
  const t = useT()
  return <GmInspectorGroup title={t('Estados', 'Conditions')}>
    <GmConditions values={values} add change={change} immune={immune} />
  </GmInspectorGroup>
}

type HeroDraft = Omit<GmHero, 'id'>
const emptyHero: HeroDraft = { name: '', ancestry: '', heroClass: '', notes: '', archived: false, hp: null, maxHp: null,
  mana: null, maxMana: null, armor: null, level: null, speed: null, travelSpeed: null,
  saves: { fortitude: null, reflex: null, will: null }, conditions: [], ...gmHeroAppearance() }
const optionalNumber = (form: FormData, key: string) => form.get(key) === '' ? null : Number(form.get(key))

async function savedHeroes(account: string, signal: AbortSignal) {
  const query = new URLSearchParams({ limit: '100', scope: 'table' })
  const items = new Map<string, HeroSummary>()
  for (let offset = 0; offset <= 10000; offset += 100) {
    query.set('offset', String(offset))
    const page = await cloudRequest<Page<HeroSummary>>('/heroes?' + query, { account, signal })
    for (const hero of page.items) items.set(hero.id, hero)
    if (offset + page.items.length >= page.total || page.items.length === 0) break
  }
  return [...items.values()]
}

function HeroNumberField({ name, label, value, min = 0, step = '1' }: {
  name: string; label: string; value?: number | null; min?: number; step?: string
}) {
  return <label className="field">{label}
    <input type="number" name={name} min={min} max={gmLimits.number} step={step} defaultValue={value ?? ''} />
  </label>
}

export type GmRosterXp = {
  answers: GmSession['xpAnswers']
  change: (id: number, criterion: SessionCriterion, checked: boolean) => void
}

export function GmHeroes({ heroes, encounter, sessionXp, selected, select, place, toggle, save, change, remove, inspectorHost,
  inspectorOpen, onActedChange, onMove, listShared, account, tacticalPreview, tacticalEvents, inspectorView, profilePreview, markerControls, renderHeroSheet,
  classControl }: {
  heroes: GmHero[]; encounter: GmEncounter; selected?: number; select: (id: number) => void; place: (link: GmLink) => void
  sessionXp: GmRosterXp
  toggle: (id: number) => void; save: (draft: HeroDraft, existing?: number) => void
  change: (id: number, patch: (hero: GmHero) => GmHero, label: string) => void; remove: (id: number) => void
  inspectorHost?: HTMLElement | null; inspectorOpen?: boolean; onActedChange?: (id: number) => void
  tacticalPreview?: ReactNode
  tacticalEvents?: ReactNode
  classControl?: ReactNode
  inspectorView?: GmInspectorView
  profilePreview?: ReactNode
  markerControls?: ReactNode
  renderHeroSheet?: (hero: HeroRecord) => ReactNode
  onMove?: (id: number, neighborId: number) => void
  listShared?: () => Promise<CampaignPartyHero[]>
  account?: string
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const travelMap = encounter.grid?.mode === 'hex'
  const distance = (value: number, unit: string) => `${value.toLocaleString(english ? 'en' : 'pt-BR', { maximumFractionDigits: 2 })} ${unit}`
  const formId = useId()
  const [kitId, setKitId] = useState<number>()
  const kitHero = heroes.find(hero => hero.id === kitId)
  const [xpOpen, setXpOpen] = useState<number>()
  const xpTrigger = useRef<HTMLButtonElement>(null)
  const [repair, setRepair] = useState<ImportedCharacter>()
  const [dialog, setDialog] = useState<{ draft: HeroDraft; id?: number; revision: number }>()
  const [confirm, setConfirm] = useState<GmHero>()
  const [sources, setSources] = useState<{ library: HeroSummary[]; shared: CampaignPartyHero[] }>()
  const [loadingSources, setLoadingSources] = useState(false)
  const [readingSheet, setReadingSheet] = useState(false)
  const [contextRefresh, setContextRefresh] = useState<{ id: number; state: 'loading' | 'done' | 'unavailable' }>()
  const [sharingFailed, setSharingFailed] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [readingHero, setReadingHero] = useState<GmHero>()
  const [loadedSheet, setLoadedSheet] = useState<HeroRecord | 'unavailable'>()
  const [error, setError] = useState(false)
  const readId = useRef(0)
  const integrated = inspectorHost !== undefined
  const open = (draft: HeroDraft, id?: number) => { readId.current++; setError(false); setDialog({ draft, id, revision: 0 }) }
  const close = () => { readId.current++; setDialog(undefined); setReadingSheet(false) }
  const adding = !!dialog && dialog.id === undefined
  useEffect(() => {
    if (!readingHero?.cloudHeroId || !account) return
    const request = new AbortController()
    void cloudRequest<HeroRecord>('/heroes/' + readingHero.cloudHeroId + '?scope=table',
      { account, signal: request.signal }).then((record) => {
      if (!request.signal.aborted) setLoadedSheet(record ?? 'unavailable')
    }).catch(() => { if (!request.signal.aborted) setLoadedSheet('unavailable') })
    return () => request.abort()
  }, [readingHero, account])
  useEffect(() => {
    if (!adding || !account && !listShared) return
    const request = new AbortController()
    setSources(undefined)
    setSharingFailed(false)
    setLoadingSources(true)
    void Promise.allSettled([account ? savedHeroes(account, request.signal) : undefined, listShared?.()]).then(([library, shared]) => {
      if (request.signal.aborted) return
      setSources({ library: library.status === 'fulfilled' ? library.value ?? [] : [],
        shared: shared.status === 'fulfilled' ? shared.value ?? [] : [] })
      setSharingFailed(library.status === 'rejected' || shared.status === 'rejected')
      setLoadingSources(false)
    })
    return () => request.abort()
  }, [adding, account, listShared])
  const useShared = (id: string) => {
    const { id: cloudHeroId, ancestry, heroClass, gender, name, ...stats } = sources?.shared.find((item) => item.id === id) ?? {}
    if (!cloudHeroId || !name) return
    const origin = ancestries.find((item) => item.id === ancestry)
    const profession = classes.find((item) => item.id === heroClass)
    setDialog((current) => current && ({ revision: current.revision + 1, draft: {
      ...emptyHero, ...stats, ...gmHeroAppearance(heroClass, ancestry), cloudHeroId, name: name.slice(0, gmLimits.name),
      ancestry: origin ? characterName(origin, gender, english) : ancestry ?? '',
      heroClass: profession ? characterName(profession, gender, english) : heroClass ?? '',
    } }))
  }
  const fromCharacter = ({ state, character }: ImportedCharacter, cloudHeroId?: string) => {
    const resources = currentResources(character, state.tracking)
    const { effective, conditions, combat } = gmSharedSheetContext(character, state.tracking, state)
    setError(false)
    setDialog((current) => current && ({ revision: current.revision + 1, draft: {
      ...emptyHero, ...gmHeroAppearance(character.heroClass?.id, character.ancestry?.id), cloudHeroId, name: state.name.trim().slice(0, gmLimits.name),
      ancestry: character.ancestry ? characterName(character.ancestry, state.gender, english) : '',
      heroClass: character.heroClass ? characterName(character.heroClass, state.gender, english) : '',
      maxHp: resources.maxHp, hp: resources.hp, armor: effective.armor, level: character.level,
      mana: resources.mana, maxMana: resources.maxMana,
      speed: effective.speed === null ? null : Math.round(effective.speed * 4) / 10,
      travelSpeed: character.travel === null ? null : Math.round(character.travel * kilometersPerTravelUnit * 100) / 100,
      saves: { fortitude: effective.saves[0].difficulty, reflex: effective.saves[1].difficulty, will: effective.saves[2].difficulty },
      conditions, combat,
    } }))
  }
  const chooseCloudHero = async (id: string) => {
    if (!id) return
    const request = ++readId.current
    setReadingSheet(false)
    setError(false)
    if (!account || !sources?.library.some((hero) => hero.id === id)) { useShared(id); return }
    setReadingSheet(true)
    try {
      const { estado } = await cloudRequest<HeroRecord>('/heroes/' + id + '?scope=table', { account })
      if (request === readId.current) fromCharacter({ state: estado, character: deriveCharacter(estado), legacy: false }, id)
    } catch { if (request === readId.current) setError(true) }
    finally { if (request === readId.current) setReadingSheet(false) }
  }
  const refreshContext = async (hero: GmHero) => {
    const source = hero.cloudHeroId
    if (!source) return
    setContextRefresh({ id: hero.id, state: 'loading' })
    let combat = await listShared?.().then((items) => items.find(({ id }) => id === source)?.combat, () => undefined)
    if (!combat && account) {
      const record = await cloudRequest<HeroRecord>('/heroes/' + source + '?scope=table', { account }).catch(() => undefined)
      if (record) combat = gmSharedSheetContext(deriveCharacter(record.estado), record.estado.tracking, record.estado).combat
    }
    if (combat) change(hero.id, (current) => current.cloudHeroId === source ? { ...current, combat } : current,
      t('Contexto da ficha atualizado', 'Sheet context refreshed'))
    setContextRefresh({ id: hero.id, state: combat ? 'done' : 'unavailable' })
  }
  const fillFromDraft = () => {
    readId.current++
    setReadingSheet(false)
    const { state, issue } = loadDraft()
    if (issue || !state.name.trim()) { setError(true); return }
    fromCharacter({ state, character: deriveCharacter(state), legacy: false })
  }
  const importFile = async (file?: File) => {
    if (!file) return
    const request = ++readId.current
    setReadingSheet(false)
    try {
      if (file.size > maxBackupBytes) { setError(true); return }
      const result = readCharacterBackup(await file.text())
      if (request !== readId.current) return
      if ('error' in result) setError(true)
      else if (result.backup.retiredChoices?.length) setRepair(result.backup)
      else fromCharacter(result.backup)
    } catch { if (request === readId.current) setError(true) }
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!dialog) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    if (!name) return
    const maxHp = optionalNumber(form, 'maxHp')
    const hp = maxHp === null ? null : Math.min(maxHp, optionalNumber(form, 'hp') ?? maxHp)
    const maxMana = optionalNumber(form, 'maxMana')
    const mana = maxMana === null ? null : Math.min(maxMana, optionalNumber(form, 'mana') ?? maxMana)
    const ancestry = currentAncestryName(String(form.get('ancestry')).trim())
    const heroClass = String(form.get('heroClass')).trim()
    const defaults = gmHeroAppearance(catalogId(classes, heroClass), catalogId(ancestries, ancestry))
    save({ ...dialog.draft, name, hp, maxHp, mana, maxMana, armor: optionalNumber(form, 'armor'),
      level: optionalNumber(form, 'level'), speed: optionalNumber(form, 'speed'), travelSpeed: optionalNumber(form, 'travelSpeed'),
      ancestry, heroClass, color: (form.get('color') || defaults.color) as GmHero['color'],
      symbol: (form.get('symbol') || defaults.symbol) as GmHero['symbol'],
      saves: { fortitude: optionalNumber(form, 'fortitude'), reflex: optionalNumber(form, 'reflex'), will: optionalNumber(form, 'will') },
      notes: String(form.get('notes')), group: String(form.get('group') ?? '').trim() || undefined }, dialog.id)
    close()
  }
  const stepResource = (id: number, key: 'hp' | 'mana', maxKey: 'maxHp' | 'maxMana', delta: number) => change(id, (hero) => {
    const value = hero[key]
    const max = hero[maxKey]
    if (value == null || max == null) return hero
    const next = Math.min(max, Math.max(0, value + delta))
    return next === value ? hero : { ...hero, [key]: next }
  }, key === 'mana' ? t('Mana de protagonista', 'Hero Mana') : t('PV de protagonista', 'Hero HP'))
  const visibleHeroes = heroes.filter((hero) => !hero.archived || showArchived || encounter.heroIds.includes(hero.id))
  const participant = heroes.find((hero) => hero.id === selected)
  const conditions = (hero: GmHero) => (values: GmCondition[]) =>
    change(hero.id, (item) => gmTacticalConditions(item, values), t('Estado de protagonista', 'Hero condition'))
  const heroResources = (hero: GmHero) => <>
    {hero.hp !== null && hero.maxHp !== null && <div className="gm-hero-resource">
      <span>{t('PV', 'HP')}</span><GmResource value={hero.hp} max={hero.maxHp}
        change={(delta) => stepResource(hero.id, 'hp', 'maxHp', delta)} />
    </div>}
    {hero.mana != null && hero.maxMana != null && hero.maxMana > 0 && <div className="gm-hero-resource gm-hero-mana">
      <span>Mana</span><GmResource value={hero.mana} max={hero.maxMana} mana
        change={(delta) => stepResource(hero.id, 'mana', 'maxMana', delta)} />
    </div>}
  </>
  const heroDetails = (hero: GmHero) => {
    const present = encounter.heroIds.includes(hero.id)
    const token = linkedToken(encounter, { type: 'hero', id: hero.id })
    const placed = !!token
    const form = gmHeroForm(encounter, hero.id)
    const shape = gmDruidProfile(form)
    const activeConditions = gmFormConditions(hero.conditions, form)
    const journeySpeed = hero.travelSpeed == null ? null : distance(hero.travelSpeed, 'km')
    const ancestry = currentAncestryName(hero.ancestry)
    const homebrew = ancestry && ancestries.some(a => a.homebrew && [a.id, a.name, a.original].includes(ancestry))
    const details = [hero.heroClass, hero.level && t(`Nível ${hero.level}`, `Level ${hero.level}`), hero.group]
      .filter(Boolean).join(' · ')
    const identity = homebrew ? <>{ancestry}<HomebrewIcon />{details && ' · '}{details}</> : [ancestry, details].filter(Boolean).join(' · ')
    const members = visibleHeroes.filter((item) => (item.group ?? '') === (hero.group ?? ''))
    const index = members.findIndex(({ id }) => id === hero.id)
    const previous = index < 0 ? undefined : members[index - 1]
    const next = index < 0 ? undefined : members[index + 1]
    const showProfile = !inspectorView || inspectorView === 'profile'
    const raging = hero.conditions.includes('berserk')
    const manage = !inspectorView || inspectorView === 'manage'
    const tactical = integrated && (!inspectorView || inspectorView === 'tactical')
    const participation = <button type="button" className="gm-button" onClick={() => toggle(hero.id)}>
      {present ? <Minus size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
      {present ? t('Retirar do encontro', 'Remove from encounter') : t('Incluir no encontro', 'Include in encounter')}
    </button>
    const mapAction = present && <button type="button" className="gm-button" onClick={() => place({ type: 'hero', id: hero.id })}>
      <Flag size={14} aria-hidden="true" />{placed ? t('Selecionar no mapa', 'Select on map') : t('Colocar no mapa', 'Place on map')}
    </button>
    return <div key={hero.id} className="gm-enemy-detail">
      {integrated && <>
        <GmInspectorIdentity avatar={form ? <Sprite id={form.profileId} airborne={gmHarpyFlight(form.profileId, token?.movementMode)} /> : <HeroAvatar hero={hero} mode={token?.movementMode} />}
          name={heroLabel(hero, heroes)} subtitle={identity} status={<>
            <GmPresence placed={placed} onSelect={tactical ? () => place({ type: 'hero', id: hero.id }) : undefined} />
            {tactical && present && onActedChange && <GmActedButton acted={encounter.acted?.heroIds.includes(hero.id) ?? false}
              onToggle={() => onActedChange(hero.id)} />}
          </>} />
        {tactical && <>
          {!present && <div className="gm-inspector-buttons">{participation}</div>}
          {!placed && mapAction}
          <div className="gm-inspector-combat">
            <div className="gm-inspector-resources">{heroResources(hero)}</div>
            <GmInspectorFacts items={[
              [t('Armadura', 'Armor'), gmProtectedArmor(shape ? {...hero,armor:shape.profile.armor} : hero)],
              [t('Velocidade de Jornada', 'Travel speed'), travelMap ? journeySpeed : null],
            ]} />
          </div>
          {tacticalPreview}
          <div className="gm-inspector-buttons">
            {present && gmBarbarian(hero) && <button type="button" className="gm-button gm-rage-toggle" aria-pressed={raging}
              disabled={!raging && (hero.hp === 0 || gmRageBlocked(hero.conditions))}
              onClick={() => conditions(hero)(raging ? hero.conditions.filter(id => id !== 'berserk') : [...hero.conditions, 'berserk'])}>
              <Angry size={15} aria-hidden="true" />{raging ? t('Encerrar Fúria', 'End Rage') : t('Entrar em Fúria', 'Enter Rage')}
            </button>}
            {classControl}
            <button type="button" className="gm-button" onClick={() => setKitId(hero.id)}>{t('Equipar', 'Equip')}</button>
          </div>
          <GmInspectorConditions values={activeConditions} immune={shape?.immunities} change={(values) =>
            conditions(hero)([...values, ...hero.conditions.filter((id) => !activeConditions.includes(id))])} />
          {tacticalEvents}
          <GmCounters counters={hero.counters} compact onChange={(apply) =>
            change(hero.id, (item) => ({ ...item, counters: apply(item.counters ?? []) }), t('Contador de protagonista', 'Hero counter'))} />
          {present && <div className="gm-inspector-remove">{participation}</div>}
        </>}
      </>}
      {!integrated && identity && <p className="quiet">{identity}</p>}
      {showProfile && (Object.values(hero.saves).some((value) => value != null) || hero.speed != null || journeySpeed) &&
        <GmInspectorGroup title={t('Resistências e velocidades', 'Saves and speeds')}>
          <GmInspectorFacts items={[
            [<SaveLabel save="endure">{t('Fortitude', 'Endure')}</SaveLabel>, hero.saves.fortitude],
            [<SaveLabel save="reflex">{t('Reflexo', 'Reflex')}</SaveLabel>, hero.saves.reflex],
            [<SaveLabel save="will">{t('Vontade', 'Will')}</SaveLabel>, hero.saves.will],
          ]} />
          <GmInspectorFacts items={[
            [t('Em combate', 'In combat'), hero.speed !== null ? distance(hero.speed, 'm') : null],
            [t('Em jornada', 'During travel'), journeySpeed],
          ]} />
          {hero.combat?.saveNotes?.map(([pt, en], index) => <p className="gm-hero-save-note" key={index}>{english ? en : pt}</p>)}
        </GmInspectorGroup>}
      {showProfile && profilePreview}
      {showProfile && hero.cloudHeroId && account && renderHeroSheet && <button className="gm-button" type="button" onClick={() => {
        setLoadedSheet(undefined); setReadingHero(hero)
      }}>{t('Abrir ficha completa', 'Open full character sheet')}</button>}
      {!integrated && <div className="gm-inspector-buttons">{participation}{mapAction}</div>}
      {showProfile && hero.notes && <GmInspectorGroup title={t('Anotações', 'Notes')}><p className="gm-preline">{hero.notes}</p></GmInspectorGroup>}
      {manage && <>
        <GmInspectorGroup title={t('Cadastro do protagonista', 'Hero record')}>
          <div className="gm-inspector-buttons">
            <button type="button" className="gm-button" onClick={() => open(hero, hero.id)}>
              <PencilLine size={15} aria-hidden="true" />{t('Editar', 'Edit')}
            </button>
            <button type="button" className="gm-button" onClick={() => change(hero.id, (item) => ({ ...item, archived: !item.archived }), t('Arquivo de protagonista', 'Hero archive'))}>
              <Archive size={15} aria-hidden="true" />{hero.archived ? t('Reativar', 'Restore') : t('Arquivar', 'Archive')}
            </button>
          </div>
          {hero.cloudHeroId && (account || listShared) && <button type="button" className="gm-button" disabled={contextRefresh?.state === 'loading'}
            onClick={() => void refreshContext(hero)}><RefreshCw size={15} aria-hidden="true" />{t('Atualizar contexto da ficha', 'Refresh sheet context')}</button>}
          {contextRefresh?.id === hero.id && contextRefresh.state !== 'loading' && <small role="status">{contextRefresh.state === 'done'
            ? t('Contexto da ficha atualizado.', 'Sheet context refreshed.')
            : t('Contexto indisponível. Confira o compartilhamento da ficha.', 'Sheet context unavailable. Check sheet sharing.')}</small>}
        </GmInspectorGroup>
        {onMove && <GmInspectorGroup title={t('Ordem na lista', 'List order')}>
          <div className="gm-inspector-buttons">
            <button type="button" className="gm-button" disabled={!previous}
              onClick={() => { if (previous) onMove(hero.id, previous.id) }}><ArrowUp size={15} aria-hidden="true" />{t('Mover para cima', 'Move up')}</button>
            <button type="button" className="gm-button" disabled={!next}
              onClick={() => { if (next) onMove(hero.id, next.id) }}><ArrowDown size={15} aria-hidden="true" />{t('Mover para baixo', 'Move down')}</button>
          </div>
        </GmInspectorGroup>}
        {markerControls}
        <div className="gm-inspector-removal">
          <button type="button" className="gm-button" onClick={() => setConfirm(hero)}><Trash2 size={15} aria-hidden="true" />{t('Excluir cadastro', 'Delete record')}</button>
        </div>
      </>}
    </div>
  }
  const draft = dialog?.draft
  const taken = (hero: { id: string }) => heroes.some(({ cloudHeroId }) => cloudHeroId === hero.id)
  const libraryOptions = sources?.library.filter((hero) => !taken(hero)) ?? []
  const sharedOptions = sources?.shared.filter((hero) => !taken(hero) && !libraryOptions.some((item) => item.id === hero.id)) ?? []
  return <section className="gm-panel" aria-labelledby="gm-heroes-heading" data-roster="hero">
    {kitHero && <GmEquipment key={kitHero.id} hero={kitHero} mode={linkedToken(encounter, { type: 'hero', id: kitHero.id })?.movementMode} close={() => setKitId(undefined)}
      save={apply => change(kitHero.id, apply, t('Equipamento da mesa', 'Table equipment'))} />}
    {readingHero && <PlayDialog title={readingHero.name} open onClose={() => setReadingHero(undefined)} wide
      className="gm-refined-dialog gm-linked-sheet-dialog">
      {loadedSheet === 'unavailable' ? <p role="status">{t('Ficha indisponível para esta conta.', 'This character sheet is unavailable to this account.')}</p>
        : loadedSheet ? renderHeroSheet?.(loadedSheet) : <p role="status">{t('Carregando ficha…', 'Loading character sheet…')}</p>}
    </PlayDialog>}
    <div className="gm-panel-heading"><h2 id="gm-heroes-heading"><UserRound size={18} aria-hidden="true" />{t('Protagonistas', 'Heroes')}</h2>
      <button className="gm-button gm-add-participant" type="button" disabled={heroes.length >= gmLimits.heroes} onClick={() => open(emptyHero)}
        aria-label={t('Protagonista', 'Hero')} title={t('Adicionar protagonista', 'Add hero')}>
        <Plus size={15} aria-hidden="true" /><span>{t('Protagonista', 'Hero')}</span></button>
    </div>
    {heroes.length === 0 && <p className="quiet">{t('Nenhum protagonista cadastrado.', 'No heroes registered.')}</p>}
    <GmRoster items={visibleHeroes} selected={selected} render={(hero) => {
      const label = heroLabel(hero, heroes)
      const present = encounter.heroIds.includes(hero.id)
      const token = linkedToken(encounter, { type: 'hero', id: hero.id })
      const placed = !!token
      const form = gmHeroForm(encounter, hero.id)
      const active = selected === hero.id
      const { mana, maxMana } = hero
      const caster = maxMana != null && maxMana > 0 && mana != null
      const journeySpeed = hero.travelSpeed == null ? undefined : distance(hero.travelSpeed, 'km')
      const answers = sessionXp.answers?.find(({ id }) => id === hero.id)?.answers ?? []
      const totalXp = `${answers.length} XP`
      const xpPanel = `${formId}-xp-${hero.id}`
      const showXp = xpOpen === hero.id
      return <article className="gm-enemy" key={hero.id} aria-label={label} data-participant={`hero-${hero.id}`}
        data-roster-id={hero.id} data-selected={active} data-defeated={hero.hp === 0 || undefined}>
        <div className="gm-roster-card-heading">
          <button className="gm-enemy-title" type="button" aria-label={label} onClick={() => select(hero.id)}
            aria-controls={integrated ? gmParticipantInspectorId : undefined} aria-expanded={active && (!integrated || inspectorOpen === true)}>
            {integrated ? form ? <Sprite id={form.profileId} airborne={gmHarpyFlight(form.profileId, token?.movementMode)} /> : <HeroAvatar hero={hero} mode={token?.movementMode} />
              : <GmAvatar name={hero.name} color={hero.color} symbol={hero.symbol} />}
            <span>{label}
              {integrated && <GmRosterStatus hp={hero.hp} maxHp={hero.maxHp} conditions={gmFormConditions(hero.conditions, form)}
                acted={encounter.acted?.heroIds.includes(hero.id)} token={token} />}
            </span>
          </button>
          <div className="gm-roster-card-status">
            {!integrated && present && onActedChange && <GmActedButton acted={encounter.acted?.heroIds.includes(hero.id) ?? false}
              onToggle={() => onActedChange(hero.id)} />}
            <button type="button" className="text-button gm-roster-xp" aria-controls={xpPanel} aria-expanded={showXp}
              ref={showXp ? xpTrigger : undefined}
              aria-label={t(`${totalXp} de ${label}`, `${totalXp} for ${label}`)}
              onClick={() => setXpOpen(showXp ? undefined : hero.id)}>{totalXp}</button>
            <GmPresence placed={placed} onPlace={encounter.tokens.length < gmLimits.tokens
              ? () => place({ type: 'hero', id: hero.id }) : undefined} />
          </div>
        </div>
        <div className="gm-roster-xp-questions" id={xpPanel} hidden={!showXp}
          role="group" aria-label={t('XP da sessão', 'Session XP')}>
          {showXp && sessionCriteria.map((criterion) => <label key={criterion}>
            <input type="checkbox" checked={answers.includes(criterion)}
              onChange={(event) => {
                sessionXp.change(hero.id, criterion, event.currentTarget.checked)
                setXpOpen(undefined)
                xpTrigger.current?.focus({ preventScroll: true })
              }} />
            {t(...sessionXpQuestions[criterion])}
          </label>)}
        </div>
        {!integrated && <>
          <div className="gm-hero-resources" data-caster={caster}>
            {heroResources(hero)}
            {travelMap && journeySpeed && <p className="gm-hero-travel">{t('Velocidade de Jornada', 'Travel speed')} <strong>{journeySpeed}</strong></p>}
          </div>
          <GmConditions values={hero.conditions} add={active} change={conditions(hero)} />
          {active && heroDetails(hero)}
        </>}
      </article>
    }} />
    {integrated && inspectorOpen && participant && participantDetails(inspectorHost, heroDetails(participant), `hero-${participant.id}`)}
    {heroes.some(({ archived }) => archived) && <button type="button" className="text-button gm-archive" aria-pressed={showArchived}
      onClick={() => setShowArchived(!showArchived)}><Archive size={14} aria-hidden="true" /> {t('Arquivados', 'Archived')}</button>}
    {confirm && <PlayDialog title={t('Excluir protagonista', 'Delete hero')} critical open className="gm-refined-dialog" onClose={() => setConfirm(undefined)} footer={
      <button type="button" className="button" onClick={() => {
        remove(confirm.id)
        if (xpOpen === confirm.id) setXpOpen(undefined)
        setConfirm(undefined)
      }}>{t('Excluir cadastro', 'Delete record')}</button>
    }><p>{t(`Excluir ${confirm.name}, retirar seu marcador de todos os encontros e preparações e apagar suas respostas de XP?`,
      `Delete ${confirm.name}, remove their marker from all encounters and preparations, and erase their XP answers?`)}</p></PlayDialog>}
    {repair && <ImportChoices backup={repair} cancel={() => setRepair(undefined)} save={updated => {
      fromCharacter(updated)
      setRepair(undefined)
      return true
    }} />}
    {draft && <PlayDialog title={dialog.id ? t('Editar protagonista', 'Edit hero') : t('Novo protagonista', 'New hero')} wide open className="gm-refined-dialog"
      onClose={close} footer={<button className="button" type="submit" form={formId} disabled={readingSheet}>{t('Salvar', 'Save')}</button>}>
      {adding && <div className="gm-import-hero">
        {(account || listShared) && <ChoiceField className="field" label={t('Copiar dados de uma ficha', 'Copy stats from a sheet')}>
          <Selection searchable value={draft.cloudHeroId ?? ''} disabled={loadingSources || readingSheet} onChange={(selectedValue) => void chooseCloudHero(selectedValue)}>
            <ChoiceOption value="">{loadingSources || readingSheet ? t('Carregando…', 'Loading…') : t('Escolha uma ficha', 'Choose a sheet')}</ChoiceOption>
            {libraryOptions.length > 0 && <ChoiceGroup label={t('Biblioteca na nuvem', 'Cloud library')}>
              {libraryOptions.map((item) => <ChoiceOption key={item.id} value={item.id}>{item.name} · {t('Nv.', 'Lv.')} {item.level}</ChoiceOption>)}
            </ChoiceGroup>}
            {sharedOptions.length > 0 && <ChoiceGroup label={t('Fichas vinculadas à campanha', 'Sheets linked to the campaign')}>
              {sharedOptions.map((item) => <ChoiceOption key={item.id} value={item.id}>{item.name}</ChoiceOption>)}
            </ChoiceGroup>}
          </Selection>
        </ChoiceField>}
        <button type="button" className="gm-button" onClick={fillFromDraft}>{t('Usar ficha local', 'Use local character')}</button>
        <details><summary>{t('Importar de um backup', 'Import from a backup')}</summary>
          <label className="field">{t('Selecionar ficha JSON', 'Select character JSON')}
            <input type="file" accept=".json,application/json" onChange={(event) => { void importFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
          </label>
        </details>
        {draft.cloudHeroId && <p className="quiet">{t('Este protagonista é uma cópia independente da ficha.', 'This hero is an independent copy of the sheet.')}</p>}
      </div>}
      {adding && sharingFailed && <Toast severity="error">{t('Algumas fichas na nuvem não puderam ser carregadas.', 'Some cloud sheets could not be loaded.')}</Toast>}
      {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('Escolha uma ficha válida com nome.', 'Choose a valid character with a name.')}</Toast>}
      <form className="gm-form" id={formId} key={dialog.revision} onSubmit={submit}>
        <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name} defaultValue={draft.name} /></label>
        <div className="gm-hero-fields"><GmAppearance entry={adding && dialog.revision === 0 ? undefined : draft} heroDefaults /></div>
        <details className="gm-hero-sheet" open={dialog.id !== undefined || dialog.revision > 0 || undefined}>
          <summary>{t('Ficha resumida e notas', 'Stats and notes')}</summary>
          <div className="gm-hero-sheet-content">
          <div className="gm-hero-fields gm-hero-fields-identity">
            <label className="field">{t('Ancestralidade', 'Ancestry')}<input name="ancestry" maxLength={gmLimits.name} defaultValue={currentAncestryName(draft.ancestry)} /></label>
            <label className="field">{t('Classe', 'Class')}<input name="heroClass" maxLength={gmLimits.name} defaultValue={draft.heroClass} /></label>
            <HeroNumberField name="level" label={t('Nível', 'Level')} value={draft.level} min={1} />
            <label className="field">{t('Grupo', 'Group')}<input name="group" maxLength={gmLimits.name} defaultValue={draft.group} /></label>
          </div>
          <fieldset>
            <legend>{t('Recursos', 'Resources')}</legend>
            <div className="gm-hero-fields gm-hero-fields-pairs">
              <div className="gm-hero-fields">
                <HeroNumberField name="hp" label={t('PV atuais', 'Current HP')} value={draft.hp} />
                <HeroNumberField name="maxHp" label={t('PV máximos', 'Max HP')} value={draft.maxHp} />
              </div>
              <div className="gm-hero-fields">
                <HeroNumberField name="mana" label={t('Mana atual', 'Current Mana')} value={draft.mana} />
                <HeroNumberField name="maxMana" label={t('Mana máxima', 'Max Mana')} value={draft.maxMana} />
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>{t('Defesas', 'Defenses')}</legend>
            <div className="gm-hero-fields gm-hero-fields-defenses">
              <HeroNumberField name="armor" label={t('Armadura', 'Armor')} value={draft.armor} />
              <HeroNumberField name="fortitude" label={t('Fortitude', 'Endure')} value={draft.saves.fortitude} min={-gmLimits.number} />
              <HeroNumberField name="reflex" label={t('Reflexo', 'Reflex')} value={draft.saves.reflex} min={-gmLimits.number} />
              <HeroNumberField name="will" label={t('Vontade', 'Will')} value={draft.saves.will} min={-gmLimits.number} />
            </div>
          </fieldset>
          <fieldset>
            <legend>{t('Velocidades', 'Speeds')}</legend>
            <div className="gm-hero-fields">
              <HeroNumberField name="speed" label={t('Combate (m/turno)', 'Combat (m/turn)')} value={draft.speed} step=".1" />
              <HeroNumberField name="travelSpeed" label={t('Viagem (km/Jornada)', 'Travel (km/Shift)')} value={draft.travelSpeed} step=".01" />
            </div>
          </fieldset>
          <label className="field">{t('Notas privadas', 'Private notes')}<textarea name="notes" rows={3} maxLength={gmLimits.description} defaultValue={draft.notes} /></label>
          </div>
        </details>
      </form>
    </PlayDialog>}
  </section>
}
