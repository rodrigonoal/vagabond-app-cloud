import {CivilianInspector} from './GmCitizens'
import {civilianPortrait,jobs} from '@vagabond/domain/gm-civilian'
import { gmProtectedArmor } from '@vagabond/domain/gm-resolution'
import { Toast } from './Toast'
import { resolveEnemyDeath, type DeathStyle } from '@vagabond/domain/gm-remains'
import { GmWinterFacts } from './GmWinterFacts'
import { winterById } from '@vagabond/rulebook/gm-titio'
import { gmHarpyFlight } from '@vagabond/domain/gm-visual-status'
import { Sprite } from '../art/Sprite'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { memo, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { ArrowDown, ArrowLeft, ArrowUp, BookOpen, Copy, Flag, PencilLine, Plus, Trash2, Users } from 'lucide-react'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { addProfileEnemies, uniqueGmEnemyName } from '@vagabond/domain/gm-enemy-factory'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { actionType, creatureVariants, gmEncounterCreatureById, gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import type { GmEncounterCreature } from '@vagabond/rulebook/gm-creatures'
import { changeEnemyHp, gmLimits, nextGmId, patchGmEnemy, removeGmEnemy } from '@vagabond/domain/gm-table'
import { gmTacticalConditions } from '@vagabond/domain/gm-tactical-events'
import type { EncounterEdit, GmEncounter, GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { beastSize, beastStatText, creatureStatLabels } from './BeastReference'
import { BookPages } from './BookPages'
import { fold } from './controls'
import { GmCounters } from './GmCounters'
import { MechanicalText } from './MechanicalText'
import { GmInspectorFacts, GmInspectorGroup, GmInspectorIdentity, GmInspectorSection, gmParticipantInspectorId, participantDetails } from './GmParticipantInspector'
import type { GmInspectorView } from './GmParticipantInspector'
import { GmAppearance, GmAvatar, GmConditions, GmInspectorConditions, GmPresence, GmResource } from './GmParticipants'
import { GmActedButton, GmRoster, GmRosterStatus } from './GmRoster'
import { eligibleBestiaryCreature } from '@vagabond/domain/player-creatures'
import { creatureUses } from './CreatureReference'
import type { BestiaryUse } from './CreatureReference'
import { PlayDialog } from './PlayDialog'
import { gmCompactQuery } from './gm-compact'
import { displayName, useLanguage, useT } from './language'

export { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'

const profileSearch = gmEncounterCreatures.map((entry) => ({ entry, text: fold(`${entry.name} ${entry.original} ${entry.type} ${entry.source ?? ''}`),
  types: entry.type.split(/[ ()]+/) }))
const hitDiceOptions = [...new Set(gmEncounterCreatures.flatMap(({ hd }) => hd === null ? [] : [hd]))].sort((a, b) => a - b)

function GmEnemyFacts({ enemy, onMorale }: { enemy: GmEnemy; onMorale: () => void }) {
  const t = useT()
  const creature = enemy.profileId ? gmEncounterCreatureById.get(enemy.profileId) : undefined
  return <dl className="gm-enemy-stats">
    {creature?.hd != null && <div><dt>{t('DV', 'HD')}</dt><dd>{creature.hd}</dd></div>}
    <div><dt>{t('Armadura', 'Armor')}</dt><dd>{enemy.armor == null && !gmProtectedArmor(enemy) ? '—' : gmProtectedArmor(enemy)}</dd></div>
    <div><dt><button type="button" className="text-button" onClick={onMorale}>{t('Moral', 'Morale')}</button></dt><dd>{enemy.morale ?? '—'}</dd></div>
  </dl>
}

function GmEnemyAvatar({ enemy, npc }: { enemy: GmEnemy; npc: boolean }) {
  if(enemy.civilian)return <Sprite portrait={civilianPortrait(enemy.civilian)}/>
  return <GmAvatar name={enemy.name} color={enemy.color ?? (npc ? 'green' : 'red')}
    symbol={enemy.symbol ?? (npc ? 'person' : 'skull')} />
}

function GmEnemyHealth({ enemy, edit }: { enemy: GmEnemy; edit: EncounterEdit }) {
  const t = useT()
  return <GmResource value={enemy.hp} max={enemy.maxHp}
    change={(delta) => edit((current) => changeEnemyHp(current, enemy.id, delta), true, t('PV de criatura', 'Creature HP'))} />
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

const GmEnemyCard = memo(function GmEnemyCard({ enemy, npc, active, token, acted, integrated, expanded, edit, onSelect, onMorale,
  onActedChange, details }: {
  enemy: GmEnemy; npc: boolean; active: boolean; token?: GmToken; acted: boolean; integrated: boolean; expanded: boolean
  edit: EncounterEdit; onSelect: (id?: number, fromRoster?: boolean) => void; onMorale: () => void; onActedChange?: (id: number) => void; details?: ReactNode
}) {
  const lang=useLanguage()==='en'?1:0
  return <article className="gm-enemy" data-participant={`creature-${enemy.id}`} data-roster-id={enemy.id}
    data-selected={active} data-defeated={enemy.hp === 0 || undefined} aria-label={enemy.name}>
    <div className="gm-roster-card-heading">
      <button type="button" className="gm-enemy-title" aria-controls={integrated ? gmParticipantInspectorId : undefined}
        aria-label={enemy.name} aria-expanded={expanded} onClick={() => onSelect(!integrated && active ? undefined : enemy.id, true)}>
        {integrated && enemy.profileId ? <Sprite id={enemy.profileId} variant={enemy.variant} airborne={gmHarpyFlight(enemy.profileId, token?.movementMode)} /> : <GmEnemyAvatar enemy={enemy} npc={npc} />}
        <span>{enemy.name}
          {enemy.civilian?<small className="gm-job">{jobs[enemy.civilian.job][lang]}</small>:integrated && <GmRosterStatus hp={enemy.hp} maxHp={enemy.maxHp} conditions={enemy.conditions} acted={acted} token={token} />}
        </span>
      </button>
      <div className="gm-roster-card-status">
        <GmPresence placed={!!token} />
        {!integrated && onActedChange && <GmActedButton acted={acted} onToggle={() => onActedChange(enemy.id)} />}
      </div>
    </div>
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
  const winter=profileId?winterById.get(profileId)?.entry:undefined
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
      {winter?<GmWinterFacts entry={winter}/>:<><GmInspectorFacts items={[
        [t('Tamanho', 'Size'), beastSize(profile.size, language === 'en')],
        ...Object.entries(profile.stats).map(([key, value]) => [
          language === 'en' ? key : creatureStatLabels[key] ?? ({ Zone: 'Zona', Morale: 'Moral', '# Appearing': 'Quantidade' } as Record<string, string>)[key] ?? key,
          beastStatText(value, language === 'en'),
        ] as const),
      ]} />
      <BookPages pages={[profile.page]} /></>}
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
  return <ChoiceField className="field" label={t('Variante', 'Variant')}>
    <Selection value={value} onChange={(selectedValue) => onChange(Number(selectedValue))}>
      {variants.map(({ size, hp }, index) => <ChoiceOption value={index} key={size}>{beastSize(size, english)} · {hp} {t('PV', 'HP')}</ChoiceOption>)}
    </Selection>
  </ChoiceField>
}

export function GmSummonerHpField() {
  const t = useT()
  return <label className="field">{t('PV do invocador', 'Summoner HP')}
    <input name="summonerHp" type="number" min="2" max={gmLimits.number} required />
    <small>{t('O Ceifador recebe metade desses PV, arredondada para baixo.', 'The Grim Reaper gets half this HP, rounded down.')}</small>
  </label>
}

export function GmEnemies({ encounter, edit, selected, onSelect, onPlace, onMorale, npc = false, inspectorHost,
  inspectorOpen, onActedChange, tacticalPreview, tacticalEvents, inspectorView, markerControls }: {
  encounter: GmEncounter; edit: EncounterEdit; selected?: number; onSelect: (id?: number, fromRoster?: boolean) => void; onPlace: (id: number) => void
  onMorale: () => void; npc?: boolean
  inspectorHost?: HTMLElement | null; inspectorOpen?: boolean; onActedChange?: (id: number) => void
  tacticalPreview?: ReactNode
  tacticalEvents?: ReactNode
  inspectorView?: GmInspectorView
  markerControls?: ReactNode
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
      && (!profileUse || !entry.source && entry.hp !== null && eligibleBestiaryCreature(entry, profileUse))).map(({ entry }) => entry)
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
    edit((current) => editing ? patchGmEnemy(current, id, (enemy) => resolveEnemyDeath(enemy, item)) : { ...current, enemies: [...current.enemies, item] }, true,
      editing ? t('Edição de criatura', 'Creature edit') : t('Nova criatura', 'New creature'))
    onSelect(id)
    close()
  }
  const addProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    const fields = new FormData(event.currentTarget)
    const copies = Number(fields.get('copies'))
    const options = { summonerHp: Number(fields.get('summonerHp')), ally: fields.has('ally') }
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
      if (original && profileEntry) return addProfileEnemies(current, profileEntry.id, displayName(language, profileEntry), 1, enemy.variant, { resolvedHp: enemy.maxHp, ally: npc })
      return { ...current, enemies: [...current.enemies, { ...enemy, id, namedId: undefined, name: uniqueGmEnemyName(current.enemies, enemy.name),
        pendingResolution: undefined, lastResolution: undefined, moraleLeader: undefined }] }
    }, true, t('Duplicação de criatura', 'Creature duplication'))
    onSelect(id)
  }
  const full = encounter.enemies.length >= gmLimits.enemies
  const entries = encounter.enemies.filter((enemy) => (enemy.kind === 'npc') === npc)
  const participant = entries.find(({ id }) => id === selected)
  const heading = npc ? 'gm-npcs-heading' : 'gm-enemies-heading'
  const placed = useMemo(() => new Map(encounter.tokens.map(token => [token.enemyId, token])), [encounter.tokens])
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
    const manage = !inspectorView || inspectorView === 'manage'
    const tactical = !inspectorView || inspectorView === 'tactical'
    const creature = enemy.profileId ? gmEncounterCreatureById.get(enemy.profileId) : undefined
    const mapAction = <button className="gm-button" type="button" disabled={!hasMarker && encounter.tokens.length >= gmLimits.tokens}
      onClick={() => onPlace(enemy.id)}><Flag size={14} aria-hidden="true" />
      {hasMarker ? t('Selecionar no mapa', 'Select on map') : t('Colocar no mapa', 'Place on map')}
    </button>
    if(enemy.civilian)return <CivilianInspector key={enemy.id} enemy={enemy} edit={edit} encounter={encounter} token={placed.get(enemy.id)} place={mapAction} remove={()=>remove(enemy)}>
      <GmEnemyConditions enemy={enemy} edit={edit} inspector />
      {manage&&<details><summary>{t('Pontos de vida','Hit points')}</summary><GmEnemyHealth enemy={enemy} edit={edit}/></details>}
    </CivilianInspector>
    const editAction = <button className="gm-button" type="button" onClick={() => {
        setEditing(enemy); setDialog('custom')
      }}><PencilLine size={15} aria-hidden="true" />{npc ? t('Editar NPC', 'Edit NPC') : t('Editar inimigo', 'Edit enemy')}
    </button>
    const deathControl = (manage || tactical) && enemy.hp === 0 && <GmInspectorGroup title={t('Estado no mapa', 'Map state')}>
          {enemy.remains && <ChoiceField className="field" label={t('Restos', 'Remains')}>
            <Selection value={enemy.remains} onChange={style => edit(current =>
              patchGmEnemy(current, enemy.id, item => item.remains ? { ...item, remains: style as DeathStyle } : item),
              true, t('Aparência dos restos', 'Remains appearance'))}>
              <ChoiceOption value="natural">{t('Natural', 'Natural')}</ChoiceOption>
              <ChoiceOption value="fire">{t('Fogo · cinzas', 'Fire · ashes')}</ChoiceOption>
              <ChoiceOption value="cold">{t('Frio · gelo', 'Cold · ice')}</ChoiceOption>
              <ChoiceOption value="acid">{t('Ácido · gosma', 'Acid · goo')}</ChoiceOption>
            </Selection>
          </ChoiceField>}
          <button type="button" className="gm-button" onClick={() => edit(current =>
            patchGmEnemy(current, enemy.id, item => item.hp ? item : { ...item, remains: item.remains ? undefined : 'natural' }),
            true, t('Estado no mapa', 'Map state'))}>
            {enemy.remains ? t('Restaurar miniatura', 'Restore miniature') : t('Confirmar morte', 'Confirm death')}
          </button>
        </GmInspectorGroup>
    return <div key={enemy.id} className="gm-enemy-detail">
      {integrated && <>
        <GmInspectorIdentity avatar={enemy.profileId ? <Sprite id={enemy.profileId} variant={enemy.variant} airborne={gmHarpyFlight(enemy.profileId, placed.get(enemy.id)?.movementMode)} /> : <GmEnemyAvatar enemy={enemy} npc={npc} />} name={enemy.name} hostile={!npc}
          subtitle={[npc ? t('NPC ou aliado', 'NPC or ally') : t('Inimigo', 'Enemy'), enemy.group].filter(Boolean).join(' · ')}
          status={<>
            <GmPresence placed={hasMarker} onSelect={tactical ? () => onPlace(enemy.id) : undefined} />
            {tactical && onActedChange && <GmActedButton acted={acted.has(enemy.id)} onToggle={() => onActedChange(enemy.id)} />}
          </>} />
        {tactical && <>
          {!hasMarker && <div className="gm-inspector-buttons">{mapAction}</div>}
          <div className="gm-inspector-combat">
            <div className="gm-inspector-resources">
              <div className="gm-hero-resource"><span>{t('PV', 'HP')}</span><GmEnemyHealth enemy={enemy} edit={edit} /></div>
            </div>
            <GmInspectorFacts items={[
              [t('Armadura', 'Armor'), enemy.armor == null && !gmProtectedArmor(enemy) ? '—' : gmProtectedArmor(enemy)],
              [t('DV', 'HD'), creature?.hd ?? '—'],
              [<button type="button" className="text-button" onClick={onMorale}>{t('Moral', 'Morale')}</button>, enemy.morale ?? '—'],
            ]} />
          </div>
          {deathControl}
          {tacticalPreview}
          <GmEnemyConditions enemy={enemy} edit={edit} inspector />
          {tacticalEvents}
          <GmCounters counters={enemy.counters} compact onChange={(apply) => edit((current) =>
            patchGmEnemy(current, enemy.id, (item) => ({ ...item, counters: apply(item.counters ?? []) })), true, t('Contador de criatura', 'Creature counter'))} />
        </>}
      </>}
      {showProfile && <GmCreatureActions profileId={enemy.profileId} manual={enemy.attacks} />}
      {showProfile && enemy.notes && <GmInspectorGroup title={t('Anotações', 'Notes')}><p className="gm-preline">{enemy.notes}</p></GmInspectorGroup>}
      {!integrated && <div className="gm-inspector-buttons">{mapAction}{editAction}</div>}
      {(!integrated || !tactical) && deathControl}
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
      <button className="gm-button gm-add-participant" type="button" disabled={full} onClick={() => setDialog('custom')}
        aria-label={npc ? 'NPC' : t('Novo', 'New')} title={npc ? t('Adicionar NPC', 'Add NPC') : t('Adicionar inimigo', 'Add enemy')}>
        <Plus size={15} aria-hidden="true" /><span>{npc ? 'NPC' : t('Novo', 'New')}</span></button>
      {!npc && <button className="gm-button" type="button" disabled={full} onClick={() => {
        setQuery(''); setHd(''); setProfileType(''); setProfileUse(''); setProfileId(''); setShown(20); setDialog('bestiary')
      }}><BookOpen size={15} aria-hidden="true" />{t('Bestiário', 'Bestiary')}</button>}
    </div>
    {entries.length === 0 && <p className="quiet">{npc ? t('Nenhum NPC neste encontro.', 'No NPCs in this encounter.') : t('Nenhum inimigo neste encontro.', 'No enemies in this encounter.')}</p>}
    <GmRoster items={entries} selected={selected} render={(enemy) => {
      const active = selected === enemy.id
      return <GmEnemyCard key={enemy.id} enemy={enemy} npc={npc} active={active} token={placed.get(enemy.id)} acted={acted.has(enemy.id)}
        integrated={integrated} expanded={active && (!integrated || inspectorOpen === true)} edit={edit} onSelect={onSelect}
        onMorale={onMorale} onActedChange={onActedChange} details={!integrated && active ? enemyDetails(enemy) : undefined} />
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
          <ChoiceField className="field" label={t('Consultar', 'Use')}><Selection value={profileUse} onChange={(selectedValue) => { setProfileUse(selectedValue as BestiaryUse | ''); setProfileId(''); setShown(20) }}>
            <ChoiceOption value="">{t('Todas as criaturas', 'All creatures')}</ChoiceOption>
            {Object.entries(creatureUses).map(([value, name]) => <ChoiceOption value={value} key={value}>{name[language === 'en' ? 1 : 0]}</ChoiceOption>)}
          </Selection></ChoiceField>
          <ChoiceField className="field" label={t('Tipo', 'Type')}><Selection value={profileType} onChange={(selectedValue) => { setProfileType(selectedValue); setProfileId(''); setShown(20) }}>
            <ChoiceOption value="">{t('Qualquer tipo', 'Any type')}</ChoiceOption>
            {[['Artificial', 'Artificial'], ['Beast', 'Fera'], ['Cryptid', 'Criptídeo'], ['Fae', 'Feérico'], ['Humanlike', 'Humanoide'], ['Outer', 'Extraplanar'], ['Primordial', 'Primordial'], ['Undead', 'Morto-vivo']]
              .map(([value, name]) => <ChoiceOption value={value} key={value}>{language === 'en' ? value : name}</ChoiceOption>)}
          </Selection></ChoiceField>
          <ChoiceField className="field" label={t('Dados de Vida', 'Hit Dice')}><Selection value={hd} onChange={(selectedValue) => { setHd(selectedValue); setProfileId(''); setShown(20) }}>
            <ChoiceOption value="">{t('Qualquer DV', 'Any HD')}</ChoiceOption>
            {hitDiceOptions.map((value) => <ChoiceOption key={value}>{value}</ChoiceOption>)}
          </Selection></ChoiceField>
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
                  : `${entry.hd} ${t('DV', 'HD')} · ${entry.hp} ${t('PV', 'HP')}`}{entry.source === 'icemark' && ' · Icemark'}{entry.source === 'titio' && ' · Titio do Doce'}</small>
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
            {profileError && <Toast severity="error" onDismiss={() => setProfileError(false)}>{t('Não foi possível adicionar a criatura. Revise os valores informados.', 'Could not add the creature. Check the entered values.')}</Toast>}
            <label className="field">{t('Cópias', 'Copies')}<input name="copies" type="number" min="1" required
              max={gmLimits.enemies - encounter.enemies.length} defaultValue="1" /></label>
            <label className="gm-map-check"><input type="checkbox" name="ally" />{t('Adicionar como aliado ou invocação', 'Add as an ally or summon')}</label>
            <label className="gm-map-check"><input type="checkbox" name="place" />{t('Posicionar a primeira cópia no mapa', 'Place the first copy on the map')}</label>
          </section>}
        </div>
      </form>
    </PlayDialog>}
  </section>
}
