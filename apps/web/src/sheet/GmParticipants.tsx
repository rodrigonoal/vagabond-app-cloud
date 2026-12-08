import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Archive, Flag, MapPin, MapPinOff, Minus, Plus, UserRound } from 'lucide-react'
import type { CampaignPartyHero } from '@vagabond/contracts/campaigns'
import type { Page } from '@vagabond/contracts/api'
import type { HeroRecord, HeroSummary } from '@vagabond/contracts/heroes'
import { ancestries, classes } from '@vagabond/rulebook/people'
import { statusRules } from '@vagabond/rulebook/status'
import { characterName } from '@vagabond/rulebook/character-names'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroAppearance, linkedToken, gmLimits, tokenColors, tokenSymbols } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter, GmHero, GmLink } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmTacticalConditions } from '@vagabond/domain/gm-tactical-events'
import { maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import type { ImportedCharacter } from '@vagabond/domain/backup'
import { loadDraft } from './draft'
import { cloud as cloudRequest } from '../cloud/api'
import { kilometersPerTravelUnit } from '@vagabond/domain/distance'
import { GmCounters } from './GmCounters'
import { gmParticipantInspectorId, participantDetails } from './GmParticipantInspector'
import type { GmInspectorView } from './GmParticipantInspector'
import { GmActedButton, GmRoster } from './GmRoster'
import { initials, markerIcons } from './gm-marker-icons'
import { HelperText } from './HelperText'
import { PlayDialog } from './PlayDialog'
import { useLanguage, useT } from './language'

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
} as const satisfies Record<GmHero['symbol'], readonly [string, string]>
export const heroLabel = (hero: GmHero, roster: GmHero[]) => roster.some((item) => item.id !== hero.id && item.name === hero.name)
  ? `${hero.name} · #${hero.id}` : hero.name

export function GmAvatar({ name, color, symbol }: { name: string; color: GmHero['color']; symbol: GmHero['symbol'] }) {
  const Icon = markerIcons[symbol]
  return <span className="gm-avatar" data-color={color} aria-hidden="true">{Icon ? <Icon size={13} /> : initials(name)}</span>
}

export function GmAppearance({ entry }: { entry?: { color?: GmHero['color']; symbol?: GmHero['symbol'] } }) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  return <>
    <label className="field">{t('Cor', 'Color')}<select name="color" defaultValue={entry?.color ?? 'blue'}>
      {tokenColors.map((color) => <option key={color} value={color}>{colorNames[color][language]}</option>)}
    </select></label>
    <label className="field">{t('Símbolo', 'Symbol')}<select name="symbol" defaultValue={entry?.symbol ?? 'initials'}>
      {tokenSymbols.map((symbol) => <option key={symbol} value={symbol}>{symbolNames[symbol][language]}</option>)}
    </select></label>
  </>
}

