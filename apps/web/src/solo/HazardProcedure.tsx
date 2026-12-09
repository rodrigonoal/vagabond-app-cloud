import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { PhysicalDungeonDice } from './DungeonPassages'
import { dungeonTrap } from './icemark-traps'
import { wildernessHazardFatigue } from './icemark-wilderness-supplies'
import { CheckDice } from './CheckDice'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { terrainAt, wildernessHazardSpec } from './engine'
import { hazardFailures, hazardReady, hazardSummary, nextHazardActor } from './hazards'
import type { HazardActor, HazardDie, HazardSetup } from './hazards'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'

const rollHazardDamage = (sides: HazardDie, count: number) => sides === 3
  ? Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1)
  : rollQuickDice([{ sides, count }]).groups[0]!.dice.map(chain => chain[0]!)

type Send = (command: Command) => Promise<boolean>
export type ConfirmHazard = (survive: string[]) => Promise<boolean>

export function hazardActors(state: SoloState, heroes: HeroLink[], avalanche: boolean, exposed = state.party, poison = false): HazardActor[] | undefined {
  const actors: HazardActor[] = []
  for (const id of exposed) {
    const hero = heroes.find(candidate => candidate.id === id)
    if (!hero) return
    if (hero.hp === 0) continue
    if (!hero.hp || hero.maxHp === null || hero.saves?.reflex == null) return
    const conditions = hero.conditionIds ?? []
    const autoFail = conditions.some(condition => condition === 'incapacitated' || condition === 'unconscious' || condition === 'paralyzed')
    const ignoreHinder = hero.ancestry === 'halfling' || hero.ancestry === 'goblin'
    const hinder = conditions.includes('prone') && !ignoreHinder
    actors.push({ hero: id, hp: hero.hp, maxHp: hero.maxHp, armor: Math.max(0, hero.armor ?? 0), reflex: hero.saves.reflex,
      luck: hero.luck ?? 0, autoFail: autoFail ? true : undefined, hinder: hinder ? true : undefined,
      favor: avalanche && hero.naturalHazardFavor || poison && hero.poisonSaveFavor ? true : undefined, keepHighest: hero.heroClass === 'dancer' ? true : undefined,
      ignoreHinder: ignoreHinder ? true : undefined, immuneToSickness: hero.immuneToSickness ? true : undefined })
  }
  return actors
}

