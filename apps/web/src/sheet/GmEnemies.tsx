import { memo, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { ArrowDown, ArrowLeft, ArrowUp, BookOpen, Copy, Flag, PencilLine, Plus, Trash2, Users } from 'lucide-react'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { itemById } from '@vagabond/domain/gear'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { actionType, creatureEncounterHp, creatureVariants, gmEncounterCreatureById, gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import type { GmEncounterCreature } from '@vagabond/rulebook/gm-creatures'
import { changeEnemyHp, gmLimits, nextGmId, patchGmEnemy, removeGmEnemy } from '@vagabond/domain/gm-table'
import { gmTacticalConditions } from '@vagabond/domain/gm-tactical-events'
import type { EncounterEdit, GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { beastSize, beastStatText, creatureStatLabels } from './BeastReference'
import { BookPages } from './BookPages'
import { fold } from './controls'
import { GmCounters } from './GmCounters'
import { MechanicalText } from './MechanicalText'
import { GmInspectorFacts, GmInspectorGroup, GmInspectorIdentity, GmInspectorSection, gmParticipantInspectorId, participantDetails } from './GmParticipantInspector'
import type { GmInspectorView } from './GmParticipantInspector'
import { GmAppearance, GmAvatar, GmConditions, GmInspectorConditions, GmPresence, GmResource } from './GmParticipants'
import { GmActedButton, GmRoster } from './GmRoster'
import { eligibleBestiaryCreature } from '@vagabond/domain/player-creatures'
import { creatureUses } from './CreatureReference'
import type { BestiaryUse } from './CreatureReference'
import { PlayDialog } from './PlayDialog'
import { gmCompactQuery } from './gm-compact'
import { displayName, useLanguage, useT } from './language'

export function addProfileEnemies(encounter: GmEncounter, profileId: string, name: string, copies: number, variant = 0,
  { armor, morale: moraleOverride, namedId, weapon, undead, summonerHp, resolvedHp }: {
    armor?: number; morale?: number | null; namedId?: string; weapon?: string; undead?: true; summonerHp?: number; resolvedHp?: number
  } = {}): GmEncounter {
  const profile = gmEncounterCreatureById.get(profileId)
  const carried = weapon ? itemById.get(weapon) : undefined
  if (!profile || weapon && !carried?.weapon || !Number.isInteger(copies) || copies < 1 || encounter.enemies.length + copies > gmLimits.enemies) return encounter
  const selectedVariant = creatureVariants(profile)[variant]
  const maxHp = (profile.hp === null ? resolvedHp : undefined) ?? creatureEncounterHp(profile, variant, summonerHp)
  if (!selectedVariant || maxHp === undefined || !Number.isInteger(maxHp) || maxHp < 1 || maxHp > gmLimits.number) return encounter
  const { morale } = selectedVariant
  const enemies = [...encounter.enemies]
  for (let index = 0; index < copies; index++) {
    enemies.push({ id: nextGmId(enemies), name: uniqueName(enemies, name), profileId, ...(namedId && { namedId }), variant, hp: maxHp, maxHp, armor: armor ?? profile.armor,
      morale: moraleOverride === undefined ? morale : moraleOverride,
      ...(profile.fortified && { counters: [{ id: 1, name: 'Fortificado', value: profile.fortified, max: profile.fortified }] }),
      ...(weapon && { weapon }), ...(undead && { undead }), attacks: carried?.name ?? '', conditions: [], color: 'red', symbol: 'skull' })
  }
  return { ...encounter, enemies }
}

function uniqueName(enemies: GmEnemy[], name: string) {
  let instance = name
  let suffix = 2
  while (enemies.some((enemy) => enemy.name === instance)) instance = `${name.slice(0, gmLimits.name - 8)} ${suffix++}`
  return instance
}

const profileSearch = gmEncounterCreatures.map((entry) => ({ entry, text: fold(`${entry.name} ${entry.original} ${entry.type} ${entry.source ?? ''}`),
  types: entry.type.split(/[ ()]+/) }))
const hitDiceOptions = [...new Set(gmEncounterCreatures.flatMap(({ hd }) => hd === null ? [] : [hd]))].sort((a, b) => a - b)

function GmEnemyFacts({ enemy, onMorale }: { enemy: GmEnemy; onMorale: () => void }) {
  const t = useT()
  const creature = enemy.profileId ? gmEncounterCreatureById.get(enemy.profileId) : undefined
  return <dl className="gm-enemy-stats">
    {creature?.hd != null && <div><dt>{t('DV', 'HD')}</dt><dd>{creature.hd}</dd></div>}
    <div><dt>{t('Armadura', 'Armor')}</dt><dd>{enemy.armor ?? '—'}</dd></div>
    <div><dt><button type="button" className="text-button" onClick={onMorale}>{t('Moral', 'Morale')}</button></dt><dd>{enemy.morale ?? '—'}</dd></div>
  </dl>
}

function GmEnemyAvatar({ enemy, npc }: { enemy: GmEnemy; npc: boolean }) {
  return <GmAvatar name={enemy.name} color={enemy.color ?? (npc ? 'green' : 'red')}
    symbol={enemy.symbol ?? (npc ? 'person' : 'skull')} />
}

function GmEnemyHealth({ enemy, edit }: { enemy: GmEnemy; edit: EncounterEdit }) {
  const t = useT()
  return <GmResource value={enemy.hp} max={enemy.maxHp}
    change={(delta) => edit((current) => changeEnemyHp(current, enemy.id, delta), true, t('PV de criatura', 'Creature HP'))} />
}

function GmEnemyHpAdjust({ enemy, edit }: { enemy: GmEnemy; edit: EncounterEdit }) {
  const t = useT()
  return <form className="gm-hp-form" onSubmit={(event) => {
    event.preventDefault()
    const form = event.currentTarget
    const amount = Number(new FormData(form).get('amount'))
    if (!Number.isInteger(amount) || amount < 1 || amount > gmLimits.number) return
    const heal = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'heal'
    edit((current) => changeEnemyHp(current, enemy.id, heal ? amount : -amount), true,
      heal ? t('Cura de criatura', 'Creature healing') : t('Dano de criatura', 'Creature damage'))
    form.reset()
  }}>
    <label className="field">{t('PV a ajustar', 'HP to adjust')}<input name="amount" type="number" defaultValue="1"
      min={1} max={gmLimits.number} required /></label>
    <button className="gm-button" type="submit" value="damage">{t('Dano', 'Damage')}</button>
    <button className="gm-button" type="submit" value="heal">{t('Cura', 'Heal')}</button>
  </form>
}

function GmEnemyConditions({ enemy, edit, add, inspector = false }: {
  enemy: GmEnemy; edit: EncounterEdit; add?: boolean; inspector?: boolean
}) {
  const t = useT()
  const change = (conditions: GmEnemy['conditions']) => edit((current) =>
    patchGmEnemy(current, enemy.id, (item) => gmTacticalConditions(item, conditions)), true, t('Estado de criatura', 'Creature condition'))
  const immune: GmEnemy['conditions'] | undefined = enemy.profileId === 'rimehorn' ? ['prone', 'dazed'] : undefined
  return inspector ? <GmInspectorConditions values={enemy.conditions} change={change} immune={immune} />
    : <GmConditions values={enemy.conditions} add={add} change={change} immune={immune} />
}

const GmEnemyCard = memo(function GmEnemyCard({ enemy, npc, active, placed, acted, integrated, expanded, edit, onSelect, onMorale,
  onActedChange, details, inspectorId, quickHealth }: {
  enemy: GmEnemy; npc: boolean; active: boolean; placed: boolean; acted: boolean; integrated: boolean; expanded: boolean
  edit: EncounterEdit; onSelect: (id?: number, fromRoster?: boolean) => void; onMorale: () => void; onActedChange?: (id: number) => void; details?: ReactNode
  inspectorId?: string; quickHealth?: boolean
}) {
  return <article className="gm-enemy" data-participant={`creature-${enemy.id}`} data-roster-id={enemy.id}
    data-selected={active} data-defeated={(!integrated || quickHealth) && enemy.hp === 0 || undefined} aria-label={enemy.name}>
    <div className="gm-roster-card-heading">
      <button type="button" className="gm-enemy-title" aria-controls={integrated ? inspectorId ?? gmParticipantInspectorId : undefined}
        aria-expanded={expanded} onClick={() => onSelect(!integrated && active ? undefined : enemy.id, true)}>
        <GmEnemyAvatar enemy={enemy} npc={npc} />{enemy.name}</button>
      <div className="gm-roster-card-status">
        <GmPresence placed={placed} />
        {(!integrated || quickHealth) && onActedChange && <GmActedButton acted={acted} onToggle={() => onActedChange(enemy.id)} />}
      </div>
    </div>
    {integrated && quickHealth && <GmEnemyHealth enemy={enemy} edit={edit} />}
    {!integrated && <>
      <GmEnemyHealth enemy={enemy} edit={edit} />
      <div className="gm-hp-track" aria-hidden="true"><span style={{ width: `${100 * enemy.hp / enemy.maxHp}%` }} /></div>
      <GmEnemyFacts enemy={enemy} onMorale={onMorale} />
      <GmEnemyConditions enemy={enemy} edit={edit} add={active} />
      {details}
    </>}
  </article>
})

export function GmCreatureActions({ profileId, manual }: { profileId?: string; manual?: string }) {
  const t = useT()
  const language = useLanguage()
  const profile = profileId ? gmEncounterCreatureById.get(profileId) : undefined
  const rules = profile ? creatureActions[profile.id] : undefined
  const descriptions = profile?.referenceText?.[language] ?? (profile?.beast
    ? [...profile.beast.actions, ...profile.beast.abilities].map((item) => item[language])
    : [...(rules?.actions ?? []), ...(rules?.abilities ?? [])].map((item) => `${titleCase(item[language].name)}: ${item[language].text}`))
  return <div className="gm-inspector-reference-list">
    {profile && <GmInspectorSection title={t('Ações e habilidades', 'Actions and abilities')}>
      <ul className="gm-inspector-reference-text">{descriptions.length > 0 ? descriptions.map((description, index) => {
        const separator = description.indexOf(':')
        return <li key={index}>{separator >= 0 && <><strong>{description.slice(0, separator)}</strong> · </>}
          <MechanicalText text={description.slice(separator + 1).trim()} /></li>
      }) : profile.attacks.map(([name, type, damage], index) => <li key={index}>
        <strong>{name}</strong> · {actionType(type, language === 'en')}{damage && ` · ${damage}`}
      </li>)}</ul>
    </GmInspectorSection>}
    {profile && <GmInspectorSection title={t('Perfil do Bestiário', 'Bestiary profile')}>
      <GmInspectorFacts items={[
        [t('Tamanho', 'Size'), beastSize(profile.size, language === 'en')],
        ...Object.entries(profile.stats).map(([key, value]) => [
          language === 'en' ? key : creatureStatLabels[key] ?? ({ Zone: 'Zona', Morale: 'Moral', '# Appearing': 'Quantidade' } as Record<string, string>)[key] ?? key,
          beastStatText(value, language === 'en'),
        ] as const),
      ]} />
      <BookPages pages={[profile.page]} />
    </GmInspectorSection>}
    {manual && <GmInspectorGroup title={t('Ações registradas', 'Recorded Actions')}><p className="gm-preline">{manual}</p></GmInspectorGroup>}
    {!profile && !manual && <p className="quiet">{t('Nenhum ataque registrado.', 'No attacks recorded.')}</p>}
  </div>
}

export function GmVariantSelect({ profile, value, onChange }: { profile: GmEncounterCreature; value: number; onChange: (variant: number) => void }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const variants = creatureVariants(profile)
  if (variants.length < 2) return null
  return <label className="field">{t('Variante', 'Variant')}
    <select value={value} onChange={(event) => onChange(Number(event.currentTarget.value))}>
      {variants.map(({ size, hp }, index) => <option value={index} key={size}>{beastSize(size, english)} · {hp} {t('PV', 'HP')}</option>)}
    </select>
  </label>
}

export function GmSummonerHpField() {
  const t = useT()
  return <label className="field">{t('PV do invocador', 'Summoner HP')}
    <input name="summonerHp" type="number" min="2" max={gmLimits.number} required />
    <small>{t('O Ceifador recebe metade desses PV, arredondada para baixo.', 'The Grim Reaper gets half this HP, rounded down.')}</small>
  </label>
}

export function GmEnemies({ encounter, edit, selected, onSelect, onPlace, onMorale, npc = false, inspectorHost,
  inspectorOpen, onActedChange, tacticalPreview, tacticalEvents, inspectorView, markerControls, inspectorId, quickHealth, armorBonus, fixedRoster }: {
  encounter: GmEncounter; edit: EncounterEdit; selected?: number; onSelect: (id?: number, fromRoster?: boolean) => void; onPlace: (id: number) => void
  onMorale: () => void; npc?: boolean
  inspectorHost?: HTMLElement | null; inspectorOpen?: boolean; onActedChange?: (id: number) => void
  tacticalPreview?: ReactNode
  tacticalEvents?: ReactNode
  inspectorView?: GmInspectorView
  markerControls?: ReactNode
  inspectorId?: string
  quickHealth?: boolean
  armorBonus?: (id: number) => number
  fixedRoster?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const formId = useId()
  const [dialog, setDialog] = useState<'custom' | 'bestiary'>()
  const [editing, setEditing] = useState<GmEnemy>()
  const [query, setQuery] = useState('')
  const [profileType, setProfileType] = useState('')
  const [profileUse, setProfileUse] = useState<BestiaryUse | ''>('')
  const [hd, setHd] = useState('')
  const [profileId, setProfileId] = useState('')
  const [variant, setVariant] = useState(0)
  const [profileError, setProfileError] = useState(false)
  const [shown, setShown] = useState(20)
  const compact = useMediaQuery(gmCompactQuery)
  const search = useRef<HTMLInputElement>(null)
  const profileHeading = useRef<HTMLHeadingElement>(null)
  const integrated = inspectorHost !== undefined
  const matches = useMemo(() => {
    if (dialog !== 'bestiary') return []
    const words = query.trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(fold)
    return profileSearch.filter(({ entry, text, types }) => words.every((word) => text.includes(word))
      && (!profileType || types.includes(profileType)) && (!hd || entry.hd === Number(hd))
      && (!profileUse || entry.source !== 'icemark' && entry.hp !== null && eligibleBestiaryCreature(entry, profileUse))).map(({ entry }) => entry)
  }, [dialog, query, profileType, hd, profileUse])
  const profile = gmEncounterCreatureById.get(profileId)
  const close = () => { setDialog(undefined); setEditing(undefined); setProfileError(false) }
  const addCustom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    const maxHp = Number(data.get('maxHp'))
    const optional = (key: string) => data.get(key) === '' ? null : Number(data.get(key))
    if (!name) return
    const id = editing?.id ?? nextGmId(encounter.enemies)
    const activeHp = optional('hp') ?? editing?.hp ?? maxHp
    const item: GmEnemy = { ...editing, id, name, maxHp, hp: Math.max(0, Math.min(activeHp, maxHp)), kind: npc ? 'npc' : 'enemy',
      armor: optional('armor'), morale: optional('morale'), attacks: String(data.get('attacks')), notes: String(data.get('notes')),
      color: data.get('color') as GmEnemy['color'], symbol: data.get('symbol') as GmEnemy['symbol'], conditions: editing?.conditions ?? [],
      group: String(data.get('group') ?? '').trim() || undefined }
    edit((current) => editing ? patchGmEnemy(current, id, () => item) : { ...current, enemies: [...current.enemies, item] }, true,
      editing ? t('Edição de criatura', 'Creature edit') : t('Nova criatura', 'New creature'))
    onSelect(id)
    close()
  }
  const addProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    const fields = new FormData(event.currentTarget)
    const copies = Number(fields.get('copies'))
    const options = { summonerHp: Number(fields.get('summonerHp')) }
    const name = displayName(language, profile)
    if (addProfileEnemies(encounter, profile.id, name, copies, variant, options) === encounter) {
      setProfileError(true)
      return
    }
    const id = nextGmId(encounter.enemies)
    edit((current) => addProfileEnemies(current, profile.id, name, copies, variant, options), true, t('Adição do Bestiário', 'Bestiary addition'))
    onSelect(id)
    if (fields.has('place')) onPlace(id)
    close()
  }
  const duplicate = (enemy: GmEnemy, original: boolean) => {
    const profileEntry = enemy.profileId ? gmEncounterCreatureById.get(enemy.profileId) : undefined
    const id = nextGmId(encounter.enemies)
    edit((current) => {
      if (current.enemies.length >= gmLimits.enemies) return current
      if (original && profileEntry) return addProfileEnemies(current, profileEntry.id, displayName(language, profileEntry), 1, enemy.variant, { resolvedHp: enemy.maxHp })
      return { ...current, enemies: [...current.enemies, { ...enemy, id, namedId: undefined, name: uniqueName(current.enemies, enemy.name),
        pendingResolution: undefined, lastResolution: undefined, moraleLeader: undefined }] }
    }, true, t('Duplicação de criatura', 'Creature duplication'))
    onSelect(id)
  }
  const full = encounter.enemies.length >= gmLimits.enemies
  const entries = encounter.enemies.filter((enemy) => (enemy.kind === 'npc') === npc)
  const participant = entries.find(({ id }) => id === selected)
  const heading = npc ? 'gm-npcs-heading' : 'gm-enemies-heading'
  const placed = useMemo(() => new Set(encounter.tokens.map(({ enemyId }) => enemyId)), [encounter.tokens])
  const acted = useMemo(() => new Set(encounter.acted?.enemyIds), [encounter.acted?.enemyIds])
  const placement = (enemy: GmEnemy) => placed.has(enemy.id)
  const remove = (enemy: GmEnemy) => {
    edit(current => removeGmEnemy(current, enemy.id), true, t('Remoção de criatura', 'Creature removal'))
    onSelect(undefined)
  }
  const move = (id: number, neighbor?: number) => {
    if (neighbor === undefined) return
    edit((current) => {
      const enemy = current.enemies.find((item) => item.id === id)
      const other = current.enemies.find((item) => item.id === neighbor)
      if (!enemy || !other) return current
      return { ...current, enemies: current.enemies.map((item) => item.id === id ? other : item.id === neighbor ? enemy : item) }
    }, true, t('Ordem dos participantes', 'Participant order'))
  }
  const enemyDetails = (enemy: GmEnemy) => {
    const hasMarker = placement(enemy)
    const members = entries.filter((item) => (item.group ?? '') === (enemy.group ?? ''))
    const index = members.findIndex(({ id }) => id === enemy.id)
    const showProfile = !inspectorView || inspectorView === 'profile'
    const manage = !fixedRoster && (!inspectorView || inspectorView === 'manage')
    const tactical = !inspectorView || inspectorView === 'tactical'
    const creature = enemy.profileId ? gmEncounterCreatureById.get(enemy.profileId) : undefined
    const mapAction = <button className="gm-button" type="button" disabled={!hasMarker && encounter.tokens.length >= gmLimits.tokens}
      onClick={() => onPlace(enemy.id)}><Flag size={14} aria-hidden="true" />
      {hasMarker ? t('Selecionar no mapa', 'Select on map') : t('Colocar no mapa', 'Place on map')}
    </button>
    const editAction = <button className="gm-button" type="button" onClick={() => {
        setEditing(enemy); setDialog('custom')
      }}><PencilLine size={15} aria-hidden="true" />{npc ? t('Editar NPC', 'Edit NPC') : t('Editar inimigo', 'Edit enemy')}
    </button>
    const counters = <GmCounters counters={enemy.counters} compact onChange={(apply) => edit((current) =>
      patchGmEnemy(current, enemy.id, (item) => ({ ...item, counters: apply(item.counters ?? []) })), true, t('Contador de criatura', 'Creature counter'))} />
    return <div key={enemy.id} className="gm-enemy-detail">
      {integrated && <>
        <GmInspectorIdentity avatar={<GmEnemyAvatar enemy={enemy} npc={npc} />} name={enemy.name} hostile={!npc}
          subtitle={[npc ? t('NPC ou aliado', 'NPC or ally') : t('Inimigo', 'Enemy'), enemy.group].filter(Boolean).join(' · ')}
          status={<>
            <GmPresence placed={hasMarker} onSelect={tactical ? () => onPlace(enemy.id) : undefined} />
            {tactical && !quickHealth && onActedChange && <GmActedButton acted={acted.has(enemy.id)} onToggle={() => onActedChange(enemy.id)} />}
          </>} />
        {tactical && <>
          {!hasMarker && <div className="gm-inspector-buttons">{mapAction}</div>}
          <div className="gm-inspector-combat">
            <div className="gm-inspector-resources">
              <div className="gm-hero-resource"><span>{t('PV', 'HP')}</span><GmEnemyHealth enemy={enemy} edit={edit} /></div>
            </div>
            <GmInspectorFacts items={[
              [t('Armadura', 'Armor'), enemy.armor === null ? '—' : enemy.armor + (armorBonus?.(enemy.id) ?? 0)],
              [t('DV', 'HD'), creature?.hd ?? '—'],
              [<button type="button" className="text-button" onClick={onMorale}>{t('Moral', 'Morale')}</button>, enemy.morale ?? '—'],
            ]} />
          </div>
          {quickHealth && <GmEnemyHpAdjust enemy={enemy} edit={edit} />}
          {tacticalPreview}
          <GmEnemyConditions enemy={enemy} edit={edit} inspector />
          {tacticalEvents}
          {counters}
        </>}
      </>}
      {showProfile && <GmCreatureActions profileId={enemy.profileId} manual={enemy.attacks} />}
      {showProfile && enemy.notes && <GmInspectorGroup title={t('Anotações', 'Notes')}><p className="gm-preline">{enemy.notes}</p></GmInspectorGroup>}
      {!integrated && <>
        <GmEnemyHpAdjust enemy={enemy} edit={edit} />
        {!!enemy.counters?.length && counters}
        <div className="gm-inspector-buttons">{mapAction}{editAction}</div>
      </>}
      {manage && <>
        {integrated && <GmInspectorGroup title={t('Cadastro da criatura', 'Creature record')}>{editAction}</GmInspectorGroup>}
        <GmInspectorSection title={t('Duplicar criatura', 'Duplicate creature')}>
          <div className="gm-inspector-buttons">
            <button type="button" className="gm-button" disabled={full} onClick={() => duplicate(enemy, false)}>
              <Copy size={15} aria-hidden="true" />{t('Copiar estado atual', 'Copy current state')}</button>
            {enemy.profileId && <button type="button" className="gm-button" disabled={full} onClick={() => duplicate(enemy, true)}>
              <Copy size={15} aria-hidden="true" />{t('Copiar perfil original', 'Copy original profile')}</button>}
          </div>
        </GmInspectorSection>
        {integrated && <GmInspectorGroup title={t('Ordem na lista', 'List order')}>
          <div className="gm-inspector-buttons">
            <button type="button" className="gm-button" disabled={index <= 0}
              onClick={() => move(enemy.id, members[index - 1]?.id)}><ArrowUp size={15} aria-hidden="true" />{t('Mover para cima', 'Move up')}</button>
            <button type="button" className="gm-button" disabled={index >= members.length - 1}
              onClick={() => move(enemy.id, members[index + 1]?.id)}><ArrowDown size={15} aria-hidden="true" />{t('Mover para baixo', 'Move down')}</button>
          </div>
        </GmInspectorGroup>}
        {markerControls}
        <div className="gm-inspector-removal">
          <button type="button" className="gm-button" onClick={() => remove(enemy)}>
            <Trash2 size={15} aria-hidden="true" />{npc ? t('Retirar NPC', 'Remove NPC') : t('Retirar inimigo', 'Remove enemy')}
          </button>
        </div>
      </>}
    </div>
  }
  return <section className="gm-panel" aria-labelledby={heading} data-roster={npc ? 'ally' : 'enemy'}>
    <div className="gm-panel-heading"><h2 id={heading}><Users size={18} aria-hidden="true" />{npc ? t('NPCs e aliados', 'NPCs and allies') : t('Inimigos', 'Enemies')}</h2>
      {!fixedRoster && <button className="gm-button gm-add-participant" type="button" disabled={full} onClick={() => setDialog('custom')}
        aria-label={npc ? 'NPC' : t('Novo', 'New')} title={npc ? t('Adicionar NPC', 'Add NPC') : t('Adicionar inimigo', 'Add enemy')}>
        <Plus size={15} aria-hidden="true" /><span>{npc ? 'NPC' : t('Novo', 'New')}</span></button>}
      {!fixedRoster && !npc && <button className="gm-button" type="button" disabled={full} onClick={() => {
        setQuery(''); setHd(''); setProfileType(''); setProfileUse(''); setProfileId(''); setShown(20); setDialog('bestiary')
      }}><BookOpen size={15} aria-hidden="true" />{t('Bestiário', 'Bestiary')}</button>}
    </div>
    {entries.length === 0 && <p className="quiet">{npc ? t('Nenhum NPC neste encontro.', 'No NPCs in this encounter.') : t('Nenhum inimigo neste encontro.', 'No enemies in this encounter.')}</p>}
    <GmRoster items={entries} selected={selected} render={(enemy) => {
      const active = selected === enemy.id
      return <GmEnemyCard key={enemy.id} enemy={enemy} npc={npc} active={active} placed={placement(enemy)} acted={acted.has(enemy.id)}
        integrated={integrated} expanded={active && (!integrated || inspectorOpen === true)} edit={edit} onSelect={onSelect}
        onMorale={onMorale} onActedChange={onActedChange} inspectorId={inspectorId} quickHealth={quickHealth}
        details={!integrated && active ? enemyDetails(enemy) : undefined} />
    }} />
    {integrated && inspectorOpen && participant && participantDetails(inspectorHost, enemyDetails(participant), `creature-${participant.id}`)}
    {dialog === 'custom' && <PlayDialog title={npc ? editing ? t('Editar NPC', 'Edit NPC') : t('Novo NPC', 'New NPC')
      : editing ? t('Editar inimigo', 'Edit enemy') : t('Novo inimigo', 'New enemy')} open wide onClose={close} className="gm-refined-dialog"
      footer={<button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={addCustom}>
        <div className="gm-fields">
          <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name} defaultValue={editing?.name} /></label>
          <label className="field">{t('Grupo', 'Group')}<input name="group" maxLength={gmLimits.name} defaultValue={editing?.group} /></label>
        </div>
        <div className="gm-fields">
          <label className="field">{t('PV máximos', 'Max HP')}<input name="maxHp" required type="number" min="1"
            max={gmLimits.number} defaultValue={editing?.maxHp ?? 4} /></label>
          <label className="field">{t('PV atuais', 'Current HP')}<input name="hp" type="number" min="0" max={gmLimits.number} defaultValue={editing?.hp ?? ''} /></label>
          <label className="field">{t('Armadura', 'Armor')}<input name="armor" type="number" min="0"
            max={gmLimits.number} defaultValue={editing?.armor ?? ''} /></label>
          <label className="field">{t('Moral', 'Morale')}<input name="morale" type="number" min="0"
            max={gmLimits.number} defaultValue={editing?.morale ?? ''} /></label>
        </div>
        <div className="gm-fields"><GmAppearance entry={editing ?? { color: npc ? 'green' : 'red', symbol: npc ? 'person' : 'skull' }} /></div>
        <label className="field">{t('Ataques e anotações', 'Attacks and notes')}
          <textarea name="attacks" rows={3} maxLength={gmLimits.description} defaultValue={editing?.attacks} />
        </label>
        <label className="field">{t('Notas privadas', 'Private notes')}<textarea name="notes" rows={2} maxLength={gmLimits.description} defaultValue={editing?.notes} /></label>
      </form>
    </PlayDialog>}
    {dialog === 'bestiary' && <PlayDialog title={t('Bestiário do mestre', 'GM bestiary')} open wide onClose={close}
      className="gm-refined-dialog gm-bestiary-dialog"
      footer={<button className="button" type="submit" form={formId} disabled={!profile || full}>{t('Adicionar ao encontro', 'Add to encounter')}</button>}>
      <form id={formId} className="gm-form gm-bestiary-form" data-profile-step={compact && !!profile || undefined} onSubmit={addProfile}>
        <label className="field" hidden={compact && !!profile}>{t('Buscar criatura', 'Search creatures')}<input ref={search} type="search" value={query} onChange={(event) => {
          setQuery(event.currentTarget.value); setProfileId(''); setShown(20)
        }} /></label>
        <div className="gm-fields" hidden={compact && !!profile}>
          <label className="field">{t('Consultar', 'Use')}<select value={profileUse} onChange={(event) => { setProfileUse(event.currentTarget.value as BestiaryUse | ''); setProfileId(''); setShown(20) }}>
            <option value="">{t('Todas as criaturas', 'All creatures')}</option>
            {Object.entries(creatureUses).map(([value, name]) => <option value={value} key={value}>{name[language === 'en' ? 1 : 0]}</option>)}
          </select></label>
          <label className="field">{t('Tipo', 'Type')}<select value={profileType} onChange={(event) => { setProfileType(event.currentTarget.value); setProfileId(''); setShown(20) }}>
            <option value="">{t('Qualquer tipo', 'Any type')}</option>
            {[['Artificial', 'Artificial'], ['Beast', 'Fera'], ['Cryptid', 'Criptídeo'], ['Fae', 'Feérico'], ['Humanlike', 'Humanoide'], ['Outer', 'Extraplanar'], ['Primordial', 'Primordial'], ['Undead', 'Morto-vivo']]
              .map(([value, name]) => <option value={value} key={value}>{language === 'en' ? value : name}</option>)}
          </select></label>
          <label className="field">{t('Dados de Vida', 'Hit Dice')}<select value={hd} onChange={(event) => { setHd(event.currentTarget.value); setProfileId(''); setShown(20) }}>
            <option value="">{t('Qualquer DV', 'Any HD')}</option>
            {hitDiceOptions.map((value) => <option key={value}>{value}</option>)}
          </select></label>
        </div>
        <div className="gm-bestiary-browser">
          <section className="gm-bestiary-picker" hidden={compact && !!profile} aria-label={t('Resultados da busca', 'Search results')}>
            <p className="quiet" role="status">{matches.length === 1 ? t('1 perfil', '1 profile')
              : t(`${matches.length} perfis`, `${matches.length} profiles`)}</p>
            {matches.length === 0 && <div className="gm-empty-state">
              <strong>{t('Nenhuma criatura encontrada', 'No creatures found')}</strong>
              <button type="button" className="text-button" onClick={() => {
                setQuery(''); setProfileType(''); setProfileUse(''); setHd(''); setProfileId(''); setShown(20)
              }}>{t('Limpar busca e filtros', 'Clear search and filters')}</button>
            </div>}
            <div className="gm-bestiary-results" role="group" aria-label={t('Perfis do Bestiário', 'Bestiary profiles')}>
              {matches.slice(0, shown).map((entry) => <button key={entry.id} className="gm-pick" type="button"
                aria-pressed={profileId === entry.id} onClick={() => {
                  setProfileId(entry.id); setVariant(0); setProfileError(false)
                  if (compact) requestAnimationFrame(() => profileHeading.current?.focus())
                }}>
                <strong>{displayName(language, entry)}</strong><small>{entry.hp === null ? t('PV variáveis', 'Variable HP')
                  : `${entry.hd} ${t('DV', 'HD')} · ${entry.hp} ${t('PV', 'HP')}`}{entry.source === 'icemark' && ' · Icemark'}</small>
              </button>)}
            </div>
            {matches.length > shown && <button className="gm-button" type="button" onClick={() => setShown((value) => value + 20)}>
              {t('Mostrar mais', 'Show more')}</button>}
          </section>
          {profile && <section className="gm-bestiary-profile" aria-label={t('Perfil selecionado', 'Selected profile')}>
            {compact && <button className="gm-button gm-bestiary-back" type="button" onClick={() => {
              setProfileId('')
              requestAnimationFrame(() => search.current?.focus())
            }}><ArrowLeft size={17} aria-hidden="true" />{t('Voltar à busca', 'Back to search')}</button>}
            <h3 ref={profileHeading} tabIndex={compact ? -1 : undefined}>{displayName(language, profile)}</h3>
            <p>{t('Armadura', 'Armor')} {profile.armor ?? '—'} · {t('Moral', 'Morale')} {creatureVariants(profile)[variant].morale ?? '—'}</p>
            <GmVariantSelect profile={profile} value={variant} onChange={setVariant} />
            <GmCreatureActions profileId={profile.id} />
            {profile.hp === null && <GmSummonerHpField />}
            {profileError && <p className="warning" role="alert">{t('Não foi possível adicionar a criatura. Revise os valores informados.', 'Could not add the creature. Check the entered values.')}</p>}
            <label className="field">{t('Cópias', 'Copies')}<input name="copies" type="number" min="1" required
              max={gmLimits.enemies - encounter.enemies.length} defaultValue="1" /></label>
            <label className="gm-map-check"><input type="checkbox" name="place" />{t('Posicionar a primeira cópia no mapa', 'Place the first copy on the map')}</label>
          </section>}
        </div>
      </form>
    </PlayDialog>}
  </section>
}