export function GmPresence({ placed }: { placed: boolean }) {
  const t = useT()
  const label = placed ? t('No mapa', 'On the map') : t('Fora do mapa', 'Off the map')
  const Icon = placed ? MapPin : MapPinOff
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

export function GmHpAdjust({ onChange }: { onChange: (delta: number) => void }) {
  const t = useT()
  return <form className="gm-hp-form" onSubmit={(event) => {
    event.preventDefault()
    const form = event.currentTarget
    const amount = Number(new FormData(form).get('amount'))
    const submit = (event.nativeEvent as SubmitEvent).submitter
    onChange(submit?.getAttribute('value') === 'heal' ? amount : -amount)
    form.reset()
  }}>
    <label className="field">{t('PV a ajustar', 'HP to adjust')}<input name="amount" type="number" defaultValue="1"
      min="1" max={gmLimits.number} required /></label>
    <button className="gm-button" type="submit" value="damage">{t('Dano', 'Damage')}</button>
    <button className="gm-button" type="submit" value="heal">{t('Cura', 'Heal')}</button>
  </form>
}

export function GmConditions({ values, change, add }: { values: GmCondition[]; change: (values: GmCondition[]) => void; add?: boolean }) {
  const t = useT()
  const language = useLanguage()
  return <>
    {values.length > 0 && <ul className="gm-tags" aria-label={t('Estados ativos', 'Active conditions')}>
      {values.map((condition) => <li key={condition} data-condition={condition}>
        <HelperText text={statusRules[condition][language].text} toggle><button className="gm-condition-name" type="button">{statusRules[condition][language].name}</button></HelperText>
        <button type="button" className="text-button" aria-label={t(`Retirar ${statusRules[condition].pt.name}`, `Remove ${statusRules[condition].en.name}`)}
          onClick={() => change(values.filter((item) => item !== condition))}>×</button></li>)}
    </ul>}
    {add && <label className="field">{t('Adicionar estado', 'Add condition')}
      <select value="" onChange={(event) => {
        const condition = event.currentTarget.value as GmCondition
        if (condition && !values.includes(condition)) change([...values, condition])
      }}>
        <option value="">{t('Escolha um estado', 'Choose a condition')}</option>
        {(Object.keys(statusRules) as GmCondition[]).filter((condition) => !values.includes(condition)).map((condition) =>
          <option key={condition} value={condition}>{statusRules[condition][language].name}</option>)}
      </select>
    </label>}
  </>
}

type HeroDraft = Omit<GmHero, 'id'>
const emptyHero: HeroDraft = { name: '', ancestry: '', heroClass: '', notes: '', archived: false, hp: null, maxHp: null,
  mana: null, maxMana: null, armor: null, level: null, speed: null, travelSpeed: null,
  saves: { fortitude: null, reflex: null, will: null }, conditions: [], ...gmHeroAppearance() }
const optionalNumber = (form: FormData, key: string) => form.get(key) === '' ? null : Number(form.get(key))

async function savedHeroes(account: string, signal: AbortSignal) {
  const { canReadAllHeroes } = await cloudRequest<{ canReadAllHeroes: boolean }>('/account/hero-directory', { account, signal })
  const query = new URLSearchParams({ limit: '100' })
  if (canReadAllHeroes) query.set('scope', 'all')
  const items = new Map<string, HeroSummary>()
  for (let offset = 0; offset <= 10000; offset += 100) {
    query.set('offset', String(offset))
    const page = await cloudRequest<Page<HeroSummary>>('/heroes?' + query, { account, signal })
    for (const hero of page.items) items.set(hero.id, hero)
    if (offset + page.items.length >= page.total || page.items.length === 0) break
  }
  return { heroes: [...items.values()], directory: canReadAllHeroes }
}

function HeroNumberField({ name, label, value, min = 0, step = '1' }: {
  name: string; label: string; value?: number | null; min?: number; step?: string
}) {
  return <label className="field">{label}
    <input type="number" name={name} min={min} max={gmLimits.number} step={step} defaultValue={value ?? ''} />
  </label>
}

export function GmHeroes({ heroes, encounter, selected, select, place, toggle, save, change, remove, inspectorHost,
  inspectorOpen, onActedChange, onMove, listShared, account, tacticalPreview, inspectorView, profilePreview, markerControls, renderHeroSheet }: {
  heroes: GmHero[]; encounter: GmEncounter; selected?: number; select: (id: number) => void; place: (link: GmLink) => void
  toggle: (id: number) => void; save: (draft: HeroDraft, existing?: number) => void
  change: (id: number, patch: (hero: GmHero) => GmHero, label: string) => void; remove: (id: number) => void
  inspectorHost?: HTMLElement | null; inspectorOpen?: boolean; onActedChange?: (id: number) => void
  tacticalPreview?: ReactNode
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
  const [dialog, setDialog] = useState<{ draft: HeroDraft; id?: number; revision: number }>()
  const [confirm, setConfirm] = useState<GmHero>()
  const [sources, setSources] = useState<{ library: HeroSummary[]; shared: CampaignPartyHero[]; directory: boolean }>()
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
    const read = (scope: string) => cloudRequest<HeroRecord>('/heroes/' + readingHero.cloudHeroId + scope,
      { account, signal: request.signal })
    void read('').catch(() => !request.signal.aborted ? read('?scope=all') : undefined).then((record) => {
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
      setSources({ library: library.status === 'fulfilled' ? library.value?.heroes ?? [] : [],
        directory: library.status === 'fulfilled' && library.value?.directory === true,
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
    const { effective, conditions, combat } = gmSharedSheetContext(character, state.tracking)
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
      const { estado } = await cloudRequest<HeroRecord>('/heroes/' + id + (sources.directory ? '?scope=all' : ''), { account })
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
      const read = (scope: string) => cloudRequest<HeroRecord>('/heroes/' + source + scope, { account })
      const record = await read('').catch(() => read('?scope=all')).catch(() => undefined)
      if (record) combat = gmSharedSheetContext(deriveCharacter(record.estado), record.estado.tracking).combat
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
      if ('backup' in result) fromCharacter(result.backup)
      else setError(true)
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
    save({ ...dialog.draft, name, hp, maxHp, mana, maxMana, armor: optionalNumber(form, 'armor'),
      level: optionalNumber(form, 'level'), speed: optionalNumber(form, 'speed'), travelSpeed: optionalNumber(form, 'travelSpeed'),
      ancestry: String(form.get('ancestry')).trim(),
      heroClass: String(form.get('heroClass')).trim(), color: form.get('color') as GmHero['color'], symbol: form.get('symbol') as GmHero['symbol'],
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
  const placement = (hero: GmHero) => !!linkedToken(encounter, { type: 'hero', id: hero.id })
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
    const placed = placement(hero)
    const journeySpeed = hero.travelSpeed == null ? null : distance(hero.travelSpeed, 'km')
    const identity = [hero.ancestry, hero.heroClass, hero.level && t(`Nível ${hero.level}`, `Level ${hero.level}`), hero.group]
      .filter(Boolean).join(' · ')
    const members = visibleHeroes.filter((item) => (item.group ?? '') === (hero.group ?? ''))
    const index = members.findIndex(({ id }) => id === hero.id)
    const previous = index < 0 ? undefined : members[index - 1]
    const next = index < 0 ? undefined : members[index + 1]
    const showProfile = !inspectorView || inspectorView === 'profile'
    const manage = !inspectorView || inspectorView === 'manage'
    const participation = <button type="button" className="gm-button" onClick={() => toggle(hero.id)}>
      {present ? t('Retirar do encontro', 'Remove from encounter') : t('Incluir no encontro', 'Include in encounter')}
    </button>
    return <div key={hero.id} className="gm-enemy-detail">
      {integrated && <>
        <div className="gm-inspector-identity">
          <GmAvatar name={hero.name} color={hero.color} symbol={hero.symbol} />
          <div className="gm-inspector-name">
            <h3>{heroLabel(hero, heroes)}</h3>
            {identity && <p className="quiet">{identity}</p>}
          </div>
          <GmPresence placed={placed} />
        </div>
        {manage && <div className="gm-inspector-resources">{heroResources(hero)}</div>}
      </>}
      {!integrated && identity && <p className="quiet">{identity}</p>}
      {showProfile && <dl className={integrated ? 'gm-inspector-stats' : 'gm-enemy-stats'}>
        {([
          [t('Armadura', 'Armor'), hero.armor], [t('Fortitude', 'Endure'), hero.saves.fortitude],
          [t('Reflexos', 'Reflex'), hero.saves.reflex], [t('Vontade', 'Will'), hero.saves.will],
          [t('Combate', 'Combat'), hero.speed !== null ? distance(hero.speed, 'm') : null],
          [t('Jornada', 'Travel'), journeySpeed],
        ] as const).map(([name, value]) => value != null && <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>}
      {showProfile && profilePreview}
      {showProfile && hero.cloudHeroId && account && renderHeroSheet && <button className="gm-button" type="button" onClick={() => {
        setLoadedSheet(undefined); setReadingHero(hero)
      }}>{t('Abrir ficha completa', 'Open full character sheet')}</button>}
      {integrated && (manage || showProfile) && <div className="gm-inspector-conditions">
        <GmConditions values={hero.conditions} add={manage} change={conditions(hero)} /></div>}
      {(manage || !placed) && <div className="gm-actions-row">
        {(!present || !integrated) && participation}
        {present && (!placed || integrated) && <button type="button" className="gm-button" onClick={() => place({ type: 'hero', id: hero.id })}>
          <Flag size={14} aria-hidden="true" />{placed ? t('Selecionar no mapa', 'Select on map') : t('Colocar no mapa', 'Place on map')}</button>}
      </div>}
      {manage && markerControls}
      {integrated && (!inspectorView || inspectorView === 'tactical') && tacticalPreview}
      {integrated && manage && hero.hp !== null && hero.maxHp !== null && <details className="gm-creature-actions">
        <summary>{t('Dano e cura', 'Damage and healing')}</summary>
        <GmHpAdjust onChange={(delta) => stepResource(hero.id, 'hp', 'maxHp', delta)} />
      </details>}
      {integrated && manage && <GmCounters counters={hero.counters} compact onChange={(apply) =>
        change(hero.id, (item) => ({ ...item, counters: apply(item.counters ?? []) }), t('Contador de protagonista', 'Hero counter'))} />}
      {showProfile && hero.notes && <p className="gm-preline">{hero.notes}</p>}
      {manage && <details className="gm-creature-actions" open={!integrated || undefined}>
        <summary>{t('Gerenciar protagonista', 'Manage hero')}</summary>
        <div className="gm-actions-row">
          <button type="button" className="text-button" onClick={() => open(hero, hero.id)}>{t('Editar', 'Edit')}</button>
          {hero.cloudHeroId && (account || listShared) && <button type="button" className="text-button" disabled={contextRefresh?.state === 'loading'}
            onClick={() => void refreshContext(hero)}>{t('Atualizar contexto da ficha', 'Refresh sheet context')}</button>}
          <button type="button" className="text-button" onClick={() => change(hero.id, (item) => ({ ...item, archived: !item.archived }), t('Arquivo de protagonista', 'Hero archive'))}>
            {hero.archived ? t('Reativar', 'Restore') : t('Arquivar', 'Archive')}</button>
          {integrated && present && participation}
          {onMove && <>
            <button type="button" className="text-button" disabled={!previous}
              onClick={() => { if (previous) onMove(hero.id, previous.id) }}>{t('Mover para cima', 'Move up')}</button>
            <button type="button" className="text-button" disabled={!next}
              onClick={() => { if (next) onMove(hero.id, next.id) }}>{t('Mover para baixo', 'Move down')}</button>
          </>}
          <button type="button" className="text-button" onClick={() => setConfirm(hero)}>{t('Excluir cadastro', 'Delete record')}</button>
        </div>
        {contextRefresh?.id === hero.id && contextRefresh.state !== 'loading' && <small role="status">{contextRefresh.state === 'done'
          ? t('Contexto da ficha atualizado.', 'Sheet context refreshed.')
          : t('Contexto indisponível. Confira o compartilhamento da ficha.', 'Sheet context unavailable. Check sheet sharing.')}</small>}
      </details>}
    </div>
  }
  const draft = dialog?.draft
  const taken = (hero: { id: string }) => heroes.some(({ cloudHeroId }) => cloudHeroId === hero.id)
  const libraryOptions = sources?.library.filter((hero) => !taken(hero)) ?? []
  const sharedOptions = sources?.shared.filter((hero) => !taken(hero) && !libraryOptions.some((item) => item.id === hero.id)) ?? []
  return <section className="gm-panel" aria-labelledby="gm-heroes-heading">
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
    <GmRoster items={visibleHeroes} selected={selected} placed={placement} render={(hero) => {
      const label = heroLabel(hero, heroes)
      const present = encounter.heroIds.includes(hero.id)
      const placed = placement(hero)
      const active = selected === hero.id
      const { mana, maxMana } = hero
      const caster = maxMana != null && maxMana > 0 && mana != null
      const journeySpeed = hero.travelSpeed == null ? undefined : distance(hero.travelSpeed, 'km')
      return <article className="gm-enemy" key={hero.id} aria-label={label} data-participant={`hero-${hero.id}`}
        data-roster-id={hero.id} data-selected={active} data-defeated={hero.hp === 0}>
        <div className="gm-roster-card-heading">
          <button className="gm-enemy-title" type="button" onClick={() => select(hero.id)}
            aria-controls={integrated ? gmParticipantInspectorId : undefined} aria-expanded={active && (!integrated || inspectorOpen === true)}>
            <GmAvatar name={hero.name} color={hero.color} symbol={hero.symbol} />{label}</button>
          <div className="gm-roster-card-status">
            <GmPresence placed={placed} />
            {present && onActedChange && <GmActedButton acted={encounter.acted?.heroIds.includes(hero.id) ?? false} onToggle={() => onActedChange(hero.id)} />}
          </div>
        </div>
        <div className="gm-hero-resources" data-caster={caster}>
          {heroResources(hero)}
          {travelMap && journeySpeed && <p className="gm-hero-travel">{t('Velocidade de Jornada', 'Travel speed')} <strong>{journeySpeed}</strong></p>}
        </div>
        {integrated && hero.armor !== null && <dl className="gm-enemy-stats"><div><dt>{t('Armadura', 'Armor')}</dt><dd>{hero.armor}</dd></div></dl>}
        <GmConditions values={hero.conditions} add={!integrated && active} change={conditions(hero)} />
        {!integrated && active && heroDetails(hero)}
      </article>
    }} />
    {integrated && inspectorOpen && participant && participantDetails(inspectorHost, heroDetails(participant), `hero-${participant.id}`)}
    {heroes.some(({ archived }) => archived) && <button type="button" className="text-button gm-archive" aria-pressed={showArchived}
      onClick={() => setShowArchived(!showArchived)}><Archive size={14} aria-hidden="true" /> {t('Arquivados', 'Archived')}</button>}
    {confirm && <PlayDialog title={t('Excluir protagonista', 'Delete hero')} open className="gm-refined-dialog" onClose={() => setConfirm(undefined)} footer={
      <button type="button" className="button" onClick={() => { remove(confirm.id); setConfirm(undefined) }}>{t('Excluir cadastro', 'Delete record')}</button>
    }><p>{t(`Excluir ${confirm.name} e retirar seu marcador de todos os encontros e preparações?`, `Delete ${confirm.name} and remove their marker from all encounters and preparations?`)}</p></PlayDialog>}
    {draft && <PlayDialog title={dialog.id ? t('Editar protagonista', 'Edit hero') : t('Novo protagonista', 'New hero')} wide open className="gm-refined-dialog"
      onClose={close} footer={<button className="button" type="submit" form={formId} disabled={readingSheet}>{t('Salvar', 'Save')}</button>}>
      {adding && <div className="gm-import-hero">
        {(account || listShared) && <label className="field">{t('Copiar dados de uma ficha', 'Copy stats from a sheet')}
          <select value={draft.cloudHeroId ?? ''} disabled={loadingSources || readingSheet} onChange={(event) => void chooseCloudHero(event.currentTarget.value)}>
            <option value="">{loadingSources || readingSheet ? t('Carregando…', 'Loading…') : t('Escolha uma ficha', 'Choose a sheet')}</option>
            {libraryOptions.length > 0 && <optgroup label={t('Biblioteca na nuvem', 'Cloud library')}>
              {libraryOptions.map((item) => <option key={item.id} value={item.id}>{item.name} · {t('Nv.', 'Lv.')} {item.level}</option>)}
            </optgroup>}
            {sharedOptions.length > 0 && <optgroup label={t('Fichas vinculadas à campanha', 'Sheets linked to the campaign')}>
              {sharedOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </optgroup>}
          </select>
        </label>}
        <button type="button" className="gm-button" onClick={fillFromDraft}>{t('Usar ficha local', 'Use local character')}</button>
        <details><summary>{t('Importar de um backup', 'Import from a backup')}</summary>
          <label className="field">{t('Selecionar ficha JSON', 'Select character JSON')}
            <input type="file" accept=".json,application/json" onChange={(event) => { void importFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
          </label>
        </details>
        {draft.cloudHeroId && <p className="quiet">{t('Este protagonista é uma cópia independente da ficha.', 'This hero is an independent copy of the sheet.')}</p>}
      </div>}
      {adding && sharingFailed && <p role="alert" className="warning">{t('Algumas fichas na nuvem não puderam ser carregadas.', 'Some cloud sheets could not be loaded.')}</p>}
      {error && <p role="alert" className="warning">{t('Escolha uma ficha válida com nome.', 'Choose a valid character with a name.')}</p>}
      <form className="gm-form" id={formId} key={dialog.revision} onSubmit={submit}>
        <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name} defaultValue={draft.name} /></label>
        <div className="gm-hero-fields"><GmAppearance entry={draft} /></div>
        <details className="gm-hero-sheet" open={dialog.id !== undefined || dialog.revision > 0 || undefined}>
          <summary>{t('Ficha resumida e notas', 'Stats and notes')}</summary>
          <div className="gm-hero-sheet-content">
          <div className="gm-hero-fields gm-hero-fields-identity">
            <label className="field">{t('Ancestralidade', 'Ancestry')}<input name="ancestry" maxLength={gmLimits.name} defaultValue={draft.ancestry} /></label>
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
              <HeroNumberField name="reflex" label={t('Reflexos', 'Reflex')} value={draft.saves.reflex} min={-gmLimits.number} />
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
