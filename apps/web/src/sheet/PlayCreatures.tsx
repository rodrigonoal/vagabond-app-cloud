import { Sprite } from '../art/Sprite'
import { useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { ChevronDown, Minus, PawPrint, Plus } from 'lucide-react'
import { planConcentration } from '@vagabond/domain/concentration'
import {
  creatureNameLimit, creatureNoteLimit, creaturePerks, explosiveZombie, playCreatureProfiles,
  profilesForCreature, beastSpell, raiseSpell, summonFocus,
} from '@vagabond/domain/play-creatures'
import type { CreatureOrigin, PlayCreature, PlayCreatures, RaisedBody, RaisedGroup } from '@vagabond/domain/play-creatures'
import { currentResources, trackConcentration } from '@vagabond/domain/sheet-tracking'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { beastRuleText, beastSize, beastStatText, creatureActionDamage, creatureStatLabels, parseBeastAttack } from './beast-display'
import { Section, TextBlocks } from './controls'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { MechanicalParagraphs, MechanicalText } from './MechanicalText'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { CreaturePicker } from './CreaturePicker'

type Profile = NonNullable<ReturnType<typeof playCreatureProfiles.get>>

export function RaisedCreaturePicker({ level, explosive, bodies, onChange, beast = false, inline }: {
  level: number; explosive: boolean; beast?: boolean; inline?: boolean; bodies: RaisedBody[]; onChange: (entries: RaisedBody[]) => void
}) {
  const t = useT()
  const language = useLanguage()
  const spent = bodies.reduce((total, body) => total + (playCreatureProfiles.get(body.bodyId)?.hd ?? 0), 0)
  const profiles = profilesForCreature(beast ? 'beasts' : 'raised', level - spent)
  return <fieldset className="play-raised-picker">
    <legend>{beast ? t('Registrar feras invocadas', 'Record summoned Beasts') : t('Registrar mortos despertos', 'Record raised dead')}</legend>
    <p className="quiet">{beast ? t('DV das feras', 'Beast HD') : t('DV dos corpos', 'Corpse HD')} · <strong>{spent}/{level}</strong></p>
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
          {beast ? t(`Remover fera: ${name}`, `Remove Beast: ${name}`) : t(`Remover corpo: ${name}`, `Remove corpse: ${name}`)}
        </button>
      </div>
    })}
    {profiles.length > 0 && <CreaturePicker inline={inline} resetOnChoose label={beast ? t('Fera', 'Beast') : t('Corpo', 'Corpse')}
      prompt={beast ? t('Adicionar fera', 'Add Beast') : t('Adicionar corpo', 'Add corpse')} use={beast ? 'druid' : undefined}
      profiles={profiles} value="" onChange={(bodyId) => onChange([...bodies, { id: crypto.randomUUID(), bodyId, name: '' }])} />}
    {spent === level && <p className="quiet">{t('Limite de DV atingido para esta Conjuração.', 'HD limit reached for this Casting.')}</p>}
  </fieldset>
}

