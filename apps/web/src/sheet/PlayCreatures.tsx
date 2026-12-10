import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Minus, Plus } from 'lucide-react'
import { planConcentration } from '@vagabond/domain/concentration'
import {
  creatureNameLimit, creatureNoteLimit, creaturePerks, explosiveZombie, playCreatureProfiles,
  profilesForCreature, raiseSpell, summonFocus,
} from '@vagabond/domain/play-creatures'
import type { CreatureOrigin, PlayCreature, PlayCreatures, RaisedBody, RaisedGroup } from '@vagabond/domain/play-creatures'
import { currentResources, trackConcentration } from '@vagabond/domain/sheet-tracking'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { beastRuleText, beastStatText, creatureStatLabels } from './beast-display'
import { Section, SelectField } from './controls'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

type Profile = NonNullable<ReturnType<typeof playCreatureProfiles.get>>

export function RaisedCreaturePicker({ level, explosive, bodies, onChange }: {
  level: number; explosive: boolean; bodies: RaisedBody[]; onChange: (entries: RaisedBody[]) => void
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [profileId, setProfileId] = useState('')
  const spent = bodies.reduce((total, body) => total + (playCreatureProfiles.get(body.bodyId)?.hd ?? 0), 0)
  const profiles = profilesForCreature('raised', level - spent)
  const options = profiles.map((profile) =>
    ({ id: profile.id, name: displayName(language, profile), hint: `${profile.hd} ${t('DV', 'HD')}` }))
    .sort((a, b) => a.name.localeCompare(b.name, language))
  return <fieldset className="play-raised-picker">
    <legend>{t('Registrar mortos despertos', 'Record raised dead')}</legend>
    <p className="quiet">{t('DV dos corpos', 'Corpse HD')} · <strong>{spent}/{level}</strong></p>
    {bodies.map((body) => {
      const profile = playCreatureProfiles.get(body.bodyId)!
      const name = displayName(language, profile)
      const update = (patch: Partial<RaisedBody>) => onChange(bodies.map((entry) => entry.id === body.id ? { ...entry, ...patch } : entry))
      return <div className="play-raised-body" key={body.id}>
        <strong>{name} · {profile.hd} {t('DV', 'HD')}</strong>
        <label className="field"><span>{t('Nome (opcional)', 'Name (optional)')}</span>
          <input value={body.name} maxLength={creatureNameLimit} onChange={(event) => update({ name: event.target.value })} />
        </label>
        {explosive && <label className="check-field">
          <input type="checkbox" checked={!!body.explosive} onChange={(event) => update({ explosive: event.target.checked })} />
          {t('Erguer como Zumbi explosivo', 'Raise as a Boomer Zombie')}
        </label>}
        <button type="button" className="text-button" onClick={() => onChange(bodies.filter(({ id }) => id !== body.id))}>
          {t(`Remover corpo: ${name}`, `Remove corpse: ${name}`)}
        </button>
      </div>
    })}
    {options.length > 0 && <div className="play-raised-add">
      <SelectField id={field} label={t('Corpo', 'Corpse')} value={profileId} options={options} catalog onChange={setProfileId} />
      <button type="button" className="play-calculator-button" disabled={!profiles.some(({ id }) => id === profileId)} onClick={() => {
        onChange([...bodies, { id: crypto.randomUUID(), bodyId: profileId, name: '' }])
        setProfileId('')
      }}><Plus size={16} aria-hidden="true" />{t('Adicionar corpo', 'Add corpse')}</button>
    </div>}
    {spent === level && <p className="quiet">{t('Limite de DV atingido para esta Conjuração.', 'HD limit reached for this Casting.')}</p>}
  </fieldset>
}

export function PlayCreatureRegistration({ origin, sheet, state, change, blocked, onClose }: SheetProps & {
  origin: CreatureOrigin; blocked: boolean; onClose: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const saved = state.tracking?.creatures?.[origin]
  const [profileId, setProfileId] = useState(saved?.profileId ?? '')
  const [name, setName] = useState(saved?.name ?? '')
  const summon = origin === 'summon'
  const profiles = profilesForCreature(origin, sheet.level)
  const profile = profiles.find(({ id }) => id === profileId)
  const current = currentResources(sheet, state.tracking)
  const active = state.tracking?.concentration ?? []
  const focus = planConcentration(sheet, active, summonFocus)
  const alreadySummoned = state.tracking?.creatures?.summonActive && active.includes(summonFocus)
  const title = origin === 'companion' ? t('Registrar companheiro', 'Record companion')
    : origin === 'familiar' ? t('Invocar familiar', 'Summon familiar')
      : summon ? t('Invocar criatura', 'Summon creature') : t('Registrar Reanimador', 'Record Reanimator')
  const canSummon = summon && profile && !blocked && !alreadySummoned && focus.next && (current.mana ?? 0) >= profile.hd
  const save = (invoke: boolean) => {
    if (!profile || !sheet.countPerk(creaturePerks[origin]) || (invoke && !canSummon) || (summon && alreadySummoned)) return
    const prior = summon && saved?.profileId === profile.id ? saved : undefined
    const entry = { ...prior, profileId: profile.id, name: name.trim(), hp: invoke && !prior?.hp ? profile.hp : prior?.hp ?? profile.hp }
    const tracking = invoke && focus.next ? trackConcentration(state.tracking, focus.next) : state.tracking
    change({ tracking: { ...tracking, ...(invoke && { mana: (current.mana ?? 0) - profile.hd }),
      creatures: { ...tracking?.creatures, [origin]: entry, ...(invoke && { summonActive: true as const }) } } })
    onClose()
  }
  return <PlayDialog title={title} open onClose={onClose} footer={<>
    {summon && <Button disabled={!profile || alreadySummoned} onClick={() => save(false)}>{t('Guardar escolha do ritual', 'Save ritual choice')}</Button>}
    <Button variant="contained" disabled={summon ? !canSummon : !profile} onClick={() => save(summon)}>
      {summon ? t('Invocar', 'Summon') : title}{summon && profile && ` · ${profile.hd} Mana`}
    </Button>
  </>}>
    <p className="quiet">{origin === 'companion'
      ? t('Registre uma Fera não hostil depois de treiná-la. Um novo companheiro substitui o anterior.',
        'Record a non-hostile Beast after training it. A new companion replaces the previous one.')
      : origin === 'familiar' ? t('Escolha um Ser Pequeno de 1 DV após o ritual. Ele substitui o Familiar anterior e não ocupa Concentração.',
        'Choose a Small Being with 1 HD after the ritual. It replaces the previous Familiar and does not take up Focus.')
      : summon ? t('Escolha o Ser do ritual. Invocá-lo inicia Concentração; mantê-lo custa 1 Mana por Turno.',
        'Choose the Being from the ritual. Summoning it starts Focus; keeping it costs 1 Mana each Turn.')
        : t('Registre o corpo após o ritual. Ele substitui o morto anterior e não ocupa Concentração.',
          'Record the corpse after the ritual. It replaces the previous undead and does not take up Focus.')}</p>
    <SelectField id={field} label={t('Criatura', 'Creature')} value={profileId} onChange={setProfileId} catalog
      options={profiles.map((entry) => ({ id: entry.id, name: displayName(language, entry), hint: `${entry.hd} ${t('DV', 'HD')}` }))
        .sort((a, b) => a.name.localeCompare(b.name, language))} />
    <label className="field"><span>{t('Nome (opcional)', 'Name (optional)')}</span>
      <input value={name} maxLength={creatureNameLimit} onChange={(event) => setName(event.target.value)} />
    </label>
    {summon && (alreadySummoned || blocked || focus.replaces || (profile && !canSummon)) && <p className="quiet" role="status">{
      alreadySummoned ? t('Dispense a invocação ativa antes de trocá-la.', 'Dismiss the active summon before changing it.')
        : blocked ? t('Um Estado impede a Concentração.', 'A Condition prevents Focus.')
          : profile && !canSummon ? t('Mana insuficiente para invocar.', 'Not enough Mana to summon.')
            : t('Invocar encerra a Concentração anterior.', 'Summoning ends previous Focus.')
    }</p>}
  </PlayDialog>
}

function CreatureCard({ entry, profile, kind, skill, onChange, onRemove, actions, details }: {
  entry: PlayCreature; profile: Profile; kind: string; skill?: string; onChange: (value: PlayCreature) => void
  onRemove: () => void; actions?: ReactNode; details?: ReactNode
}) {
  const t = useT()
  const language = useLanguage()
  const name = entry.name || displayName(language, profile)
  const rules = creatureActions[profile.id]
  const groups = [
    [t('Ações', 'Actions'), profile.beast?.actions.map((item) => beastRuleText(item[language])) ?? rules?.actions?.map((item) => item[language])],
    [t('Habilidades', 'Abilities'), profile.beast?.abilities.map((item) => beastRuleText(item[language])) ?? rules?.abilities?.map((item) => item[language])],
  ] as const
  const hp = profile.hp
  return <li className="play-creature-card">
    <div className="play-creature-top">
      <div><h3>{name}</h3><small className="quiet">{kind}{entry.name && ` · ${displayName(language, profile)}`}</small></div>
      <div className="play-creature-hp">
        <button className="icon-action" type="button" disabled={entry.hp === 0}
          aria-label={t(`Reduzir PV: ${name}`, `Decrease HP: ${name}`)} onClick={() => onChange({ ...entry, hp: entry.hp - 1 })}>
          <Minus size={16} aria-hidden="true" /></button>
        <strong>{entry.hp}/{hp} {t('PV', 'HP')}</strong>
        <button className="icon-action" type="button" disabled={entry.hp === hp}
          aria-label={t(`Aumentar PV: ${name}`, `Increase HP: ${name}`)} onClick={() => onChange({ ...entry, hp: entry.hp + 1 })}>
          <Plus size={16} aria-hidden="true" /></button>
      </div>
    </div>
    <p className="quiet play-creature-facts">
      {[`${profile.hd} ${t('DV', 'HD')}`, profile.stats.Armor && `${t('Armadura', 'Armor')} ${beastStatText(profile.stats.Armor, language === 'en')}`, skill].filter(Boolean).join(' · ')}
    </p>
    {actions && <div className="play-creature-actions">{actions}</div>}
    <details>
      <summary>{t('Ações e regras', 'Actions and rules')}</summary>
      <dl className="reference-facts">{Object.entries(profile.stats).filter(([key]) => key !== 'Armor').map(([key, value]) =>
        <div key={key}><dt>{t(creatureStatLabels[key] ?? key, key)}</dt><dd>{beastStatText(value, language === 'en')}</dd></div>)}</dl>
      {groups.map(([label, entries]) => entries && entries.length > 0 && <div key={label}>
        <strong>{label}</strong>
        <dl className="reference-abilities">{entries.map(({ name, text }) => <div key={`${name}/${text}`}>
          <dt><MechanicalText text={name} /></dt><dd><MechanicalText text={text} /></dd>
        </div>)}</dl>
      </div>)}
      {(!groups[0][1]?.length && !groups[1][1]?.length) && <p className="quiet">{t('Consulte a ficha no Bestiário.', 'See the Bestiary stat block')}</p>}
      {details}
      <button type="button" className="text-button" onClick={onRemove}>{t('Remover da ficha', 'Remove from sheet')}</button>
    </details>
  </li>
}

export function PlayCreaturesPanel({ sheet, state, change }: SheetProps) {
  const t = useT()
  const language = useLanguage()
  const [exploding, setExploding] = useState<{ groupId: string; bodyId: string }>()
  const tracking = state.tracking
  const creatures = tracking?.creatures
  if (!creatures) return null
  const active = tracking?.concentration ?? []
  const update = (next: PlayCreatures, focus?: readonly string[]) => {
    const base = { ...tracking, creatures: next }
    change({ tracking: focus ? trackConcentration(base, focus) : base })
  }
  const skill = (id: typeof sheet.castingSkill) => {
    const entry = sheet.skillList.find((candidate) => id === candidate.id)
    return entry && [language === 'en' ? englishSkills[entry.id] : entry.name, entry.difficulty ?? undefined].filter((value) => value !== undefined).join(' ')
  }
  const statblock = (entry: PlayCreature, undead: boolean) => {
    const profile = playCreatureProfiles.get(entry.profileId)
    if (!profile || !undead) return profile
    const add = (key: 'Senses' | 'Immune' | 'Status Immunities', value: string) => {
      const original = profile.stats[key]
      return original?.includes(value) ? original : [original, value].filter(Boolean).join(', ')
    }
    return { ...profile, stats: { ...profile.stats, Senses: add('Senses', 'Darksight'), Immune: add('Immune', 'Poison'),
      'Status Immunities': add('Status Immunities', 'Sickened') } }
  }
  const singles = (['companion', 'familiar', 'summon', 'reanimated'] as const).flatMap((origin) => {
    const entry = creatures[origin]
    const profile = entry && statblock(entry, origin === 'reanimated')
    if (!entry || !profile || !sheet.countPerk(creaturePerks[origin]) || (origin === 'summon' && !creatures.summonActive)) return []
    const kind = origin === 'companion' ? t('Companheiro animal', 'Animal Companion')
      : origin === 'familiar' ? t('Familiar', 'Familiar')
        : origin === 'summon' ? t('Ser invocado', 'Summoned Being') : t('Morto de Reanimador', 'Reanimator’s undead')
    const endSummon = (next: PlayCreature) => update({ ...creatures, summon: next, summonActive: undefined }, active.filter((id) => id !== summonFocus))
    return [<CreatureCard key={origin} entry={entry} profile={profile} kind={kind}
      skill={origin === 'reanimated' ? t('Testes: Arcanismo, Ofício ou Misticismo', 'Checks: Arcana, Craft or Mysticism')
        : skill(origin === 'companion' ? 'survival' : sheet.castingSkill)}
      onChange={(next) => origin === 'summon' && next.hp === 0 ? endSummon(next)
        : update({ ...creatures, [origin]: origin === 'familiar' && next.hp === 0 ? undefined : next })}
      onRemove={() => origin === 'summon' ? endSummon(entry) : update({ ...creatures, [origin]: undefined })}
      details={origin === 'summon' &&
        <label className="field"><span>{t('Usos e recargas', 'Uses and recharges')}</span>
          <input placeholder={t('Anotação opcional', 'Optional note')} maxLength={creatureNoteLimit} value={entry.uses ?? ''}
            onChange={(event) => update({ ...creatures, summon: { ...entry, uses: event.target.value } })} />
        </label>} />]
  })
  const groups = creatures.raised ?? []
  const changeRaised = (group: RaisedGroup, entries: RaisedGroup['creatures']) => {
    const raised = groups.flatMap((entry) => entry.id !== group.id ? [entry] : entries.length ? [{ ...group, creatures: entries }] : [])
    update({ ...creatures, raised: raised.length ? raised : undefined },
      !entries.length && group.sustained ? active.filter((id) => id !== raiseSpell) : undefined)
  }
  const boomGroup = groups.find(({ id }) => id === exploding?.groupId)
  const boom = boomGroup?.creatures.find(({ id }) => id === exploding?.bodyId)
  if (!singles.length && !groups.length) return null
  return <Section id="criaturas-jogo" title={t('Criaturas', 'Creatures')}>
    {singles.length > 0 && <ul className="play-creature-list">{singles}</ul>}
    {groups.map((group) => <div className="play-raised-group" key={group.id}>
      <div className="play-creature-top"><strong>{t('Mortos despertos', 'Raised dead')}</strong>
        <button className="text-button" type="button" onClick={() => changeRaised(group, [])}>{t('Encerrar efeito', 'End effect')}</button>
      </div>
      <p className="quiet">{group.sustained ? t('Mantidos por Concentração.', 'Sustained by Focus.')
        : t('Até o fim da Rodada; encerre o efeito na ficha quando terminar.', 'Until the end of the Round; end the effect on the sheet when it expires.')}</p>
      <ul className="play-creature-list">{group.creatures.map((entry) => {
        const profile = statblock(entry, true)
        const explosive = entry.profileId === explosiveZombie
        return profile && <CreatureCard key={entry.id} entry={entry} profile={profile}
          kind={explosive ? t('Cadáver Explosivo', 'Infesting Burst') : t('Morto desperto', 'Raised undead')} skill={skill(sheet.castingSkill)}
          onChange={(next) => changeRaised(group, group.creatures.map((item) => item.id === entry.id ? { ...item, ...next } : item))}
          onRemove={() => changeRaised(group, group.creatures.filter(({ id }) => id !== entry.id))}
          actions={explosive && <button className="play-calculator-button" type="button" disabled={entry.hp === 0} aria-haspopup="dialog"
            onClick={() => setExploding({ groupId: group.id, bodyId: entry.id })}>{t('Explodir', 'Boom')}</button>} />
      })}</ul>
    </div>)}
    {boom && boomGroup && <PlayDialog title={t('Explodir', 'Boom')} open onClose={() => setExploding(undefined)} footer={
      <Button variant="contained" onClick={() => {
        changeRaised(boomGroup, boomGroup.creatures.filter(({ id }) => id !== boom.id))
        setExploding(undefined)
      }}>{t('Confirmar e remover zumbi', 'Confirm and remove zombie')}</Button>
    }>
      {creatureActions[explosiveZombie]?.actions?.map((entry) => <p key={entry[language].name}><MechanicalText text={entry[language].text} /></p>)}
    </PlayDialog>}
  </Section>
}