export function HazardPreparation({ state, heroes, send, close }: { state: SoloState; heroes: HeroLink[]; send: Send; close?: () => void }) {
  const t = useT()
  const terrain = terrainAt(state)
  const wilderness = wildernessHazardSpec(state)
  const avalanche = wilderness ? !!wilderness.avalanche : terrain === 'mountain'
  const name = wilderness ? t(...wilderness.title) : avalanche ? 'Avalanche' : terrain === 'forest' ? t('Queda de galhos', 'Falling branches')
    : terrain === 'hill' ? t('Deslizamento de pedras', 'Rockslide') : t('Colapso do solo', 'Ground collapse')
  const [saving, setSaving] = useState(false)
  const [recipient, setRecipient] = useState('')
  const direct = !!wilderness?.directHit
  const fixedVictim = wilderness?.victim
  const sides = wilderness?.sides ?? 6
  const exposed = fixedVictim ? [fixedVictim] : direct || wilderness?.exposesSearchParty ? state.pending?.wildernessSupply?.members : undefined
  const company = hazardActors(state, heroes, avalanche, exposed)
  const victim = company?.find(actor => actor.hero === recipient) ?? company?.[0]
  const leastAgile = wilderness?.leastAgile && company?.reduce<HazardActor | undefined>(
    (least, actor) => !least || actor.reflex > least.reflex ? actor : least, undefined)
  const actors = direct ? victim && [{ ...victim, autoFail: true as const }] : leastAgile ? [leastAgile] : company
  return <section className="solo-procedure">
    <strong>{name} · 1d{sides}</strong>
    {wilderness && <p>{t(...wilderness.description)}</p>}
    {fixedVictim && <p>{heroes.find(hero => hero.id === fixedVictim)?.name}</p>}
    {direct && !fixedVictim && company?.length ? <label className="field">{t('Quem recebe o golpe?', 'Who takes the hit?')}
      <select value={victim?.hero ?? ''} disabled={saving} onChange={event => setRecipient(event.currentTarget.value)}>
        {company.map(actor => <option key={actor.hero} value={actor.hero}>
          {heroes.find(hero => hero.id === actor.hero)?.name ?? actor.hero}
        </option>)}
      </select>
    </label> : !direct && <p>{t('A Mesa rola o dano uma vez. Cada integrante exposto rola Reflexos para evitar o impacto.',
      'The table rolls damage once. Each exposed member rolls Reflex to avoid the impact.')}</p>}
    {!actors?.length && <p className="quiet">{direct ? t('Confira as fichas vinculadas.', 'Check the linked sheets.')
      : t('Confira as fichas vinculadas e a resistência de Reflexos.', 'Check the linked sheets and their Reflex Saves.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" type="button" disabled={saving || !actors?.length} onClick={async () => {
        if (!actors?.length) return
        setSaving(true)
        const faces = rollHazardDamage(sides, 1)
        const hazard: HazardSetup = { name, count: 1, sides, avalanche: avalanche ? true : undefined, actors, faces }
        try { if (await send({ type: 'beginHazard', hazard })) close?.() } finally { setSaving(false) }
      }}>{state.pending?.hungryMire ? t('Rolar dano dos espinhos · d3', 'Roll thorn damage · d3')
        : wilderness?.venom ? t('Rolar dano da cobra · d6', 'Roll snake damage · d6')
        : fixedVictim ? t('Rolar dano da mordida · d3', 'Roll bite damage · d3')
        : direct ? t('Rolar o dano da faca · d6', 'Roll knife damage · d6')
        : t('Revelar dano e enfrentar o perigo', 'Reveal damage and face the hazard')}</button>
      {close && <button className="button" type="button" onClick={close}>{t('Voltar às ações', 'Back to actions')}</button>}
    </div>
  </section>
}

export function HazardProcedure({ state, heroes, headingId, send, confirm, rerollLuck }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: Send; confirm: ConfirmHazard; rerollLuck: RerollLuck
}) {
  const t = useT()
  const hazard = state.pending!.hazard!
  const trap = dungeonTrap(state.pending?.survey?.trap)
  const wilderness = wildernessHazardSpec(state)
  const title = trap ? t(...trap.name) : wilderness ? t(...wilderness.title) : hazard.name
  const actor = nextHazardActor(hazard)
  const direct = hazard.directHit || !!trap && !trap.save
  const ready = hazardReady(hazard)
  const fatigue = ready ? wildernessHazardFatigue(wilderness, hazard) : 0
  const [survive, setSurvive] = useState<string[]>(hazard.review?.survive ?? [])
  const [busy, setBusy] = useState(false)
  const heroName = (id: string) => heroes.find(hero => hero.id === id)?.name ?? id
  const action = async (sendAction: () => Promise<boolean>) => {
    if (busy) return
    setBusy(true)
    try { await sendAction() } finally { setBusy(false) }
  }
  const die = (hazard.count === 1 ? '' : hazard.count) + 'd' + hazard.sides
  const showDamage = hazard.faces !== undefined
  const members = hazardSummary(hazard).map((member, index) => {
    const hero = heroes.find(candidate => candidate.id === member.hero)
    const applied = !!hazard.review && hero?.combatReceipts?.includes(hazard.review.key + '-' + index)
    return { ...member, luck: applied ? member.luck : hero?.luck ?? member.luck }
  })
  const plotArmor = survive.filter(id => members.some(member => member.hero === id && member.lethal && member.luck > 1))
  if (state.pending?.luckReroll) return <div className="solo-procedure">
    <h2 id={headingId}>{title}</h2>
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
  </div>
  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{title}</h2>
    {trap && <p className="quiet">T48 · d10 · {state.pending?.survey?.trap}</p>}
    <p>{hazard.directHit ? t(`O golpe causa ${die} de dano, reduzido pela Armadura de quem foi atingido.`,
      `The hit deals ${die} damage, reduced by the target’s Armor.`) : trap && !trap.save
      ? hazard.poison ? t('Quem tentou desarmar fica Enjoado pelo veneno.', 'The disarmer is Sickened by the poison.')
        : t('Quem tentou desarmar sofre d6 de dano, reduzido pela própria Armadura.', 'The disarmer takes d6 damage, reduced by their Armor.')
      : hazard.poison ? t('Cada integrante exposto testa Reflexos. Quem falhar fica Enjoado pelo veneno.',
        'Each exposed member makes a Reflex Save. Anyone who fails is Sickened by the poison.')
        : t('Cada integrante exposto testa Reflexos. Quem falhar sofre o dano do perigo, reduzido pela própria Armadura.',
          'Each exposed member makes a Reflex Save. On failure, take the hazard’s damage, reduced by the member’s Armor.')}</p>
    {showDamage && <p role="status">{t('Dano rolado', 'Damage rolled')} · {die} · {hazard.faces?.join(' + ')}</p>}
    {actor && <CheckDice key={actor.hero} kind="hazard" keepHighest={actor.keepHighest} ignoreHinder={actor.ignoreHinder}
      initialMode={actor.hinder && !actor.favor ? 'hinder' : actor.favor && !actor.hinder ? 'favor' : 'normal'}
      actors={[{ id: actor.hero, name: heroName(actor.hero), difficulty: actor.reflex }]}
      label={t('Rolar Reflexos', 'Roll Reflex')} physical={!!trap} onRoll={roll => send({ type: 'checkRoll', roll })} />}
    <ul className="solo-records" aria-label={direct ? t('Dano por integrante', 'Damage by company member') : t('Resistências da companhia', 'Company Saves')}>
      {members.filter(member => member.passed !== undefined).map(member => <li key={member.hero}>
        <strong>{heroName(member.hero)}</strong>
        <p>{member.autoFail ? direct ? t('Exposição direta', 'Direct exposure') : t('Falha automática em Reflexos', 'Automatic Reflex failure')
          : `${member.save!.d20s ? `2d20 ${member.save!.d20s.join(', ')} → ` : ''}${member.save!.d20}${member.save!.adjustment ? (member.save!.adjustment < 0 ? ' − ' : ' + ') + Math.abs(member.save!.adjustment) : ''} / ${member.reflex}`}
          {' · '}{member.passed ? t('Evitou o perigo', 'Avoided the hazard') : member.sickened ? t('Enjoado pelo veneno', 'Sickened by poison')
            : direct ? t('Atingido', 'Hit') : t('Falhou', 'Failed')}
          {member.passed === false && hazard.poison && member.immuneToSickness && ' · ' + t('Imune a Enjoado', 'Immune to Sickened')}
          {showDamage && member.harm > 0 && ` · ${member.before} → ${plotArmor.includes(member.hero) ? Math.min(member.maxHp, member.luck - 1) : member.after} ${t('PV', 'HP')}`}</p>
        {member.passed === false && !member.autoFail && (!showDamage || hazard.announcedDamage) && <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} actor={member.hero} />}
        {ready && member.lethal && member.luck > 1 && <label className="solo-check-label">
          <input type="checkbox" checked={plotArmor.includes(member.hero)} disabled={busy || !!hazard.review}
            onChange={event => setSurvive(ids => event.target.checked ? [...ids, member.hero] : ids.filter(id => id !== member.hero))} />
          {t('Gastar 1 Sorte em Armadura de Enredo', 'Spend 1 Luck on Plot Armor')}
        </label>}
      </li>)}
    </ul>
    {fatigue > 0 && <p role="status">{t(`Cada integrante exposto ganha ${fatigue} Fadiga.`, `Each exposed member gains ${fatigue} Fatigue.`)}</p>}
    {hazard.review && plotArmor.length < survive.length && <p role="status">{t('A Sorte atual já não permite a Armadura de Enredo escolhida. Confira os PV previstos antes de concluir.',
      'Current Luck can no longer pay for the chosen Plot Armor. Review the resulting HP before finishing.')}</p>}
    <div className="solo-actions">
      {!actor && !showDamage && !hazard.poison && hazardFailures(hazard).length > 0 && <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void action(() => send({ type: 'hazardHarm', faces: rollHazardDamage(hazard.sides, hazard.count) }))}>
        <Dices size={16} aria-hidden="true" />{t('Rolar dano', 'Roll damage')} · {die}</button>}
      {ready && <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void action(() => confirm(plotArmor))}>{hazard.review ? t('Concluir registro', 'Finish recording') : t('Confirmar perigo', 'Confirm hazard')}</button>}
      {!trap && !hazard.directHit && !hazard.saves.length && !showDamage && !hazard.review && <button className="button" type="button" disabled={busy}
        onClick={() => void action(() => send({ type: 'cancel' }))}>{t('Cancelar', 'Cancel')}</button>}
    </div>
    {trap && !actor && !showDamage && !hazard.poison && hazard.sides !== 3 && hazardFailures(hazard).length > 0 && <PhysicalDungeonDice
      count={hazard.count} sides={hazard.sides} expression={die} busy={busy} record={faces => action(() => send({ type: 'hazardHarm', faces }))} />}
  </div>
}