export function PlayCreatureRegistration({ origin, sheet, state, change, blocked, onClose }: SheetProps & {
  origin: CreatureOrigin; blocked: boolean; onClose: () => void
}) {
  const t = useT()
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
    <CreaturePicker label={t('Criatura', 'Creature')} profiles={profiles} value={profileId} onChange={setProfileId}
      use={origin === 'reanimated' ? undefined : origin} />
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

function CreatureCard({ entry, profile, kind, origin, skill, onChange, onRemove, actions, details }: {
  entry: PlayCreature; profile: Profile; kind: string; origin?: CreatureOrigin | 'homunculus'; skill?: string; onChange: (value: PlayCreature) => void
  onRemove: () => void; actions?: ReactNode; details?: ReactNode
}) {
  const t = useT()
  const language = useLanguage()
  const name = entry.name || displayName(language, profile)
  const rules = creatureActions[profile.id]
  const actionEntries = profile.beast?.actions.map((item) => beastRuleText(item[language])) ?? rules?.actions?.map((item) => item[language]) ?? []
  const creatureAbilities = profile.beast?.abilities.map((item) => beastRuleText(item[language])) ?? rules?.abilities?.map((item) => item[language]) ?? []
  const attacks: { name: string; damage?: string; tags: string[]; detail: string }[] = []
  const otherActions = []
  for (const { name, text } of actionEntries) {
    const [title, qualifier] = name.split(/\s+\[([^\]]+)\]$/, 2)
    const rule = [qualifier, text].filter(Boolean).join(' · ')
    const attack = parseBeastAttack(rule)
    const printed = creatureActionDamage(rule)
    if (attack) {
      attacks.push({ name: title, damage: printed?.damage, detail: attack.effect,
        tags: [attack.ranged ? t('À distância', 'Ranged') : t('Corpo a corpo', 'Melee'), ...attack.qualifiers] })
    } else if (printed) {
      attacks.push({ name: title, damage: printed.damage, tags: [printed.lead].filter(Boolean), detail: rule })
    } else {
      otherActions.push({ name: title, text: rule })
    }
  }
  const hp = profile.hp
  const armor = profile.stats.Armor && beastStatText(profile.stats.Armor, language === 'en')
    .replace(/ \[([^\]]+)\]/g, ' · $1')
  const facts = Object.entries(profile.stats).filter(([key]) => key !== 'Armor' && Object.hasOwn(creatureStatLabels, key))
  return <li className="play-creature-card" data-origin={origin}>
    <div className="play-creature-top">
      <div className="creature-identity"><Sprite id={profile.id} /><h3>{name}</h3><small className="quiet">{kind}{entry.name && ` · ${displayName(language, profile)}`}</small></div>
      <div className="play-creature-hp play-metric-steps" role="group" aria-label={t('Pontos de Vida', 'Hit Points')}>
        <button className="icon-action" type="button" disabled={entry.hp === 0}
          aria-label={t(`Reduzir PV: ${name}`, `Decrease HP: ${name}`)} onClick={() => onChange({ ...entry, hp: entry.hp - 1 })}>
          <Minus size={16} aria-hidden="true" /></button>
        <strong>{entry.hp}/{hp} {t('PV', 'HP')}</strong>
        <button className="icon-action" type="button" disabled={entry.hp === hp}
          aria-label={t(`Aumentar PV: ${name}`, `Increase HP: ${name}`)} onClick={() => onChange({ ...entry, hp: entry.hp + 1 })}>
          <Plus size={16} aria-hidden="true" /></button>
      </div>
    </div>
    <dl className="play-creature-facts">
      <div><dt>{t('DV', 'HD')}</dt><dd>{profile.hd}</dd></div>
      {armor && <div><dt>{t('Armadura', 'Armor')}</dt><dd>{armor}</dd></div>}
      {skill && <div><dt>{t('Teste', 'Check')}</dt><dd>{skill}</dd></div>}
    </dl>
    {(origin === 'companion' || origin === 'familiar' || origin === 'summon') && <p className="creature-command">
      {t('Comandar · use uma Ação ou abra mão do Movimento.', 'Command · use an Action or skip your Move.')}
      {origin === 'companion' && t(' Sem comando, ataca seus inimigos por instinto.', ' Without a command, it instinctively attacks your enemies.')}
    </p>}
    {actions && <div className="play-creature-actions">{actions}</div>}
    {attacks.length > 0 && <ul className="play-creature-attacks" aria-label={t('Ataques da criatura', 'Creature attacks')}>
      {attacks.map(({ name, damage, tags, detail }) => {
        const card = <>
          <strong className="play-attack-title">{name}</strong>
          {damage && <span className="play-creature-damage">{damage}</span>}
          {tags.length > 0 && <span className="play-attack-tags">
            {tags.map((item) => <span key={item}><MechanicalText interactive={false} text={item} /></span>)}
          </span>}
        </>
        return <li key={name}>{detail ? <details>
          <summary className="play-creature-attack">{card}<ChevronDown size={14} aria-hidden="true" /></summary>
          <div className="play-attack-details"><MechanicalParagraphs text={detail} /></div>
        </details> : <div className="play-creature-attack">{card}</div>}</li>
      })}
    </ul>}
    <TextBlocks entries={creatureAbilities} />
    <details className="reference play-creature-reference">
      <summary>{t('Detalhes da criatura', 'Creature details')}</summary>
      <div className="play-creature-reference-body">
        <dl className="play-creature-facts">
          {profile.size && <div><dt>{t('Tamanho', 'Size')}</dt><dd>{beastSize(profile.size, language === 'en')}</dd></div>}
          {facts.map(([key, value]) =>
            <div key={key}><dt>{t(creatureStatLabels[key], key)}</dt><dd>{beastStatText(value, language === 'en')}</dd></div>)}
        </dl>
        {otherActions.length > 0 && <dl className="play-creature-other-actions">
          {otherActions.map(({ name, text }) => <div key={name}>
            <dt>{name}</dt><dd><MechanicalParagraphs text={text} /></dd>
          </div>)}
        </dl>}
        {(!actionEntries.length && !creatureAbilities.length) && <small className="quiet">{t('Consulte a ficha no Bestiário.', 'See the Bestiary stat block')}</small>}
        {details}
        <button type="button" className="text-button play-creature-remove" onClick={onRemove}>{t('Remover da ficha', 'Remove from sheet')}</button>
      </div>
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
    return [<CreatureCard key={origin} entry={entry} profile={profile} kind={kind} origin={origin}
      skill={origin === 'reanimated' ? t('Arcanismo, Ofício ou Misticismo', 'Arcana, Craft or Mysticism')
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
  const homunculus = creatures.homunculus
  const construct = homunculus && playCreatureProfiles.get(homunculus.profileId)
  if (homunculus && construct) singles.push(<CreatureCard key="homunculus" entry={homunculus} profile={construct}
    kind={t('Homúnculo', 'Homunculus')} origin="homunculus" skill={skill('craft')}
    onChange={(entry) => update({ ...creatures, homunculus: entry })}
    onRemove={() => update({ ...creatures, homunculus: undefined })} />)
  const groups = (['raised', 'beasts'] as const).flatMap((kind) => (creatures[kind] ?? []).map((group) => ({ kind, ...group })))
  const changeRaised = (group: typeof groups[number], entries: RaisedGroup['creatures']) => {
    const { kind, id } = group
    const remaining = creatures[kind]?.flatMap((entry) => entry.id !== id ? [entry] : entries.length ? [{ ...entry, creatures: entries }] : [])
    update({ ...creatures, [kind]: remaining?.length ? remaining : undefined },
      !entries.length && group.sustained ? active.filter((entry) => entry !== (kind === 'beasts' ? beastSpell : raiseSpell)) : undefined)
  }
  const boomGroup = groups.find(({ id }) => id === exploding?.groupId)
  const boom = boomGroup?.creatures.find(({ id }) => id === exploding?.bodyId)
  if (!singles.length && !groups.length) return null
  return <Section id="criaturas-jogo" title={t('Criaturas', 'Creatures')} icon={<PawPrint size={19} aria-hidden="true" />}>
    {singles.length > 0 && <ul className="play-creature-list">{singles}</ul>}
    {groups.map((group) => <div className="play-raised-group" key={group.id}>
      <div className="play-creature-top">
        <div><h3>{group.kind === 'beasts' ? t('Feras invocadas', 'Summoned Beasts') : t('Mortos despertos', 'Raised dead')}</h3>
          <small className="quiet">{group.sustained ? t('Concentração', 'Focus') : t('Até o fim da Rodada', 'Until the end of the Round')}</small>
        </div>
        <button className="play-calculator-button" type="button" onClick={() => changeRaised(group, [])}>{t('Encerrar efeito', 'End effect')}</button>
      </div>
      <ul className="play-creature-list">{group.creatures.map((entry) => {
        const profile = statblock(entry, group.kind === 'raised')
        const explosive = entry.profileId === explosiveZombie
        return profile && <CreatureCard key={entry.id} entry={entry} profile={profile}
          kind={group.kind === 'beasts' ? t('Fera invocada', 'Summoned Beast')
            : explosive ? t('Cadáver Explosivo', 'Infesting Burst') : t('Morto desperto', 'Raised undead')} skill={skill(sheet.castingSkill)}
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
