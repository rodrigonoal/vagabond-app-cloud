import { criticalCast } from './combat-dice'
import { gainLuckLabel, knackLabel } from './critical-label'
import { LeagueLayHands, handsResult } from './LeagueLayHands'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { beastStatText } from '../sheet/beast-display'
import { detectingSense } from './enemy-perception'
import { potionInvisible } from './potion-time'
import { LeagueAltitude, LeagueMovement } from './LeagueMovement'
import { tarContest, underwater } from './tar'
import { blastTargets } from './flask-area'
import { gmAttackDamageType } from '@vagabond/domain/gm-hero-combat'
import { flaskSource, physicalSource, weaponFlask, type Flask } from './alchemy-flask'
import { MirageControls } from './MirageControls'
import type { GmMirage } from '@vagabond/domain/gm-table'
import { visibleDisguises } from './spell-morph'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { amplified, soundSpell, muted, relayVoices, understandsOpposition, voiceSpell, truthOptions } from './spell-speech'
import { RelicPowerLabels } from '../sheet/EnchantPowers'
import { money, coin } from '@vagabond/domain/choices'
import { isHazardousGround, sproutContest, syncSpellFields } from './spell-field'
import { beastArea, beastAreaLabel, beastRecharge, gasAttack, isBeastArea, shockAttack } from './beast-area'
import { beastSizeAllows, beastMoveText, requiresHold } from './beast-strike'
import { ageBonus } from './spell-leech'
import type { QuickDieConfig } from '@vagabond/domain/quick-roll'
import { isLeaguePushSpell } from './spell-push'
import { hexSleep, sleepRounds } from './spell-sleep'
import { leagueBlessed } from './spell-bless'
import { PlayDialog } from '../sheet/PlayDialog'
import { doomActive, enemyDoomed } from './spell-doom'
import { charmsTarget, continualSpells, sustainedDamage, isAffliction } from './spell-affliction'
import { planEarth, type EarthFocus } from './spell-earth'
import { guided } from './spell-guide'
import { LeagueControl } from './LeagueControl'
import { isControl } from './control-dose'
import { beingOptions, orderedGroup } from './summon-turn'
import { summonsBeing } from './spell-summon'
import { PortalChoices, PortalDestination, PortalRoll, type Journey } from './LeaguePortal'
import { passagePlan, portalLabel } from './spell-portal'
import { targetTotal, type TargetRoll } from './displacement'
import { leagueScenery } from './league-diorama'
import { leagueEnemyName, leagueRoomLabels } from './room-language'
import { PrecisionPreview, DamageAccount, LeagueDamageDice, DamageRerolls, CheckRerolls, rerollReceipt } from './LeagueDamage'
import { impactContact } from '../battlefield/contact'
import type { CombatRollChoice } from './combat-dice'
import { StudyRoll } from './StudyRoll'
import { BorrowedSenses } from './LeagueBorrowedSenses'
import { focusedSight, isSight, mindSight, perceptionFor, sensesBeing, sightSources } from './hero-senses'
import { steadyAim, protectionUpkeepCost } from './spell-focus'
import { gmRuleTables } from '@vagabond/rulebook/gm-rule-tables'
import { showImpact } from '../sheet/GmCombatEffects'
import { takeLeagueInk } from './combat-ink'
import { spellVisual } from '@vagabond/domain/gm-combat-effect'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { explorationClockLimit } from './exploration-clock'
import { LeagueExplorationClocks } from './LeagueExplorationClocks'
import { LeagueDoorImpact, LeagueExplorationEncounter } from './LeagueExplorationEncounter'
import { LeagueTrapResult } from './LeagueTrap'
import type { Exploration } from './exploration'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Swords } from 'lucide-react'
import { perkById, spellById } from '@vagabond/domain/abilities'
import { deriveCharacter } from '@vagabond/domain/character'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import { currentResources, virtuosoBenefits } from '@vagabond/domain/sheet-tracking'
import type { VirtuosoBenefit } from '@vagabond/domain/sheet-tracking'
import { itemById, metalById, preferredAttackSkill } from '@vagabond/domain/gear'
import { handChoices, handLoadout } from '@vagabond/domain/gear-actions'
import { counterOptions } from './spell-counter'
import { leagueEnemyActions } from './enemy-procedures'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import type { GmSave } from '@vagabond/domain/gm-action-range'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { FlankNote } from '../sheet/GmFlanks'
import {gmIsAttack} from '@vagabond/domain/gm-resolution'
import { gmFlankers, gmAttackFlank, gmFlankVulnerable, gmTokenSide } from '@vagabond/domain/gm-size'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmMovementMode } from '@vagabond/domain/gm-table'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import { englishSkills } from '@vagabond/rulebook/locale'
import { statusRules } from '@vagabond/rulebook/status'
import { DiceResults } from '../sheet/DiceResults'
import { LeagueMap } from './LeagueMap'
import { displayName, useLanguage, useT } from '../sheet/language'
import { leagueBurns, leagueFreezeSpeedPenalty, leaguePoison } from './combat-conditions'
import { LeagueProvision } from './LeagueProvision'
import { LeagueAlchemy } from './LeagueAlchemy'
import { LeagueRecovery, LeagueRecoveryResult } from './LeagueRecovery'
import { LeagueEscape, StickyWarning } from './LeagueEscape'
import { LeagueFacing } from './LeagueFacing'
import { LeagueImbue } from './LeagueImbue'
import { leagueRecentDeaths } from './life-window'
import { LeaguePartyRoster } from './LeaguePartyRoster'
import { leagueReadyImbue } from './hero-imbue'
import { leagueVirtuoso } from './hero-features'
import { LeagueHeroSheet } from './LeagueHeroSheet'
import { isLeaguePetrification, leagueSuspendsCondition } from './combat-hero'
import { LeagueSpellbook } from './LeagueSpellbook'
import { altitudePlan, potionFallRisks, canQuicken, canRecall, canLayHands, canProvision, canUse, advanceLeagueBattle, canResumeLeagueEnemyTurn, leagueBattleHeroes, leagueBattleMoves, leagueBlinkPlan, leagueBattlePartyHero, leagueBattleWards, leagueCarriedHold, leagueExits,
  upkeepTargets, leagueFreezeUpkeepDamageLimit, leagueWithdrawal, surpriseProfile, reactionTotal, canPassPeacefully, parleyProfile } from './combat-round'
import type { LeagueBattle, LeagueBattleCommand } from './combat-round'
import { leagueSaveRisk, leagueAutomaticStrike, leagueEnemySave, leagueEnemySaveChoices, leagueGuardOptions, leaguePendingEnemyArea, leagueWardIncomingDamage } from './enemy-defense'
import { leagueAntimagicCoverage, squeezing, leagueGround, leagueCombatTerrain, leagueEnemyInAntimagic, leagueHeroInAntimagic, leagueParticipantMovement } from './enemy-antimagic'
import { leagueShotBlock, leagueThrowableWeapons, leagueThrowAppearance, leagueThrowBand, leagueWeaponCheckCritical, leagueWeaponPreview } from './hero-attack'
import type { AttackRequest } from './hero-attack'
import { LeagueBreath, type BreathAim } from './LeagueBreath'
import { feralAction, formAttacks } from './spell-form'
import { gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { hexChoicesForCast } from './hero-hex'
import { gmBreath } from '@vagabond/domain/gm-breath'
import { LeagueSpellResolution, LeagueSpellSetup, type SpellPicker, type SpellPreview } from './LeagueSpellControls'
import { leagueWardOptions } from './spell-ward'
import { hostileMana, hostileUpkeep, leagueWardUpkeep } from './spell-focus'
import type { WardCheck } from './spell-ward'
import { leagueCastWardKey, leagueCastWardOptions } from './cast-ward'
import { leagueLeylineFavor } from './combat-leyline'
import { allTargetsDisplaced, leagueSpellResolutionProfile, combinesLeagueFreezeDamage, leagueCastDamagesIce, leagueSpellWardImpacts } from './hero-spell'
import { isAreaDelivery, leagueAreaCells, leagueAreaPredicate, leagueSpellArea } from './spell-area'
import type { CastGeometry } from './spell-area'
import { leagueWaterCells, planLeagueWater } from './spell-water'
import { leagueDoorProfile } from './doors'
import type { GmToken } from '@vagabond/domain/gm-table'
import '../sheet/gm.css'

type Submit = (command: LeagueBattleCommand) => boolean

const reactionRows = gmRuleTables.find(({ id }) => id === 'reacao')!.rows

function TarControls({ battle, submit }: { battle: LeagueBattle; submit: Submit }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const pending = battle.pending
  if (pending?.kind !== 'tar') return null
  const profile = tarContest(battle, pending.enemy)
  if (!profile) return null
  const { hero, difficulty, skill, id, edge, luck } = profile
  const check = pending.check
  const held = targetTotal(pending) >= difficulty
  const title = t('Tentativa de fuga · Bolsa de Piche', 'Escape attempt · Tanglefoot Bag')
  return <section className="league-combat-controls league-decision" aria-label={title}>
    <h3>{title}</h3>
    <p>{hero.choices.name} → #{pending.enemy} · {english ? englishSkills[id] : skill.name} {difficulty}
      {!check && edge < 0 && t(' · Desvantagem', ' · Hinder')}</p>
    <small>{t('O inimigo gastou a Ação. Se escapar, recupera metade do movimento.',
      'The foe spent its Action. If freed, it regains half its Move.')}</small>
    {check ? <>
      <DiceResults result={check} />
      <strong>{held ? t('Sucesso · continua contido', 'Success · still restrained') : t('Falha · o inimigo se solta', 'Failure · the foe escapes')}</strong>
      <div className="league-party-actions">
        <Button variant="contained" onClick={() => submit({ kind: 'tar-accept' })}>{t('Confirmar teste', 'Confirm check')}</Button>
        {check.groups[0].dice[0][0] === 20 && <Button onClick={() => submit({ kind: 'tar-accept', takeLuck: true })}>
          {gainLuckLabel(t, hero, true)}</Button>}
      </div>
      <CheckRerolls luck={luck} edge={!!check.groups[0].edge} d4={false}
        roll={choice => choice !== 'reroll-d4' && submit({ kind: 'tar-roll', choice })} />
    </> : <div className="league-party-actions">
      <Button variant="contained" onClick={() => submit({ kind: 'tar-roll', choice: 'roll' })}>{t('Rolar teste', 'Roll check')}</Button>
      <StudyRoll hero={hero} edge={edge} roll={() => submit({ kind: 'tar-roll', choice: 'study' })} />
      <Button disabled={!luck} onClick={() => submit({ kind: 'tar-roll', choice: 'favor' })}>
        {edge < 0 ? t('Cancelar Desvantagem · 1 Sorte', 'Cancel Hinder · 1 Luck') : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}</Button>
      <Button onClick={() => submit({ kind: 'tar-release' })}>{t('Soltar o inimigo', 'Release foe')}</Button>
    </div>}
  </section>
}

function focusName(language: 'en' | 'pt', id: string) {
  if (isControl(id)) return displayName(language, itemById.get(id)!)
  if (id === 'potion-esp') return language === 'en' ? 'ESP' : 'Telepatia'
  return id.startsWith('ability-') ? displayName(language, perkById.get(id.slice(8))!)
    : displayName(language, spellById.get(id)!)
}

function VoiceControls({ battle, submit, showDeafened }: { battle: LeagueBattle; submit: Submit; showDeafened: boolean }) {
  const t = useT()
  const deafened = [
    ...battle.heroes.filter(h => !h.fallen && battle.effects[h.id]?.some(e => e.name === 'thunderstone')).map(h => h.choices.name),
    ...battle.encounter.enemies.filter(e => e.hp && e.effects?.some(effect => effect.name === 'thunderstone') &&
      battle.encounter.tokens.some(token => token.enemyId === e.id && token.publication?.visible !== false)).map(e => '#' + e.id),
  ]
  const voices = battle.heroes.flatMap(hero => {
    const speakers = relayVoices(battle, hero.id)
    if (!speakers.length || battle.contact || battle.declinedPassage) return []
    return [<div className="league-combat-controls" key={hero.id}>
      <strong>{hero.choices.name} → {speakers.map(e => '#' + e.id).join(', ')}</strong>
      {understandsOpposition(battle, hero.id) ? <Button variant="outlined" onClick={() => submit({ kind: 'relay', hero: hero.id })}>
        {t('Pedir passagem · 2d6 ≥ 10', 'Ask for passage · 2d6 ≥ 10')}</Button>
        : <small>{t('Nem todos entendem o pedido. É preciso o Dom da Fala.', 'Some cannot understand the request. Speak is needed.')}</small>}
    </div>]
  })
  return <>{showDeafened && !!deafened.length && <small>{t('Sem ouvir', 'Deafened')} · {deafened.join(', ')}</small>}
    {voices}{battle.encounter.enemies.map(enemy => {
    if (enemy.effects?.some(e => e.name === 'thunderstone')) return null
    if (!enemy.hp || !battle.encounter.tokens.some(token => token.enemyId === enemy.id && token.publication?.visible !== false)) return null
    const quiet = muted(battle, enemy)
    return quiet || amplified(battle, enemy) ? <small key={enemy.id}>#{enemy.id} · {quiet
      ? t('Sem som · sem resposta', 'Silent · cannot answer')
      : t('Som ×10 · sem surpresa', 'Sound ×10 · cannot surprise')}</small> : null
  })}</>
}

function TruthControls({ battle, submit }: { battle: LeagueBattle; submit: Submit }) {
  const t = useT()
  const language = useLanguage()
  return <>{truthOptions(battle).map(({ hero, enemy, mana, speaks, answers, attacks }) =>
    <section key={hero.id + ':' + enemy.id} className="league-combat-controls" aria-label={t('Perguntas', 'Questions')}>
      <strong>{hero.choices.name} → #{enemy.id} · {leagueEnemyName(enemy, language === 'en', true)}</strong>
      {!speaks && <small>{t('Sem resposta. É preciso estar consciente e poder falar.', 'No answer. The target must be conscious and able to speak.')}</small>}
      {answers?.defense ? <p role="status" style={{ minHeight: 44 }}>{answers.defense.hp} {t('PV', 'HP')} · {t('Armadura', 'Armor')} {answers.defense.armor ?? '—'}
        {' · '}{t('Moral', 'Morale')} {answers.defense.morale ?? '—'}</p>
        : speaks && <Button variant="outlined" disabled={!mana} onClick={() => submit({ kind: 'ask', hero: hero.id, enemy: enemy.id, topic: 'defense' })}>
          {t('Quais são suas defesas?', 'What are your defenses?')} · 1 Mana</Button>}
      {answers?.attacks ? <p role="status" style={{ minHeight: 44 }}>{answers.attacks.map(names => t(...names)).join(' · ')}</p>
        : speaks && !!attacks.length && <Button variant="outlined" disabled={!mana} onClick={() => submit({ kind: 'ask', hero: hero.id, enemy: enemy.id, topic: 'attacks' })}>
          {t('Como você ataca?', 'How do you attack?')} · 1 Mana</Button>}
      {speaks && !mana && (!answers?.defense || !answers.attacks) && <small>{t('Sem Mana', 'No Mana')}</small>}
    </section>)}</>
}

function ContactControls({ battle, actor, submit }: { battle: LeagueBattle; actor?: number; submit: Submit }) {
  const t = useT()
  const near = gmFormatMovement(rangeLimits.near, useLanguage() === 'en')
  const { contact, pending } = battle
  if (!contact || battle.phase !== 'heroes' || pending && pending.kind !== 'parley') return null
  const total = reactionTotal(contact)
  const row = reactionRows.find(({ first, last }) => first <= total && total <= last)
  const id = pending?.hero ?? actor
  const profile = id && parleyProfile(battle, id)
  const check = pending?.check
  const group = check?.groups[0]
  const passage = canPassPeacefully(battle)
  if (!row || !id || !profile && !passage && battle.encounter.time.round > 1) return null
  return <section className="league-combat-controls" aria-label={t('Reação', 'Reaction')}>
    {contact.relay && <strong>{t('Pedido de passagem pela voz de', 'Passage requested through')} #{contact.relay}</strong>}
    <p>{contact.faces.join(' + ')}{!!contact.bonus && ' + ' + contact.bonus} = {total} · {total >= 12 ? t('Amigável', 'Friendly') : t(...row.result)}</p>
    {contact.voices && !passage && !profile && <p>{t('Para negociar depois, mantenha a fala e reserve uma Ação para Influência.',
      'To parley later, maintain speech and keep an Action for Influence.')}</p>}
    {contact.speaker && !passage && <p>{t('Recusaram a passagem.', 'They refused passage.')}</p>}
    {passage ? <><Button variant="contained" onClick={() => submit({ kind: 'passage' })}>
      {t('Aceitar passagem pacífica', 'Accept peaceful passage')}
    </Button>
      <small>{t('Encerrar o turno recusa a passagem.', 'Ending the turn declines passage.')}</small>
    </> : profile && (profile.heard ? <>
      {profile.relay && <small>{t('Pela voz de', 'Through the voice of')} #{profile.relay}</small>}
      <p>{profile.hero.choices.name} · {t('Influência', 'Influence')} {profile.difficulty} · {t('Presença', 'Presence')} +{profile.presence}</p>
      {check && <DiceResults result={check} />}
      <p className="quiet">{t('Nova Reação de 10+ permite passar.', 'A new Reaction of 10+ allows passage.')}</p>
      <p role="status">{group ? edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
        ? t(`Sucesso · nova Reação 2d6 + ${profile.presence}`, `Success · new Reaction 2d6 + ${profile.presence}`)
        : t('Falha · nova Reação 2d6 sem bônus', 'Failure · new Reaction 2d6 without a bonus')
        : t('Role 2d6 de novo. Some Presença se passar no teste.', 'Roll 2d6 again. Add Presence if the check succeeds.')}</p>
      <div className="league-party-actions">
        {group ? <>
          <Button disabled={!profile.luck} onClick={() => submit({ kind: 'parley-roll', hero: id, choice: 'reroll-d20' })}>{t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
          {group.edge && <Button disabled={!profile.luck} onClick={() => submit({ kind: 'parley-roll', hero: id, choice: 'reroll-d6' })}>{t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
          {group.dice[0][0] >= profile.critical && <Button onClick={() => submit({ kind: 'parley-accept', hero: id, takeLuck: true })}>{gainLuckLabel(t, profile.hero, true)}</Button>}
          <Button variant="contained" onClick={() => submit({ kind: 'parley-accept', hero: id })}>{t('Confirmar Influência', 'Confirm Influence')}</Button>
        </> : <>
          <Button onClick={() => submit({ kind: 'parley-roll', hero: id, choice: 'roll' })}>{t('Negociar · 1 Ação', 'Parley · 1 Action')}</Button>
          <StudyRoll hero={profile.hero} edge={profile.edgeBalance} cost={t('1 Ação', '1 Action')} roll={() => submit({ kind: 'parley-roll', hero: id, choice: 'study' })} />
          <Button disabled={!profile.luck} onClick={() => submit({ kind: 'parley-roll', hero: id, choice: 'favor' })}>{t('Negociar · 1 Ação + 1 Sorte', 'Parley · 1 Action + 1 Luck')}</Button>
        </>}
      </div>
    </> : <p>{t(`Para negociar, aproxime-se a até ${near} com linha de visão.`, `To parley, move within ${near} with line of sight.`)}</p>)}
  </section>
}

function SurpriseControls({ battle, submit }: { battle: LeagueBattle; submit: Submit }) {
  const t = useT()
  const pending = battle.pending
  if (pending?.kind !== 'surprise') return null
  const id = pending.heroes[0]
  const hero = battle.heroes.find(({ id: actor }) => actor === id)
  const profile = hero && surpriseProfile(hero, battle)
  if (!hero || !profile) return null
  const result = pending.check?.groups[0]
  const passed = result && edgedTotal(result.dice[0], result.edge, 0) >= profile.difficulty
  return <section className="league-combat-controls" aria-label={t('Teste de surpresa', 'Surprise Check')}>
    <h3>{hero.choices.name}</h3>
    <p>{t('Detecção', 'Detect')} {profile.difficulty}{profile.loud && t(' · Ressoar · Vantagem', ' · Amplify · Favor')}</p>
    {pending.check && <DiceResults result={pending.check} />}
    {result && <p role="status">{passed ? t('Pode agir no primeiro turno', 'Can act on the first Turn')
      : t('Perde o primeiro turno', 'Misses the first Turn')}</p>}
    <div className="league-party-actions">
      {result ? <>
        <Button disabled={!profile.luck} onClick={() => submit({ kind: 'surprise-roll', hero: id, choice: 'reroll-d20' })}>
          {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}
        </Button>
        {result.edge && <Button disabled={!profile.luck} onClick={() => submit({ kind: 'surprise-roll', hero: id, choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}
        </Button>}
        {result.dice[0][0] === 20 && <Button onClick={() => submit({ kind: 'surprise-accept', hero: id, takeLuck: true })}>
          {gainLuckLabel(t, hero, true)}
        </Button>}
        <Button variant="contained" onClick={() => submit({ kind: 'surprise-accept', hero: id })}>
          {t('Confirmar Detecção', 'Confirm Detect')}
        </Button>
      </> : <>
        <Button variant="contained" onClick={() => submit({ kind: 'surprise-roll', hero: id, choice: 'roll' })}>
          {t('Rolar Detecção', 'Roll Detect')}
        </Button>
        <StudyRoll hero={hero} edge={profile.edgeBalance} roll={() => submit({ kind: 'surprise-roll', hero: id, choice: 'study' })} />
        <Button disabled={!profile.luck || profile.edgeBalance > 0} onClick={() => submit({ kind: 'surprise-roll', hero: id, choice: 'favor' })}>
          {profile.edgeBalance < 0 ? t('Cancelar Desvantagem · 1 Sorte', 'Cancel Hinder · 1 Luck')
            : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}
        </Button>
      </>}
    </div>
  </section>
}

export function DoorControls({ battle, selected, hero, mode, canStep, submit, travel, exploring, container, openHeroSheet, breakDoor, preview, approach, openWithSwap }: {
  battle: LeagueBattle; selected?: GmToken; hero?: number; mode: GmMovementMode; canStep: boolean; submit: Submit
  travel?: { secondary?: boolean; ready: boolean; cross: () => void; exterior?: boolean }
  exploring?: true
  container?: 'lock' | 'disarm'
  openHeroSheet?: () => void
  preview?: ReactNode
  approach?: ReactNode
  openWithSwap?: ReactNode
  breakDoor?: ReactNode
}) {
  const t = useT()
  const pending = battle.pending?.kind === 'door-check' ? battle.pending : undefined
  const marker = pending ? battle.encounter.tokens.find(({ id }) => id === pending.door) : selected
  if (!marker?.door) return null
  const owner = pending?.hero ?? hero
  const profile = owner && leagueDoorProfile(battle, owner, marker.id, container === 'disarm')
  const check = pending?.check
  const luck = profile ? currentResources(profile.sheet, profile.hero.choices.tracking).luck ?? 0 : 0
  const crit = check?.groups[0].dice[0][0] === 20
  const label = container === 'disarm' ? t('Desarme de armadilha', 'Disarm trap')
    : container === 'lock' ? t('Fechadura do recipiente', 'Container lock') : t('Porta selecionada', 'Selected door')
  return <section className={exploring ? 'league-combat-controls league-decision league-door' : 'league-combat-controls'} aria-label={label}>
    <div className="league-decision-heading">
      <h3>{container === 'disarm' ? t('Armadilha', 'Trap') : marker.name || t('Porta', 'Door')}</h3>
      {pending && profile && <p>{t('Acuidade', 'Finesse')} · {profile.difficulty} · {t('Sorte', 'Luck')} {luck}
        {!check && (profile.edge > 0 ? t(' · Vantagem +d6', ' · Favor +d6') : profile.edge < 0 && t(' · Desvantagem −d6', ' · Hinder −d6'))}</p>}
    </div>
    {approach}
    {openWithSwap}
    {preview}
    {marker.doorDurability && <p>{marker.doorDurability.hp} {t('PV', 'HP')} · {t('Armadura', 'Armor')} {marker.doorDurability.armor}</p>}
    {pending && profile ? <>
      {check && <>
        <DiceResults result={check} />
        <strong role="status">{edgedTotal(check.groups[0].dice[0], check.groups[0].edge, 0) >= (profile.difficulty ?? Infinity)
          ? t('Sucesso', 'Success') : profile.sheet.countPerk('master-breaker') ? t('Falha', 'Failure')
            : t('Falha · perde a gazua', 'Failure · lose the lockpick')}</strong>
      </>}
      <div className="league-party-actions">
        {!check ? <>
          <Button variant="contained" onClick={() => submit({ kind: 'door-roll', choice: 'roll' })}>{t('Rolar Acuidade', 'Roll Finesse')}</Button>
          <StudyRoll hero={profile.hero} edge={profile.edge} roll={() => submit({ kind: 'door-roll', choice: 'study' })} />
          {profile.edge <= 0 && <Button disabled={!luck} onClick={() => submit({ kind: 'door-roll', choice: 'favor' })}>
            {profile.edge < 0 ? t('Reduzir Desvantagem · 1 Sorte', 'Reduce Hinder · 1 Luck') : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}
          </Button>}
          <Button onClick={() => submit({ kind: 'door-cancel' })}>{t('Cancelar', 'Cancel')}</Button>
        </> : <>
          <Button disabled={!luck} onClick={() => submit({ kind: 'door-roll', choice: 'reroll-d20' })}>{t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
          {check.groups[0].edge && <Button disabled={!luck} onClick={() => submit({ kind: 'door-roll', choice: 'reroll-d6' })}>
            {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
          <Button variant="contained" onClick={() => submit({ kind: 'door-accept', ...(crit && { takeLuck: true as const }) })}>
            {crit ? gainLuckLabel(t, profile.hero, true) : t('Confirmar teste', 'Confirm Check')}
          </Button>
        </>}
      </div>
    </> : marker.door === 'open' ? <div className="league-party-actions">
      {travel && <Button variant={travel.secondary ? 'outlined' : 'contained'} disabled={!travel.ready} onClick={travel.cross}>{travel.exterior
        ? t('Sair para o exterior', 'Exit to the exterior') : t('Atravessar porta', 'Cross doorway')}</Button>}
      {!exploring && !approach && !travel?.ready && <Button disabled={!hero || !canStep} onClick={() => hero && submit({ kind: 'move', hero,
        point: { x: marker.x, y: marker.y }, mode })}>{t('Mover até a porta', 'Move to the doorway')}</Button>}
    </div>
      : !battle.pending && (profile && owner ? <>
        {marker.door === 'closed' ? !openWithSwap && <Button variant={exploring && profile.handFree ? 'contained' : 'text'} disabled={!profile.handFree} onClick={() => submit({ kind: 'door-open', hero: owner, door: marker.id })}>
          {t('Abrir porta', 'Open door')}</Button> : <Button disabled={!profile.pick || !profile.handFree || !profile.actionReady || profile.difficulty == null}
          onClick={() => submit({ kind: 'door-pick', hero: owner, door: marker.id })}>
          {container === 'disarm' ? t('Desarmar · 1 Cena', 'Disarm · 1 Scene')
            : exploring ? t('Usar gazua · 1 Cena', 'Pick lock · 1 Scene') : t('Usar gazua · 1 Ação', 'Pick lock · 1 Action')}</Button>}
        {!profile.handFree && <>
          {openWithSwap ? <p>{t('Guarde a arma, abra a porta e empunhe de novo. Sem custo.', 'Stow the weapon, open the door and draw again. Free.')}</p>
            : <p>{t('É preciso ter uma mão livre.', 'You need a free hand.')}</p>}
          {openHeroSheet && <Button variant="outlined" aria-haspopup="dialog" onClick={openHeroSheet}>
            {t('Liberar uma mão', 'Free a hand')}
          </Button>}
        </>}
        {marker.door === 'locked' && !profile.pick && <p>{t('O herói precisa carregar uma gazua.', 'The Hero needs to carry a lockpick.')}</p>}
        {breakDoor}
      </> : !approach && <p>{t('Aproxime o herói para interagir.', 'Move the Hero closer to interact.')}</p>)}
  </section>
}

function WardUpkeep({ battle, submit }: { battle: LeagueBattle; submit: Submit }) {
  const t = useT()
  if (battle.pending?.kind !== 'ward-focus') return null
  const ward = leagueWardUpkeep(battle.focus, battle.encounter.time.round)
  const heroes = leagueBattleHeroes(battle)
  const caster = heroes.find(({ id }) => id === ward?.caster)
  if (!ward || !caster) return null
  const recipients = heroes.filter(({ id }) => ward.targets.includes(id)).map(({ name }) => name).join(', ')
  const mana = caster.mana ?? 0
  const cost = protectionUpkeepCost(ward, battle.heroes.find(({ id }) => id === ward.caster)!)
  const title = ward.spell === 'polymorph' ? t('Metamorfose', 'Polymorph') : ward.spell === 'ward' ? t('Escudo Arcano', 'Ward') : ward.spell === 'fade' ? t('Invisibilidade', 'Fade')
    : ward.spell === 'tempo' ? t('(Des)Acelerar', 'Tempo') : ward.spell === 'bless' ? t('Bênção', 'Bless') : ward.spell === 'hymn' ? t('Hino', 'Hymn') : t('Cura', 'Cure')
  return <section className="league-combat-controls" aria-label={t('Manutenção de ' + title, title + ' upkeep')}>
    <h3>{t('Manter ' + title, 'Maintain ' + title)}</h3>
    <p>{caster.name} · {recipients}</p>
    <p>{t(`${mana} Mana disponível · ${cost} Mana para manter`, `${mana} Mana available · ${cost} Mana to maintain`)}</p>
    <div className="league-party-actions">
      <Button variant="contained" disabled={mana < cost} onClick={() => submit({ kind: 'ward-upkeep', caster: ward.caster, maintain: true })}>
        {t(`Manter · ${cost} Mana`, `Maintain · ${cost} Mana`)}</Button>
      <Button onClick={() => submit({ kind: 'ward-upkeep', caster: ward.caster, maintain: false })}>
        {t('Encerrar ' + title, 'End ' + title)}</Button>
    </div>
  </section>
}

function HostileUpkeep({ battle, submit }: { battle: LeagueBattle; submit: Submit }) {
  const t = useT()
  const language = useLanguage()
  const [redesign, setRedesign] = useState<{ battle: LeagueBattle; image: GmMirage }>()
  const [pickedSteps, setPickedSteps] = useState(0)
  if (battle.pending?.kind !== 'freeze-focus') return null
  const { struggle } = battle.pending
  const upkeep = struggle ? sproutContest(battle.encounter, struggle) : hostileUpkeep(battle.focus, battle.encounter.time.round)
  const caster = leagueBattleHeroes(battle).find(({ id }) => id === upkeep?.caster)
  const hero = battle.heroes.find(({ id }) => id === upkeep?.caster)
  if (!upkeep || !caster || !hero) return null
  const sheet = deriveCharacter(hero.choices)
  const difficulty = spellForCalculator(sheet, upkeep.spell)?.casts[upkeep.source]?.difficulty
  const { luck } = currentResources(sheet, hero.choices.tracking)
  const { check, displacement } = battle.pending
  const { pass, retained, displaced, ordinary } = upkeepTargets(battle.encounter, upkeep, battle.pending, difficulty ?? Infinity)
  const image = upkeep.spell === 'mirage' && battle.encounter.spellZones?.find(z => z.id === upkeep.zone)?.mirage
  const mirage = image && (redesign?.battle === battle ? redesign.image : image)
  const limit = upkeep.damage ? leagueFreezeUpkeepDamageLimit(hero) : 0
  const damageSteps = Math.min(pickedSteps, limit)
  const mana = struggle ? 0 : hostileMana(upkeep, hero) + damageSteps
  const antimagic = leagueHeroInAntimagic(battle.encounter, caster.id)
  const critical = !antimagic && criticalCast(hero, check?.groups[0].dice[0][0])
  const edge = leagueLeylineFavor(battle.encounter, caster.id) - Number(caster.conditions.includes('confused')) - Number(caster.conditions.includes('blinded'))
  const roll = (choice: TargetRoll) => {
    if (submit({ kind: 'freeze-upkeep-roll', caster: caster.id, choice, ...(!check && mirage && { mirage }), ...(!check && damageSteps > 0 && { damageSteps }) })) setPickedSteps(0)
  }
  const recipients = [
    ...upkeep.targets.flatMap(id => battle.heroes.find(hero => hero.id === id)?.choices.name ?? []),
    ...upkeep.enemies.flatMap(id => {
      const token = linkedToken(battle.encounter, { type: 'creature', id })
      return token && token.publication?.visible !== false ? [`#${id}`] : []
    }),
  ]
  const spellName = upkeep.spell !== 'freeze' && upkeep.spell !== 'hold' && upkeep.spell !== 'guide' ? displayName(language, spellById.get(upkeep.spell)!) : undefined
  const ground = 'zone' in upkeep && (isHazardousGround(upkeep.spell) || upkeep.spell === 'adhere') && battle.encounter.spellZones?.find(z => z.id === upkeep.zone)
  const condition = ground && ground.adhesiveLevel ? t('Limo · até ', 'Slime · up to ') + ground.adhesiveLevel + t(' DV · mover custa 1 Ação', ' HD · moving costs 1 Action')
    : ground ? t('Terreno difícil · Em chamas d', 'Difficult Terrain · Burning d') +
    (ground.critical ? ground.kind === 'erupt' ? '8' : t('6 · Contido', '6 · Restrained') : '6')
        : upkeep.spell === 'shade' ? t('Escuridão · ', 'Darkness · ') + gmFormatMovement(rangeLimits.close, language === 'en')
        : upkeep.spell === 'light' || upkeep.spell === 'moon' ? t('Iluminação · ', 'Light radius · ') + gmFormatMovement(rangeLimits.near, language === 'en')
        : upkeep.spell === 'sprout' ? t('Plantas · Contido', 'Plants · Restrained')
        : upkeep.spell === 'gas' ? t('Gás · Enjoado e Vulnerável', 'Gas · Sickened and Vulnerable')
        : upkeep.spell === 'fog' ? t('Névoa · Desvantagem em testes de visão', 'Fog · Hinder on sight Checks')
        : upkeep.spell === 'leech' ? t('Cura ½ dos PV perdidos por alvo', 'Heal ½ HP lost per target')
        : upkeep.spell === 'zap' ? upkeep.paralysis ? t('Paralisado', 'Paralyzed') : t('Atordoado', 'Dazed')
        : upkeep.spell === 'frostburn' ? upkeep.intense ? t('Em chamas d6', 'Burning d6') : t('Em chamas d4 · −4 m', 'Burning d4 · −10 ft')
        : t('Velocidade −4 m', 'Speed −10 ft')
  const guide = upkeep.spell === 'guide'
  const hold = upkeep.spell === 'hold'
  return <section className="league-combat-controls league-decision" aria-label={spellName ? t('Manutenção de ' + spellName, spellName + ' upkeep') : hold ? t('Manutenção de Imobilizar', 'Hold upkeep') : guide
    ? t('Manutenção de Marca mística', 'Guide upkeep') : t('Manutenção de Congelar', 'Freeze upkeep')}>
    <div className="league-decision-heading">
    <h3>{struggle ? t('Tentativa de fuga · Brotar', 'Escape attempt · Sprout') : spellName ? t('Manter ', 'Maintain ') + spellName : hold ? t('Manter Imobilizar', 'Maintain Hold') : guide ? t('Manter Marca mística', 'Maintain Guide') : t('Manter Congelar', 'Maintain Freeze')}</h3>
    <p>{caster.name}{recipients.length > 0 && ' → ' + recipients.join(', ')} · {antimagic ? t('Falha por antimagia', 'Fails in antimagic') : `${t('Dificuldade', 'Difficulty')} ${difficulty}`}{displaced.length > 0 && t(' · Deslocamento −d4', ' · Displacement −d4')}</p>
    </div>
    {struggle && <small>{t('O inimigo gastou a Ação. Se você falhar, ele se solta e recupera metade do movimento.',
      'The foe spent its Action. If you fail, it escapes and regains half its Move.')}</small>}
    {mirage && <MirageControls value={mirage} change={check ? undefined : image => setRedesign({ battle, image })} />}
    {'waiting' in upkeep && upkeep.waiting && <small>{mirage ? t('Primeira interação na rodada', 'First interaction this Round') : ground || upkeep.spell === 'sprout' ? t('Primeira entrada na área nesta rodada', 'First entry into the area this Round')
      : t('Primeira entrada na nuvem nesta rodada', 'First entry into the cloud this Round')}</small>}
    {upkeep.spell === 'doom' && <small>{t('Sem recuperação de PV', 'Cannot regain HP')}{upkeep.vulnerable && t(' · Vulnerável', ' · Vulnerable')}</small>}
    {upkeep.spell === 'shrink' && <small>{t('Tamanho e dados de ataque −1 passo', 'Size and attack dice −1 step')}</small>}
    {upkeep.spell === 'levitate' && <small>{t('Altura · ', 'Height · ')}{gmFormatMovement(upkeep.feet, language === 'en')}
      {upkeep.feet >= 10 && t(' · Queda ', ' · Fall ') + Math.floor(upkeep.feet / 10) + 'd6'}</small>}
    {upkeep.spell === 'tempo' && <small>{t('Velocidade', 'Speed')} {upkeep.feet > 0 ? '+' : '−'}{gmFormatMovement(Math.abs(upkeep.feet), language === 'en')}</small>}
    {!struggle && !upkeep.damage && (upkeep.spell === 'shade' || sustainedDamage(upkeep.spell)) && <small>{condition}</small>}
    {upkeep.damage && <div className="league-upkeep-dice">
      <small>{condition}</small>
      {!check && limit > 0 ? <select aria-label={t('Dados adicionais', 'Extra damage dice')} value={damageSteps}
        onChange={event => setPickedSteps(Number(event.target.value))}>
        {Array.from({ length: limit + 1 }, (_, step) => <option key={step} value={step}>{step + 1}d6 · {step + 1} Mana</option>)}
      </select> : <strong>{1 + (battle.pending.damageSteps ?? 0)}d6</strong>}
    </div>}
    {check && <div className="league-cast-roll">
      <DiceResults result={check} penaltyDie={displacement && !ordinary
        ? { label: t('Deslocamento', 'Displacement'), face: displacement, sides: 4 } : undefined} />
      {displacement && ordinary && <p>{t('Deslocamento', 'Displacement')} −{displacement} (d4) · {targetTotal(battle.pending)}</p>}
      <strong role="status">{pass && retained.length !== upkeep.enemies.length
        ? t('Mantido exceto contra Deslocamento', 'Maintained except against Displacement') : pass
        ? t('Sucesso · efeito mantido', 'Success · effect maintained') : struggle ? t('Falha · o inimigo se solta', 'Failure · the foe escapes')
        : t('Falha · confirmar encerra o efeito', 'Failure · confirmation ends the effect')}</strong>
    </div>}
    <div className="league-party-actions">
      {check ? <>
        <Button disabled={!luck || antimagic} onClick={() => roll('reroll-d20')}>{t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {displacement && <Button disabled={!luck || antimagic} onClick={() => roll('reroll-d4')}>{t('Rerrolar d4 · 1 Sorte', 'Reroll d4 · 1 Luck')}</Button>}
        {check.groups[0].edge && <Button disabled={!luck || antimagic} onClick={() => roll('reroll-d6')}>{t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
        <Button variant="contained" onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id,
          ...(critical && { takeLuck: true as const }) })}>
          {critical ? gainLuckLabel(t, hero, true) : t('Confirmar teste', 'Confirm Check')}
        </Button>
        {critical && knackLabel(t, hero) && <small>{t('Outros benefícios', 'Other benefits')}{knackLabel(t, hero)}</small>}
        {critical && (upkeep.spell === 'morph' || isAffliction(upkeep.spell) || soundSpell(upkeep.spell)) && pass && <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, continual: true })}>
          {t('Duração contínua sem Concentração', 'Continual without Focus')}</Button>}
        {critical && upkeep.spell === 'shrink' && pass && <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, shrinkCrit: true })}>
          {t('Cd6 rodadas sem Concentração', 'Cd6 rounds without Focus')}</Button>}
        {critical && guide && pass && <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, guideCrit: true })}>
          {t('Marcar por 1 minuto sem Concentração', 'Guide for 1 minute without Focus')}</Button>}
        {critical && ground && !ground.critical && pass &&
          <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, groundCrit: true })}>
            {ground.adhesiveLevel ? t('Dobrar o nível · ', 'Double level · ') + ground.adhesiveLevel * 2 + t(' DV', ' HD')
              : ground.kind === 'erupt' ? t('Magma · Em chamas d8', 'Magma · Burning d8') : t('Lodo · Conter', 'Goo · Restrain')}</Button>}
        {critical && upkeep.spell === 'light' && pass &&
          <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, blind: true })}>{t('Cegar · Cd4', 'Blind · Cd4')}</Button>}
        {critical && upkeep.spell === 'gas' && pass &&
          <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, hour: true })}>{t('1 hora sem Concentração', '1 hour without Focus')}</Button>}
        {critical && upkeep.spell === 'doom' && !upkeep.vulnerable && pass &&
          <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, vulnerable: true })}>{t('Tornar Vulnerável', 'Make Vulnerable')}</Button>}
        {critical && upkeep.spell === 'frostburn' && !upkeep.intense && pass &&
          <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, intense: true })}>{t('d6 sem lentidão', 'd6 without slow')}</Button>}
        {critical && upkeep.spell === 'zap' && !upkeep.paralysis && pass &&
          <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, paralyze: true })}>{t('Paralisar', 'Paralyze')}</Button>}
        {critical && upkeep.damage && pass
          && <Button onClick={() => submit({ kind: 'freeze-upkeep-accept', caster: caster.id, damageCrit: true })}>
            {t('Somar atributo ao dano', 'Add Stat to damage')}</Button>}
      </> : <>
        <Button variant="contained" disabled={(caster.mana ?? 0) < mana} onClick={() => roll('roll')}>
          {struggle ? t('Rolar Conjuração · 0 Mana', 'Roll Cast · 0 Mana') : t(`Manter · ${mana} Mana`, `Maintain · ${mana} Mana`)}</Button>
        {!antimagic && (caster.mana ?? 0) >= mana && <StudyRoll hero={hero} edge={edge} cost={`${mana} Mana`} roll={() => roll('study')} />}
        <Button disabled={!luck || (caster.mana ?? 0) < mana || edge > 0 || antimagic} onClick={() => roll('favor')}>
          {struggle ? t('Rolar com Vantagem · 1 Sorte', 'Roll with Favor · 1 Luck')
            : t(`Manter com Vantagem · ${mana} Mana e 1 Sorte`, `Maintain with Favor · ${mana} Mana and 1 Luck`)}
        </Button>
        <Button onClick={() => {
          if (submit({ kind: 'freeze-upkeep-decline', caster: caster.id })) setPickedSteps(0)
        }}>{struggle ? t('Soltar o inimigo', 'Release foe') : spellName ? t('Encerrar ', 'End ') + spellName : hold ? t('Encerrar Imobilizar', 'End Hold') : guide ? t('Encerrar Marca mística', 'End Guide') : t('Encerrar Congelar', 'End Freeze')}</Button>
      </>}
    </div>
  </section>
}

function WardReaction({ ward, options, name, incoming, friendlyCast, submit, strike }: {
  ward: true | WardCheck; options: ReturnType<typeof leagueWardOptions>; name?: string; incoming?: number;
  friendlyCast?: true; submit: Submit; strike: string
}) {
  const t = useT()
  const [pickedCaster, setCaster] = useState<number>()
  const [pickedMana, setMana] = useState(1)
  const check = ward === true ? undefined : ward.check
  const casters = options
    .filter(({ hero, mana }) => ward === true ? mana > 0 : hero.id === ward.caster)
  const caster = casters.find(({ hero }) => hero.id === pickedCaster) ?? casters[0]
  const mana = ward === true ? Math.min(pickedMana, caster?.mana ?? 1) : ward.mana
  const roll = (choice: CombatRollChoice) => caster && submit({
    kind: 'ward-roll', key: strike, caster: caster.hero.id, mana, choice,
  })
  return <section className="league-combat-controls" aria-label={t('Reação de Escudo Arcano', 'Ward reaction')}>
    <h3>{t('Escudo Arcano', 'Ward')}</h3>
    {name && incoming !== undefined && <p>{name} · {t(`${incoming} de dano antes da reação`, `${incoming} damage before reacting`)}</p>}
    {caster && <p>{caster.hero.choices.name} · {caster.antimagic ? t('Falha por antimagia', 'Fails in antimagic')
      : `${t('Dificuldade', 'Difficulty')} ${caster.difficulty}`}{check && ` · ${mana} Mana`}</p>}
    {!check && caster && <div className="league-combat-fields">
      {casters.length > 1 && <label className="field">{t('Conjurador', 'Caster')}<select value={caster.hero.id}
        onChange={(event) => { setCaster(Number(event.target.value)); setMana(1) }}>
        {casters.map(({ hero }) => <option key={hero.id} value={hero.id}>{hero.choices.name}</option>)}
      </select></label>}
      <label className="field">{t('Mana para reduzir dano', 'Mana to reduce damage')}<select value={mana} onChange={(event) => setMana(Number(event.target.value))}>
        {Array.from({ length: caster.mana }, (_, index) => index + 1).map((count) => <option key={count} value={count}>
          {count} Mana · {count}d6</option>)}
      </select></label>
    </div>}
    {check && <DiceResults result={check} />}
    <div className="league-party-actions">
      {check ? <>
        <Button disabled={!caster?.luck || caster.antimagic} onClick={() => roll('reroll-d20')}>{t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {check.groups[0].edge && <Button disabled={!caster?.luck || caster.antimagic} onClick={() => roll('reroll-d6')}>{t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
        {caster && !caster.antimagic && criticalCast(caster.hero, check.groups[0].dice[0][0]) && <Button onClick={() => submit({ kind: 'ward-confirm', key: strike, takeLuck: true })}>
          {friendlyCast ? gainLuckLabel(t, caster?.hero) + t(' e confirmar reação', ' and confirm reaction')
            : gainLuckLabel(t, caster?.hero) + t(' e aplicar ataque', ' and apply attack')}</Button>}
        <Button variant="contained" onClick={() => submit({ kind: 'ward-confirm', key: strike })}>{t('Confirmar reação', 'Confirm reaction')}</Button>
      </> : <>
        <Button variant="contained" disabled={!caster} onClick={() => roll('roll')}>{t('Rolar Conjuração', 'Roll Cast')}</Button>
        {caster && !caster.antimagic && <StudyRoll hero={caster.hero} edge={caster.edge} cost={`${mana} Mana`} roll={() => roll('study')} />}
        <Button disabled={!caster?.luck || caster.antimagic || caster.edge > 0} onClick={() => roll('favor')}>{t('Usar Sorte · 1', 'Spend Luck · 1')}</Button>
        <Button onClick={() => submit({ kind: 'ward-decline', key: strike })}>{friendlyCast
          ? t('Continuar sem reação', 'Continue without reacting') : t('Aplicar ataque sem reação', 'Apply attack without reacting')}</Button>
      </>}
    </div>
  </section>
}

function CastWardReaction({ battle, submit }: { battle: LeagueBattle; submit: Submit }) {
  if (battle.pending?.kind !== 'cast' || !battle.pending.warding) return null
  const { cast, warding } = battle.pending
  const { target } = warding
  const key = leagueCastWardKey(target)
  return <WardReaction key={key} strike={key} submit={submit} ward={warding.ward} friendlyCast
    name={battle.heroes.find(({ id }) => id === target)?.choices.name}
    options={leagueCastWardOptions(cast, leagueBattleWards(battle), target)}
    incoming={leagueSpellWardImpacts(cast)?.hits.find((hit) => hit.target === target)?.damage} />
}

function DefenseControls({ battle, submit, reroll }: { battle: LeagueBattle; submit: Submit; reroll?: string }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [pickedGuard, setPickedGuard] = useState<{ key: string; weapon: string }>()
  if (battle.pending?.kind !== 'defense') return null
  const { exchange } = battle.pending
  if (exchange.reaction !== undefined) return null
  const draft = exchange.queue[0]
  if (!draft) return null
  const { key } = draft
  if (exchange.ward) return <WardReaction key={key} ward={exchange.ward} submit={submit} strike={key} name={draft.target?.name}
    options={leagueWardOptions(leagueBattleWards(battle), battle.heroes, draft.target?.id, battle.encounter)} incoming={leagueWardIncomingDamage(exchange, key)} />
  const enemy = exchange.encounter.enemies.find(({ id }) => id === exchange.enemyId)
  const action = leagueEnemyActions(enemy).find(({ id }) => id === draft.action)
  const allied = draft.target?.type === 'creature'
  const defender = allied ? undefined : battle.heroes.find(({ id }) => id === draft.target?.id)
  const heldWeapons = defender && battle.heldDefense?.[defender.id]
  const guards = leagueGuardOptions(exchange, key, defender, heldWeapons)
  const target = allied ? undefined : exchange.heroes.find(({ id }) => id === draft.target?.id)
  const recipient=target&&linkedToken(exchange.encounter,{type:'hero',id:target.id})
  const source = enemy && linkedToken(exchange.encounter, { type: 'creature', id: enemy.id })
  const sense = enemy && source && recipient && target?.conditions.includes('invisible') && detectingSense(enemy, source, recipient)
  const perception = target && perceptionFor(battle, target.id)
  const threats=recipient&&gmIsAttack(action)?gmFlankers(exchange.encounter,recipient,exchange.heroes):[]
  const luck = target?.combat?.luck ?? 0
  const result = exchange.roll?.groups[0]
  const guard = guards.find(({ weapon }) => weapon === (exchange.guardWeapon ?? (pickedGuard?.key === key ? pickedGuard.weapon : undefined)))
  const check = guard?.check ?? leagueEnemySave(exchange, key, defender, heldWeapons)
  const choices = leagueEnemySaveChoices(exchange, key)
  const saveName = (save: GmSave) => save === 'fortitude' ? t('Fortitude', 'Endure') : save === 'will' ? t('Vontade', 'Will') : t('Reflexo', 'Reflex')
  const crit = !!check && (result?.dice[0][0] ?? 0) >= check.criticalAt
  const name = allied ? t('Conjuração', 'Cast') : guard ? (english ? englishSkills[guard.skill.id] : guard.skill.name) : check && saveName(check.save)
  const passed = check && result && edgedTotal(result.dice[0], result.edge, 0) + (exchange.blessing ?? 0) >= check.difficulty
  const risk = !passed && (check || choices.length) ? leagueSaveRisk(exchange, key, battle.actedBeforeRound, battle.missedFirstTurn) : undefined
  const labelDice = (pool: readonly QuickDieConfig[]) => pool.map(die => {
    const fixed = die.damage?.fixed ?? 0
    if (!die.count) return String(fixed)
    return (die.count > 1 ? die.count : '') + 'd' + die.sides + (die.explosion ? '!' : '') + (fixed > 0 ? '+' + fixed : fixed || '')
  }).join(' + ')
  const danger = risk && [
    risk.protected && target?.gaseous && gmIsAttack(action) && t('Forma Gasosa', 'Gaseous Form'),
    risk.fixed !== undefined && (risk.protected ? t('Imune ao dano', 'Immune to damage')
      : t('Dano fixo ', 'Fixed damage ') + risk.fixed + (risk.weak ? t(' + 1 de fraqueza', ' + 1 weakness') : '')),
    enemy && exchange.encounter.tokens.some(t => t.enemyId === enemy.id && t.shrunk && !t.shrunk.compressed)
      && risk.pool?.length && (action?.kind === 'melee' || action?.kind === 'ranged') && t('Reduzir · −1 passo', 'Shrink · −1 step'),
    risk.pool?.length && (risk.protected ? t('Imune ao dano', 'Immune to damage') : t('Dano base ', 'Base damage ') + labelDice(risk.pool)
      + (enemy?.conditions.includes('frightened') ? t(' −2 por dado', ' −2 per die') : '')
      + (risk.weak ? t(' + fraqueza', ' + weakness') : '') + (risk.half ? t(' · metade se passar', ' · half on pass') : '')),
    !!risk.potionReduction && !risk.protected && t('Poção −', 'Potion −') + risk.potionReduction,
    risk.resisted && t('Imune a ', 'Immune to ') + statusRules[risk.resisted][english ? 'en' : 'pt'].name,
    risk.fatigue && (t('Fadiga ', 'Fatigue ') + labelDice(risk.fatigue)),
    risk.condition && ((risk.twoClaws ? t('Se ambas as garras acertarem → ', 'If both claws hit → ') : '')
      + (risk.byFive ? t('Falha por 5+ → ', 'Fail by 5+ → ') : '') + (risk.save ? saveName(risk.save) + ' → ' : '') + statusRules[risk.condition][english ? 'en' : 'pt'].name
      + (risk.duration ? ' Cd' + risk.duration : '') + (risk.condition === 'berserk' ? t(' · sem conjurar', ' · cannot Cast') : '')),
    risk.pulls && t('Puxa para perto. Mordida se ficar ao alcance.', 'Pulls you Close. Bite follows if in reach.'),
    risk.paralytic && t('Paralisia', 'Paralysis'),
    risk.fatiguing && t('+1 Fadiga por rodada', '+1 Fatigue per Round'),
  ].filter(Boolean).join(' · ')
  const rustItem = exchange.rustContact && itemById.get(exchange.rustContact.item)
  return <section className="league-combat-controls league-decision" aria-label={rustItem ? t('Corrosão pendente', 'Pending corrosion') : t('Resistência pendente', 'Pending Save')}>
    <h3>{enemy && `#${enemy.id} · `}{leagueEnemyName(enemy, english, true)} · {action?.names[english ? 1 : 0]}
      {exchange.last?.receipt.action === draft.action && exchange.last.receipt.target?.id === draft.target?.id
        && t(' · novo ataque', ' · repeat attack')}</h3>
    <p>{target?.name ?? draft.target?.name}{check && ` · ${name} ${check.difficulty}`}
      {!guard && check?.potion && t(' · Poção +2 já incluída', ' · Potion +2 included')}
      {!guard && check && !check.unable && target && (result ? exchange.blessing : leagueBlessed(battle, target.id)) && t(' · Bênção +d4', ' · Bless +d4')}
      {!result && check?.edge === 'favor' && <strong>{t(' · Vantagem', ' · Favor')}</strong>}
      {!result && check?.edge === 'hinder' && <strong>{t(' · Desvantagem', ' · Hinder')}</strong>}
      {rustItem && ` · ${displayName(english ? 'en' : 'pt', rustItem)}`}</p>
    {target && enemy?.conditions.includes('invisible') && gmIsAttack(action) && !result && <small>
      {perception && sensesBeing(exchange.encounter, target.id, source, perception, target.conditions.includes('blinded'))
        ? (typeof perception === 'string' ? focusName(english ? 'en' : 'pt', perception) : t('Clarividência', 'Clairvoyance')) + t(' · percebe o atacante invisível', ' · senses the invisible attacker')
        : t('Atacante invisível', 'Invisible attacker')}
    </small>}
    {sense && <small>{beastStatText(sense, english)}{t(' · detecta alvos invisíveis', ' · detects invisible targets')}</small>}
    {check && !result && <TerrainRisk actor={check.actorTerrain} target={check.targetTerrain} />}
    {danger && <small>{danger}</small>}
    {action?.kind === 'cast' && counterOptions(battle, exchange).map(o =>
      <Button key={o.hero + ':' + o.request.source + ':' + o.request.tap} variant="outlined" disabled={!o.available}
        onClick={() => submit({ kind: 'counterspell', hero: o.hero, source: o.request.source, tap: o.request.tap })}>
        {t('Contramágica', 'Counterspell')} · {o.name} · {o.hd} {t('DV', 'HD')} · {o.mana} Mana{!!o.request.tap && t(` + ${o.request.tap} PV`, ` + ${o.request.tap} HP`)} · {o.difficulty}+
      </Button>)}
    {enemy?.profileId === 'gelatinous-cube' && <p>{t('Falha prende. Mesmo com sucesso, começar o turno dentro do cubo causa 2d4 de dano. Escapar tem Desvantagem.',
      'Failure restrains you. Even on a success, starting your turn inside the cube deals 2d4 damage. Escape has Hinder.')}</p>}
    {enemy?.profileId === 'basilisk' && <p>{action?.names[1] === 'Bite' && !check?.secondary
      ? t('Mordida · d10 e Fortitude contra petrificação.', 'Bite · d10 and Endure against petrification.')
      : t('Falha petrifica até desfazer a maldição. Encarnar reverte o efeito.', 'Failure turns you to stone until the curse ends. Enflesh reverses it.')}</p>}
    {defender && exchange.reaction === undefined && battle.holds?.some(hold => hold.hero === defender.id)
      && advanceLeagueBattle(battle, { kind: 'hold-defense', hero: defender.id }) &&
      <HoldDefense trade={() => submit({ kind: 'hold-defense', hero: defender.id })} />}
    {!!heldWeapons?.length && <p className="quiet">{t('Defesa até rolar o dado de dano da arma.', 'Defense until you roll the weapon’s damage die.')}</p>}
    <FlankNote names={threats.map(p => {
      const foe = exchange.encounter.enemies.find(e => e.id === p.enemyId)
      return foe ? `#${foe.id} · ${leagueEnemyName(foe, english, true)}` : p.name || '#' + p.id
    })} protected={!gmFlankVulnerable(target)}/>
    {leaguePendingEnemyArea(exchange) && <p className="quiet">{t('Área destacada no mapa.', 'Affected area highlighted on the map.')}</p>}
    {leagueAutomaticStrike(exchange, key) && <p>{t('Acerto automático após os golpes anteriores.', 'Automatic hit after the earlier strikes.')}</p>}
    {choices.length > 0 && !result && <label className="field">
      <span>{t('Escolha a Resistência', 'Choose a Save')}</span>
      <select value={exchange.selectedSave ?? ''} onChange={(event) => {
        const option = choices.find(({ save }) => save === event.target.value)
        if (!option) return
        setPickedGuard(undefined)
        submit({ kind: 'save-select', key, save: option.save })
      }}>
        <option value="" disabled>{t('Selecione uma opção', 'Select an option')}</option>
        {choices.map(({ save, difficulty, unable }) => <option key={save} value={save}>
          {saveName(save)} · {unable ? t('falha automática', 'automatic failure') : difficulty}
        </option>)}
      </select>
    </label>}
    {guards.length > 0 && !result && <label className="field">
      <span>{t('Como se defender', 'Defense choice')}</span>
      <select value={guard?.weapon ?? ''} onChange={(event) => setPickedGuard({ key, weapon: event.target.value })}>
        <option value="">{t('Resistência de Reflexo', 'Reflex Save')}</option>
        {guards.map(({ weapon, names }) => <option key={weapon} value={weapon}>{names[english ? 1 : 0]}</option>)}
      </select>
    </label>}
    {exchange.roll && <div className="league-cast-roll">
      <DiceResults result={exchange.roll} bonusDie={exchange.blessing ? { label: t('Bênção', 'Bless'), face: exchange.blessing, sides: 4 } : undefined} />
      {check && result && <strong role="status">{passed
        ? crit ? t('Crítico', 'Critical') : t('Sucesso', 'Success') : t('Falha', 'Failure')}{reroll && <small> · {reroll} · {t('−1 Sorte', '−1 Luck')}</small>}</strong>}
    </div>}
    {rustItem && <p role="status">{t('Contato direto. O item quebra se sair 1 no d6.', 'Direct contact. The item breaks on a 1 on the d6.')}</p>}
    {!rustItem && !check && !choices.length && draft.outcome && <p role="status">
      {draft.outcome === 'fail' ? t('Falha', 'Failure') : t('Sucesso', 'Success')}
      {draft.roll !== undefined && <> · {draft.roll}{!!draft.modifier && (draft.modifier > 0 ? ' +' : ' −')}{!!draft.modifier && Math.abs(draft.modifier)} / {draft.difficulty}</>}
    </p>}
    {exchange.incoming?.guard && <>
      <DiceResults result={exchange.incoming.guard} />
      <p>{t(`Redução pela arma · ${draft.reduction}`, `Weapon reduction · ${draft.reduction}`)}</p>
    </>}
    {!check ? !choices.length && <Button variant="contained" onClick={() => submit({ kind: 'save-apply', key })}>
      {rustItem ? t('Aplicar corrosão', 'Apply corrosion') : t('Aplicar ataque', 'Apply attack')}</Button>
      : !result && !check.unable ? <div className="league-party-actions">
        <Button variant="contained" onClick={() => submit({ kind: 'save-roll', key, choice: 'roll', weapon: guard?.weapon })}>
          {guard ? t('Rolar Defesa', 'Roll Guard') : t('Rolar Resistência', 'Roll Save')}
        </Button>
        <StudyRoll hero={defender} edge={check.edge === 'hinder' ? -1 : Number(check.edge === 'favor')}
          roll={() => submit({ kind: 'save-roll', key, choice: 'study', weapon: guard?.weapon })} />
        {!allied && <Button disabled={!luck || check.edge === 'favor'} onClick={() => submit({ kind: 'save-roll', key, choice: 'favor', weapon: guard?.weapon })}>
          {check.edge === 'hinder' ? t('Cancelar Desvantagem · 1 Sorte', 'Cancel Hinder · 1 Luck') : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}
        </Button>}
      </div> : <div className="league-party-actions">
        {crit ? <>
          {!allied && <Button onClick={() => submit({ kind: 'save-accept', key, benefit: 'luck' })}>{gainLuckLabel(t, defender)}</Button>}
          <Button variant="contained" onClick={() => submit({ kind: 'save-accept', key, benefit: guard ? 'reduce' : 'avoid' })}>
            {allied ? t('Evitar efeito', 'Avoid effect') : guard ? t('Somar atributo à redução', 'Add Stat to reduction') : t('Evitar efeito e agir', 'Avoid effect and act')}{!allied && knackLabel(t, defender)}
          </Button>
        </> : <Button variant="contained" onClick={() => submit({ kind: 'save-accept', key })}>
          {guard ? t('Confirmar Defesa', 'Confirm Guard') : t('Confirmar Resistência', 'Confirm Save')}
        </Button>}
        {!allied && result && <CheckRerolls luck={luck} edge={!!result.edge} d4={!!exchange.blessing}
          roll={choice => submit({ kind: 'save-roll', key, choice })} />}
      </div>}
  </section>
}

type DigAim = { battle: LeagueBattle; hero: number; focus: EarthFocus; to?: { x: number; y: number } }

function RepeatEarth({ battle, focus, hero, submit, dig }: {
  battle: LeagueBattle; focus: EarthFocus; hero: number; submit: Submit; dig: (aim: DigAim) => void
}) {
  const t = useT()
  if (focus.paidThrough >= battle.encounter.time.round) return <small>{t('Pode remodelar na próxima rodada.', 'Reshape next Round.')}</small>
  return <>
    <small>{t('Uma vez nesta rodada · grátis', 'Once this Round · free')}</small>
    {(['rough', 'clear'] as const).map(operation => {
      const plan = planEarth(battle.encounter, hero, focus.ground, { operation })
      return plan && <Button key={operation} onClick={() => submit({ kind: 'earth-focus', hero, change: { operation } })}>
        {operation === 'rough' ? t('Criar terreno difícil', 'Make Difficult Terrain') : t('Limpar terreno', 'Clear terrain')} · {plan.change.cells.length}
      </Button>
    })}
    <Button onClick={() => dig({ battle, focus, hero })}>{t('Escavar e mover', 'Excavate and move')}</Button>
  </>
}

function SpellResult({ result, heroes, map }: {
  result: NonNullable<LeagueBattle['lastCast']>
  heroes: ReturnType<typeof leagueBattleHeroes>
  map: LeagueBattle['encounter']
}) {
  const language = useLanguage()
  const t = useT()
  if (result.counter) return <p role="status">{t('Contramágica', 'Counterspell')} · #{result.counter.enemy}
    {result.counter.stopped ? t(' · magia interrompida', ' · spell stopped') : t(' · falhou, feitiço em curso', ' · failed, spell continues')}
    {' · '}{result.mana - result.refund} Mana</p>
  if (result.breath && result.mark === 'failed') return <p role="status">{t('Sopro falhou', 'Breath missed')} · {result.breath.cost === 'move' ? t('Movimento', 'Move') : t('1 Ação', '1 Action')}</p>
  if (result.beastArea && result.beastArea !== gasAttack && result.mark === 'failed') return <p role="status">{t('Ataque da fera falhou', 'Beast attack missed')}</p>
  if (!result.beastArea && result.mark === 'failed') return <p role="status">{result.antimagic ? t('Falha por antimagia', 'Failed in antimagic')
    : t('Conjuração falhou', 'Cast failed')} · {result.mana - result.refund} Mana
    {result.hp > 0 && t(` · −${result.hp} PV máximos até o Descanso`, ` · −${result.hp} maximum HP until Rest`)}</p>
  if (result.summons) return <p role="status">{result.damage.map(hit =>
    <span key={hit.target}>#{hit.target} · −{hit.hpLost} {t('PV', 'HP')} · </span>)}{result.summons.ids.map(id =>
    ('#' + id + ' ' + (map.enemies.find(e => e.id === id)?.name ?? '')).trim()).join(', ')} · {result.mana - result.refund} Mana
    {' · '}{result.concentrated ? t('Concentração', 'Focus') : t('Nesta rodada', 'This Round')}</p>
  if (result.gear) {
    const { owner, items, spell, copies, metals, silver, powers } = result.gear
    return <p role="status">{heroes.find(h => h.id === owner)?.name} · {displayName(language, spellById.get(spell)!)}
      {' · '}{items.map((id, i) => displayName(language, itemById.get(id)!)
        + (metals[i] ? ' · ' + displayName(language, metalById.get(metals[i])!) : '') + (copies[i] ? ' #' + copies[i] : '')).join(', ')}
      {spell === 'forge' && <>{result.gear.floor && ' · ' + (result.gear.floor.x + 1) + ', ' + (result.gear.floor.y + 1)}
        {result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</>}
      {spell === 'enchant' && <> → {powers ? <RelicPowerLabels powers={powers} /> : t('Relíquia', 'Relic')}
        {result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</>}
      {silver && t(' → Materiais · ', ' → Materials · ') + money(coin.silver * silver, language === 'en')} · {result.mana} Mana</p>
  }
  if (result.earth && !result.damageSummary) return <p role="status">{result.earth.operation === 'rough'
    ? t('Terreno difícil criado', 'Created Difficult Terrain') : result.earth.operation === 'clear' ? t('Terreno limpo', 'Cleared terrain')
    : t('Terra deslocada', 'Moved earth')} · {result.earth.cells.length} {result.earth.cells.length === 1 ? t('quadrado', 'square') : t('quadrados', 'squares')} · {result.mana} Mana</p>
  if (result.dispelled) return <p role="status">{t('Magia dissipada', 'Magic dispelled')} · {result.dispelled.map(id =>
    id === 'petrification' ? t('Petrificação', 'Petrification') : displayName(language, spellById.get(id)!)).join(', ')} · {result.mana - result.refund} Mana</p>
  if (result.speakers) return <p role="status">{result.voice && result.voice !== 'speak' ? displayName(language, spellById.get(result.voice)!) : t('Fala concedida', 'Speech granted')} · {result.speakers.map(id => '#' + id).join(', ')}
    {result.continual ? t(' · contínuo', ' · continual') : result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')} · {result.mana - result.refund} Mana</p>
  if (result.doomed) {
    const names = result.doomed.flatMap(({ target, kind }) => {
      const name = kind === 'hero' ? heroes.find(hero => hero.id === target)?.name
        : map.tokens.some(token => token.enemyId === target) ? '#' + target : undefined
      if (!name) return []
      const vulnerable = result.conditions?.some(effect => effect.kind === kind && effect.target === target && effect.condition === 'vulnerable')
      return [name + (vulnerable ? t(' (Vulnerável)', ' (Vulnerable)') : '')]
    })
    return <p role="status">{names.length ? names.join(', ') + t(' · Sem recuperação de PV', ' · Cannot regain HP')
      : t('Sem alvo visível afetado', 'No visible target affected')}
      {result.hex && t(' · Maldição em #', ' · Hex on #') + result.hex}
      {result.concentrated ? t(' · Concentração', ' · Focus') : !result.hex && t(' · nesta rodada', ' · this Round')}
      {' · '}{result.mana - result.refund}&nbsp;Mana</p>
  }
  if (result.disguises) return <p role="status">{t('Ilusão', 'Illusion')} · {result.disguises.map(({ target, kind, profile }) =>
    (kind === 'hero' ? heroes.find(h => h.id === target)?.name : '#' + target) + ' → ' + displayName(language, gmCreatureById.get(profile)!)).join(', ')}
    {result.continual ? t(' · contínuo', ' · continual') : result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')} · {result.mana - result.refund} Mana</p>
  if (result.shrunk) {
    const names = result.shrunk.flatMap(({ target, kind }) => kind === 'hero' ? heroes.find(hero => hero.id === target)?.name ?? []
      : map.tokens.some(token => token.enemyId === target) ? ['#' + target] : [])
    return <p role="status">{names.length ? names.join(', ') + t(' · Tamanho e dados de ataque −1 passo', ' · Size and attack dice −1 step')
      : t('Sem alvo visível afetado', 'No visible target affected')}
      {result.hex && t(' · Maldição em #', ' · Hex on #') + result.hex}
      {result.concentrated ? t(' · Concentração', ' · Focus') : result.shrinkCountdown ? ' · Cd6' : !result.hex && t(' · nesta rodada', ' · this Round')}
      {' · '}{result.mana - result.refund}&nbsp;Mana</p>
  }
  if (result.tempo) {
    const { feet, recipients } = result.tempo
    const names = recipients.flatMap(({ target, kind }) => kind === 'hero' ? heroes.find(hero => hero.id === target)?.name ?? []
      : map.tokens.some(token => token.enemyId === target) ? ['#' + target] : [])
    return <p role="status">{names.length ? names.join(', ') + (result.tempo.levitate ? t(' · Levitar ', ' · Levitate ') : t(' · Velocidade ', ' · Speed ')
      + (feet > 0 ? '+' : '−')) + gmFormatMovement(Math.abs(feet), language === 'en')
      + (result.hex ? t(' · Maldição em #', ' · Hex on #') + result.hex : result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round'))
      : t('Sem alvo visível afetado', 'No visible target affected')} · {result.mana - result.refund} Mana</p>
  }
  if (result.blessed) return <p role="status">{t('Bênção · +d4 nas Resistências', 'Bless · +d4 to Saves')} · {result.blessed
    .map(id => heroes.find(hero => hero.id === id)?.name).join(', ')}</p>
  const beast = result.enemyBeast && gmDruidProfile({ profileId: result.enemyBeast, variant: 0 })
  if (result.forms || result.enemyForms) return <p role="status">{t('Metamorfose', 'Polymorph')} · {[
    ...result.forms?.map(id => heroes.find(h => h.id === id)?.name) ?? [],
    ...result.enemyForms?.map(id => '#' + id + ' · ' + (beast ? displayName(language, beast.profile)
      : leagueEnemyName(map.enemies.find(enemy => enemy.id === id), language === 'en', true))) ?? [],
  ].join(', ')} · {result.mana} Mana{result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}</p>
  if (result.blink) return <p role="status">{t('Teletransporte', 'Blink')} · {result.blink
    .map(id => heroes.find(hero => hero.id === id)?.name).filter(Boolean).join(', ')} · {result.mana} Mana</p>
  if (result.pushed) {
    const visible = result.pushed.filter(({ target, kind }) => kind === 'hero' || linkedToken(map, { type: 'creature', id: target }))
    return <div role="status">{result.dispersed && <p>{t('Gás dispersado', 'Gas dispersed')}</p>}{visible.length ? visible.map(({ target, kind, feet }) => <p key={kind + target}>
      {(kind === 'hero' ? heroes : map.enemies).find(({ id }) => id === target)?.name}
      {t(' · Empurrão de ', ' · Pushed ')}{gmFormatMovement(feet, language === 'en')}
    </p>) : !result.dispersed && t('Nenhum alvo foi deslocado.', 'No target was moved.')}<small>{result.mana - result.refund} Mana</small></div>
  }
  if (result.asleep) {
    return <div role="status">{result.damage.map(({ target }) => map.tokens.some(token => token.enemyId === target)
      && <p key={target}>#{target} · {target === result.hex ? t('Sono contínuo', 'Continual Sleep') : result.asleep?.includes(target) ? t('Adormeceu por 1 minuto', 'Fell asleep for 1 minute')
        : t('Continuou acordado', 'Stayed awake')}</p>)}
      <small>{result.mana - result.refund} Mana</small></div>
  }
  if (result.guided) {
    const visible = result.guided.filter(id => map.tokens.some(token => token.enemyId === id))
    return <p role="status">{t('Marca mística', 'Guide')} · {visible.length
      ? visible.map(id => '#' + id).join(', ') + t(' · Vantagem nos testes de visão', ' · Favor on sight-based Checks')
        + (result.hex ? t(' · Maldição em #', ' · Hex on #') + result.hex : result.concentrated ? t(' · Concentração', ' · Focus') : result.guideRounds === 6 ? t(' · 1 minuto', ' · 1 minute')
          : t(' · até o fim da rodada', ' · through this round'))
      : t('Sem alvo visível afetado', 'No visible target affected')}</p>
  }
  // Only fold identical outcomes. Keep different armor, blocked hits, excess
  // and conditions separate even if two targets lost the same number of HP.
  const groups = new Map<string, { labels: string[]; outcome: string; index: number }>()
  result.damage.forEach(({ target, kind, immune, hpLost, defeated }, index) => {
    const label = kind === 'hero' ? heroes.find(hero => hero.id === target)?.name
      : map.tokens.some(token => token.enemyId === target) ? `#${target}` : undefined
    if (!label || (result.ashes || result.rust || result.launch || result.cloud || result.glow) && !result.damageSummary && !immune) return
    if (!immune && !hpLost && !result.damageSummary && result.conditions?.some(effect =>
      effect.kind === (kind ?? 'enemy') && effect.target === target)) return
    const outcome = (immune ? t('Imune', 'Immune') : t(`${hpLost} de dano`, `${hpLost} damage`))
    const key = JSON.stringify([outcome, result.damage[index].drained, result.damage[index].aged, result.damage[index].brokeCharm, result.damage[index].woke, defeated, result.damageSummary?.[index]])
    const group = groups.get(key)
    if (group) group.labels.push(label)
    else groups.set(key, { labels: [label], outcome, index })
  })
  const conditions = result.conditions?.filter(effect => effect.kind === 'hero' || map.tokens.some(token => token.enemyId === effect.target))
  if (!groups.size && !conditions?.length && !result.ashes && !result.rust && !result.glow && !result.launch && !result.cloud) return null
  return <div role="status">
    {result.ashes?.map(w => <p key={w.enemy}>#{w.enemy} · {displayName(language, itemById.get(w.item)!)} → {t('cinzas', 'ash')} · {result.mana - result.refund} Mana</p>)}
    {result.rust && <p>{t('Corrosão', 'Rust')} · {result.mana - result.refund} Mana
      {!result.rust.rolls?.length && t(' · Nenhum metal atingido', ' · No metal affected')}
      {result.rust.rolls?.map((r, i) => <span key={i}><br />{r.hero ? heroes.find(h => h.id === r.hero)?.name
        : r.enemy ? '#' + r.enemy : t('No chão', 'On floor')} · {displayName(language, itemById.get(r.item)!)}
        {r.copy && ' #' + r.copy} · d6 → {r.face} {r.face === 1 ? <strong>{t('Quebrou', 'Broken')}</strong> : t('Intacto', 'Intact')}</span>)}
    </p>}
    {result.launch && <p>#{result.launch.target} → {result.launch.to.x + 1}, {result.launch.to.y + 1}
      {result.launch.struck && t(' · Impacto', ' · Collision')}
      {result.launch.damage !== undefined && t(' · Porta −', ' · Door −') + result.launch.damage + t(' PV', ' HP')}</p>}
    {result.glow && <p>{displayName(language, spellById.get(result.glow.spell)!)} · {gmFormatMovement(result.glow.spell === 'shade' ? rangeLimits.close : rangeLimits.near, language === 'en')}
      {' · '}{result.glow.recipients.flatMap(({ target, kind }) => kind === 'hero' ? heroes.find(h => h.id === target)?.name ?? []
        : map.tokens.some(token => token.enemyId === target) ? ['#' + target] : []).join(', ')}
      {result.hex && t(' · Maldição em #', ' · Hex on #') + result.hex}
      {result.concentrated ? t(' · Concentração', ' · Focus') : !result.hex && t(' · nesta rodada', ' · this Round')}
      {' · '}{result.mana - result.refund} Mana</p>}
    {result.cloud && <p>{displayName(language, spellById.get(result.cloud.spell)!)}
      {result.cloud.spell === 'adhere' && <>{t(' · Limo até ', ' · Slime up to ')}
        {map.spellZones?.find(zone => zone.id === result.cloud?.zone)?.adhesiveLevel}{t(' DV · mover custa 1 Ação', ' HD · moving costs 1 Action')}</>}
      {result.cloud.spell === 'sprout' && <>{t(' · Terreno difícil', ' · Difficult Terrain')}
        {heroes.map(hero => hero.effects?.some(e => e.fieldContact?.zone === result.cloud?.zone && e.condition === 'restrained')
          ? <span key={hero.id}> · {hero.name} {t('Contido', 'Restrained')}</span> : null)}
        {map.enemies.map(enemy =>
        enemy.effects?.some(e => e.fieldContact?.zone === result.cloud?.zone && e.condition === 'restrained') &&
        map.tokens.some(token => token.enemyId === enemy.id && token.publication?.visible !== false)
          ? <span key={enemy.id}> · #{enemy.id} {t('Contido', 'Restrained')}</span> : null)}</>}
      {isHazardousGround(result.cloud.spell) && <>{t(' · Em chamas d', ' · Burning d')}
        {result.cloud.critical ? result.cloud.spell === 'erupt' ? '8' : t('6 · Contido', '6 · Restrained') : '6'}</>}
      {result.cloud.spell === 'portal' ? t(' · 1 Mana por criatura', ' · 1 Mana per being')
        : <> · {result.cloud.cells} {result.cloud.cells === 1 ? t('quadrado', 'square') : t('quadrados', 'squares')}</>}
      {result.cloud.hour ? t(' · 1 hora', ' · 1 hour') : result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round')}
      {result.cloud.spell === 'portal' ? t(' · Abertura ', ' · Opening ') : ' · '}{result.mana - result.refund}&nbsp;Mana</p>}
    {result.beastArea === gasAttack && result.mark === 'failed' && <p>{t('Falha · metade do dano', 'Miss · half damage')}</p>}
    {[...groups.values()].map(({ labels, outcome, index }) => <div key={index}>
      <p>{labels.join(', ')} · {outcome}{labels.length > 1 && !result.damage[index].immune && t(' por alvo', ' each')}
        {result.damage[index].drained !== undefined && <>
          {result.damageSummary ? t(' · Cura +', ' · Heal +') + result.damage[index].drained + t(' PV', ' HP') : t(' · Dreno ativo', ' · Leech active')}
          {result.concentrated && t(' · Concentração', ' · Focus')}
        </>}
        {result.damage[index].brokeCharm && t(' · Encanto desfeito', ' · Charm broken')}
        {result.damage[index].woke && t(' · Acordou', ' · Woke up')}{result.damage[index].defeated && (labels.length > 1 ? t(' · Derrotados', ' · Defeated') : t(' · Derrotado', ' · Defeated'))}</p>
      {result.damage[index].aged && <div><small>{t('Idade +', 'Age +')}{result.damage[index].aged}
        {t(' anos por 1 Jornada', ' years for 1 Shift')} · d6 ({result.damage[index].aged - result.damage[index].hpLost}) + {result.damage[index].hpLost}</small></div>}
      {!result.damage[index].immune && <DamageAccount result={result.damageSummary?.[index]} lost={result.damage[index].hpLost} />}
    </div>)}
    {conditions?.map(effect => <p key={`${effect.kind}-${effect.target}-${effect.condition}`}>
      {(effect.kind === 'hero' ? heroes : map.enemies).find(({ id }) => id === effect.target)?.name} · {statusRules[effect.condition][language].name}
      {effect.condition === 'burning' && !effect.frostburn && (effect.kind === 'enemy' && result.hex === effect.target
        ? ' · d' + effect.die + t(' · Maldição contínua', ' · Continual Hex') : ' · Cd' + effect.die)}
      {effect.condition === 'burning' && effect.frostburn && (effect.die === 4 ? t(' · d4 · −4 m', ' · d4 · −10 ft') : ' · d6')}
      {(effect.condition === 'burning' ? effect.frostburn : ['berserk', 'blinded', 'charmed', 'frightened', 'confused', 'paralyzed', 'dazed'].includes(effect.condition)) && (
        !(effect.kind === 'enemy' ? map.enemies : heroes).find(actor => actor.id === effect.target)?.conditions.includes(effect.condition)
          ? t(' · efeito encerrado', ' · effect ended')
          : effect.kind === 'enemy' && result.hex === effect.target && !result.glow ? t(' · Maldição contínua', ' · Continual Hex')
          : result.beastArea === shockAttack || result.glow?.spell === 'light' ? ' · Cd4' : result.continual ? t(' · contínuo', ' · continual') : result.concentrated ? t(' · Concentração', ' · Focus') : t(' · nesta rodada', ' · this Round'))}
    </p>)}
  </div>
}

function StrikePreview({ preview, request, pending }: { pending?: boolean; preview: NonNullable<ReturnType<typeof leagueWeaponPreview>>; request: AttackRequest }) {
  const t = useT()
  const source = request.source === 'acid' ? t('Ácido', 'Acid')
    : request.source === 'shock' ? t('Choque', 'Shock')
    : request.source === 'fire' ? t('Fogo', 'Fire')
    : request.source === 'cold' ? t('Frio', 'Cold')
    : request.source === 'untyped' ? t('Dano', 'Damage')
    : request.source === 'pierce' ? t('Perfuração', 'Pierce')
    : request.source === 'slash' ? t('Corte', 'Slash') : t('Contusão', 'Blunt')
  const language = useLanguage()
  const { move } = preview
  const rider = beastMoveText(move, t)
  return <small>{pending && preview.weapon && displayName(language, preview.weapon) + ' · '}{request.thrown && (preview.noDamage ? t('Arremesso', 'Throw') : t('Arremesso · ', 'Throw · '))}{!preview.noDamage && source + ' ' + preview.damage}
    {preview.fog && <strong> · {preview.fog === 'hinder' ? t('Névoa', 'Fog')
      : preview.fog === 'borrowed' ? t('Clarividência evita a névoa', 'Clairvoyance bypasses fog')
      : t('Telepatia atravessa a névoa', 'Telepathy pierces fog')}</strong>}
    {preview.enchantment && <strong> · {preview.enchantment.relicPowers
      ? <RelicPowerLabels powers={preview.enchantment.relicPowers} /> : t('Relíquia temporária', 'Temporary Relic')}
      {request.thrown && t(' · Encantamento termina após o arremesso', ' · Enchantment ends after the throw')}</strong>}
    {rider && (preview.noDamage ? rider : ' · ' + rider)}
    {preview.comboBonus === 'rend' && t(' + 2d8 pelas duas garras', ' + 2d8 for both claws')}
    {' · '}{preview.comboBonus === 'bite' ? t('Acerto automático', 'Automatic hit') : preview.automatic ? t('Crítico automático', 'Automatic crit') : <>
      {t('Crítico', 'Crit')} {preview.critical}+
      {preview.favorCounts ? t(' com Vantagem ou no d20', ' with Favor or on d20') : t(' no d20', ' on d20')}
    </>}
    {!!preview.possibleSneak && <> · {preview.edge > 0 ? t('Ataque Furtivo', 'Sneak Attack') : t('Com Vantagem, Ataque Furtivo', 'With Favor, Sneak Attack')} +{preview.possibleSneak}d4</>}
    {preview.ungarmax && (!preview.fixed || !!preview.possibleSneak || !!preview.sneak) && <strong>{t(' · Fúria devastadora · +1 por dado de dano', ' · Ungarmax · +1 per damage die')}</strong>}
  </small>
}

function TerrainRisk({ actor, target }: { actor: boolean; target: boolean }) {
  const t = useT()
  if (!actor && !target) return null
  return <small>{t('Terreno difícil', 'Difficult terrain')} · {actor && target ? t('ambos vulneráveis', 'both Vulnerable')
    : actor ? t('atacante vulnerável', 'attacker Vulnerable') : t('alvo vulnerável', 'target Vulnerable')}</small>
}

function AttackDice({ dice }: { dice: NonNullable<NonNullable<LeagueBattle['lastAttack']>['dice']> }) {
  const t = useT()
  const { check, damage, difficulty, displacement, critical } = dice
  const { edge, dice: [die] } = check.groups[0]
  return <details className="league-strike-dice">
    <summary>{t('Teste', 'Check')} · {die[0]}{edge && (edge.kind === 'favor' ? ' + ' : ' − ') + edge.faces[0]}
      {displacement && ' − ' + displacement}{(edge || displacement) && ' = ' + targetTotal(dice)} · {t('Dificuldade', 'Difficulty')} {difficulty}
      {critical && t(' · Crítico', ' · Critical')}</summary>
    <DiceResults result={check} penaltyDie={displacement
      ? { label: t('Deslocamento', 'Displacement'), face: displacement, sides: 4 } : undefined} />
    {damage && <LeagueDamageDice roll={damage} />}
  </details>
}

function HoldDefense({ trade }: { trade: () => void }) {
  const t = useT()
  return <div>
    <Button onClick={trade}>{t('Trocar preparo por Defesa', 'Trade Hold for Defense')}</Button>
    <small>{t('Permite usar a arma em vez de Reflexos até rolar o dano dela.', 'Guard with your weapon instead of Reflex until you roll its damage.')}</small>
  </div>
}

function BlastWarning({ battle, item, target }: { battle: LeagueBattle; item: Flask; target: number }) {
  const t = useT()
  if (item !== 'thunderstone' && item !== 'levin-shell') return null
  const hits = blastTargets(battle.encounter, leagueBattleHeroes(battle), target, item)
  const allies = hits.filter(h => h.kind === 'hero').map(h => h.name)
  const others = hits.filter(h => h.kind === 'enemy' && !h.direct).map(h => '#' + h.target)
  return <>{!!allies.length && <strong>{t('Risco para ', 'At risk · ')}{allies.join(', ')}. </strong>}
    {!!others.length && <>{t('Também atinge ', 'Also hits ')}{others.join(', ')}.</>}</>
}

function FlaskPreview({ item }: { item: Flask }) {
  const t = useT()
  if (item === 'tanglefoot-bag') return t('Contém o alvo até escapar. Não funciona debaixo d’água.', 'Restrains until escape. No effect underwater.')
  if (item === 'thunderstone') return t('Ensurdece até Próximo por um turno.', 'Deafens within Near for one turn.')
  if (item === 'levin-shell') return t('Metade do dano a até 2 m. Sofrer dano deixa Atordoado até o fim do próximo turno.', 'Half damage to Close bystanders. Damage causes Dazed through the next turn.')
  if (item === 'frigid-azote') return t('Metade da Velocidade até o fim do próximo turno do alvo.', 'Half Speed through the target’s next turn.')
  if (item === 'dwarfblind-stone') return t('Cega quem tem Visão no Escuro (Cd6).', 'Blinds targets with Darksight (Cd6).')
  if (item === 'alchemists-fire') return t('Em Chamas até apagar com uma Ação (d6).', 'Burning until doused with an Action (d6).')
  if (item === 'holy-water') return t('Dano e Em Chamas (Cd4) só contra mortos-vivos e infernais.', 'Damage and Burning (Cd4) only against Undead or Hellspawn.')
  if (item === 'acid-defoliator') return t('Em Chamas (Cd4) em plantas ou madeira.', 'Burning (Cd4) on plants or wood.')
  if (item === 'acid-oxidizing') return t('Em Chamas (Cd4) em metal.', 'Burning (Cd4) on metal.')
  return t('Em Chamas (Cd4) ao acertar.', 'Burning (Cd4) on hit.')
}

function WeaponImmunity({ source }: { source?: AttackRequest['source'] }) {
  const t = useT()
  if (source === 'shock') return t('Imune a Choque', 'Immune to Shock')
  if (source === 'acid') return t('Imune a Ácido', 'Immune to Acid')
  if (source === 'fire') return t('Imune a Fogo', 'Immune to Fire')
  if (source === 'cold') return t('Imune a Frio', 'Immune to Cold')
  if (source === 'pierce') return t('Imune a Perfuração', 'Immune to Pierce')
  if (source === 'blunt') return t('Imune a Contusão', 'Immune to Blunt')
  if (source === 'slash') return t('Imune a Corte', 'Immune to Slash')
  return t('Imune', 'Immune')
}

function AttackControls({ battle, submit, clock, change }: { change?: string; battle: LeagueBattle; submit: Submit; clock?: number }) {
  const t = useT()
  const english = useLanguage() === 'en'
  if (battle.pending?.kind !== 'weapon') return null
  const { attack } = battle.pending
  const door = attack.request.door && battle.encounter.tokens.find(token => token.id === attack.request.target)
  const lethal = door && clock === explorationClockLimit - 1
  const luck = attack.hero.choices.tracking?.luck ?? deriveCharacter(attack.hero.choices).luck ?? 0
  const flask = weaponFlask(attack.request.weapon)
  const crit = leagueWeaponCheckCritical(attack)
  const object = attack.request.ice || attack.request.door || attack.request.web
  const preview = leagueWeaponPreview(attack)
  const combo = battle.beastCombos?.[attack.hero.id]
  const steps = attack.request.weapon.startsWith('beast-')
    ? formAttacks(battle.encounter, attack.hero).find(a => a.id === (combo?.source ?? attack.request.weapon))?.steps : undefined
  const enemy = !object && battle.encounter.enemies.find(({ id }) => id === attack.request.target)
  return <section className="league-combat-controls league-decision" aria-label={t('Ataque pendente', 'Pending attack')}>
    <div className="league-decision-heading">
      <h3>{t('Ataque de', 'Attack by')} {attack.hero.choices.name}</h3>
      {door && <p>{door.name || t('Porta', 'Door')} · {door.doorDurability?.hp} {t('PV', 'HP')}</p>}
      {enemy && <p>#{enemy.id} · {leagueEnemyName(enemy, english, true)}</p>}
      {enemy && !attack.check && <PrecisionPreview battle={battle} target={enemy.id} marking={attack.request.mark ? attack.hero.id : undefined} />}
      {steps && <strong>Combo · {(combo?.index ?? 0) + 1}/{steps.length}</strong>}
      {!steps && !attack.check && !attack.outcome && <small>{battle.secondWeapons?.[attack.hero.id] === feralAction ? t('Ação da fera', 'Beast Action')
        : battle.secondWeapons?.[attack.hero.id] ? t('Segunda arma', 'Second weapon')
        : battle.pending.resume?.held || leagueCarriedHold(battle, attack.hero.id, 'action') ? t('Ação preparada', 'Held Action')
        : attack.reaction ? t('Ação imediata', 'Immediate Action') : t('1 Ação', '1 Action')}
        {attack.request.mark && t(' · Marca do Caçador', ' · Hunter’s Mark')}
        {attack.request.rage && t(' · Fúria', ' · Rage')}</small>}
      {preview && <p>{t('Dificuldade', 'Difficulty')} <strong>{preview.difficulty}</strong>
        {preview.displaced && (!attack.check || attack.displacement) && t(' · Deslocamento −d4', ' · Displacement −d4')}
        {!attack.check && preview.edge !== 0 && <> · {preview.edge > 0 ? t('Vantagem', 'Favor') : t('Desvantagem', 'Hinder')}</>}
        {preview.passed !== undefined && <> · <strong>{preview.passed
          ? crit ? t('Crítico', 'Critical') : t('Acerto', 'Hit')
          : t('Erro', 'Miss')}</strong></>}
      </p>}
    </div>
    {preview?.ammunition && <small>{displayName(english ? 'en' : 'pt', preview.ammunition.item)} · {preview.ammunition.carried} → {preview.ammunition.carried - 1}
      {t(' · mesmo se errar', ' · even on a miss')}</small>}
    {potionInvisible(attack.hero) && !attack.check && <small>{t('Atacar encerra a poção de invisibilidade, mesmo se errar.', 'Attacking ends the invisibility potion, even on a miss.')}</small>}
    {attack.request.weapon === 'unarmed' && !object && <StickyWarning battle={battle} hero={attack.hero.id} target={attack.request.target} />}
    {preview && !preview.immune && !attack.damage && <StrikePreview pending preview={preview} request={attack.request} />}
    {flask && <small>{t('Uso único.', 'Single use.')} {enemy && <FlaskPreview item={flask} />}{' '}
      {enemy && <BlastWarning battle={battle} item={flask} target={enemy.id} />}</small>}
    {door && clock !== undefined && <strong>{lethal
      ? t('35 → 36/36 · O golpe mata todo o grupo, mesmo sem causar dano.', '35 → 36/36 · The blow kills the party even if it deals no damage.')
      : t(`Golpe na porta · ${clock} → ${clock + 1}/36`, `Door strike · ${clock} → ${clock + 1}/36`)}</strong>}
    {enemy && !preview?.immune && preview?.passed !== false && charmsTarget(battle, attack.hero.id, enemy.id) &&
      <strong>{t('Causar dano desfaz seu encanto.', 'Dealing damage breaks your Charm.')}</strong>}
    {preview?.weak && <strong>{preview.fixed ? t('Fraqueza · +1 de dano e sem Armadura', 'Weakness · +1 damage and no Armor') : t('Fraqueza · +1 dado de dano e sem Armadura', 'Weakness · +1 damage die and no Armor')}</strong>}
    {preview?.immune && <strong><WeaponImmunity source={attack.request.source} /> · {t('A arma não causa dano.', 'The weapon deals no damage.')}</strong>}
    {preview?.sneak && <small>{t('Ataque Furtivo', 'Sneak Attack')} · +{preview.sneak}d4 · {t('Armadura ignorada', 'Armor ignored')} {preview.sneak}</small>}
    {(attack.check || attack.damage) && <div className="league-strike-rolls">
      {attack.check && <DiceResults result={attack.check} penaltyDie={attack.displacement
        ? { label: t('Deslocamento', 'Displacement'), face: attack.displacement, sides: 4 } : undefined} />}
      {attack.damage && <LeagueDamageDice roll={attack.damage} />}
    </div>}
    <div className="league-party-actions">
      {attack.outcome ? <>
        <Button variant="contained" onClick={() => submit({ kind: 'weapon-apply' })}>{t('Aplicar resultado', 'Apply result')}</Button>
        {!!luck && attack.damage && <DamageRerolls change={change} roll={attack.damage}
          reroll={face => submit({ kind: 'weapon-reroll-damage', ...face })} />}
      </> : !attack.check ? <>
        <Button variant="contained" color={lethal ? 'error' : 'primary'} onClick={() => submit({ kind: 'weapon-roll', choice: 'roll' })}>
          {lethal ? t('Rolar dano e desabar', 'Roll damage and collapse') : object || preview?.comboBonus === 'bite' ? t('Rolar dano', 'Roll damage') : t('Rolar ataque', 'Roll attack')}</Button>
        {!object && preview && preview.comboBonus !== 'bite' && <StudyRoll hero={attack.hero} edge={preview.edge} roll={() => submit({ kind: 'weapon-roll', choice: 'study' })} />}
        {!object && preview && preview.comboBonus !== 'bite' && preview.edge >= -1 && preview.edge <= 0 && <Button disabled={!luck || !advanceLeagueBattle(battle, { kind: 'weapon-roll', choice: 'favor' })}
          onClick={() => submit({ kind: 'weapon-roll', choice: 'favor' })}>
          {preview.edge < 0 ? t('Usar Sorte · 1 · Cancelar Desvantagem', 'Spend Luck · 1 · Cancel Hinder')
            : t('Usar Sorte · 1 · Vantagem', 'Spend Luck · 1 · Favor')}</Button>}
        <Button onClick={() => submit({ kind: 'weapon-cancel' })}>{t('Cancelar ataque', 'Cancel attack')}</Button>
      </> : <>
        {crit ? <>
          <Button variant={preview?.stat ? 'text' : 'contained'} onClick={() => submit({ kind: 'weapon-accept', benefit: 'luck' })}>{gainLuckLabel(t, attack.hero)}</Button>
          {!preview?.noDamage && <Button variant={preview?.stat ? 'contained' : 'text'} onClick={() => submit({ kind: 'weapon-accept', benefit: 'damage' })}>
            {t('Somar atributo ao dano', 'Add Stat to damage')} · +{preview?.stat ?? 0}{knackLabel(t, attack.hero)}
          </Button>}
        </> : <Button variant="contained" onClick={() => submit({ kind: 'weapon-accept' })}>{t('Confirmar ataque', 'Confirm attack')}</Button>}
        <CheckRerolls change={change} luck={luck} edge={!!attack.check.groups[0].edge} d4={!!attack.displacement}
          roll={choice => submit({ kind: 'weapon-roll', choice })} />
      </>}
    </div>
  </section>
}

export default function LeagueCombat({ battle, save, leave, room, merchants, returnAtDawn }: {
  merchants?: import('./exploration-merchants').ExplorationMerchant[]
  battle: LeagueBattle
  save: (battle: LeagueBattle) => boolean
  leave: () => void
  room?: Exploration
  returnAtDawn: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [beingId, setBeingId] = useState<number>()
  const [orderKey, setOrderKey] = useState<string>()
  const [movingBeing, setMovingBeing] = useState<number>()
  const actionPane = useRef<HTMLDivElement>(null)
  const inRoom = !!room
  const pendingAttack = battle.pending?.kind === 'weapon' ? battle.pending.attack : undefined
  const pendingCast = battle.pending?.kind === 'cast' ? battle.pending.cast : undefined
  const initialAttack = pendingAttack?.request
  const [selectedHero, setHero] = useState<number | undefined>(pendingCast?.hero.id ?? pendingAttack?.hero.id)
  const [selectedTarget, setTarget] = useState<number | undefined>(initialAttack?.ice || initialAttack?.web || initialAttack?.door ? undefined : initialAttack?.target)
  const [selectedSurface, setSurface] = useState<number | undefined>(initialAttack?.ice || initialAttack?.web ? initialAttack.target : undefined)
  const [selectedDoor, setDoor] = useState<number | undefined>(initialAttack?.door ? initialAttack.target : undefined)
  const [preferredWeapons, setPreferredWeapons] = useState<Record<number, string>>({})
  const [skillChoice, setSkillChoice] = useState<{ key: string; id: string }>()
  const [sourceChoice, setSource] = useState<{ key: string; value: AttackRequest['source'] }>()
  const [markOnAttack, setMarkOnAttack] = useState(false)
  const [rageOnAttack, setRageOnAttack] = useState(false)
  const [dustedKnuckle, setDustedKnuckle] = useState(false)
  const [activateImbue, setActivateImbue] = useState(true)
  const [benefit, setBenefit] = useState<VirtuosoBenefit>('inspiration')
  const [cone, setCone] = useState<BreathAim>()
  const breathButton = useRef<HTMLButtonElement>(null)
  const [chosenGeometry, setGeometry] = useState<CastGeometry>()
  const geometry: CastGeometry = chosenGeometry ?? { delivery: 'touch' }
  const [spellOpen, setSpellOpen] = useState(false)
  const [trip, setTrip] = useState<{ battle: LeagueBattle; hero: number; invalid?: boolean; cell?: number }>()
  const [heroSheetOpen, setHeroSheetOpen] = useState(false)
  const [castPreview, setCastPreview] = useState<SpellPreview>({ iceSurface: false, waterAndDamage: false, markers: [] })
  const spellPicker = useRef<SpellPicker | null>(null)
  const previewSpell = (next: SpellPreview) => {
    if (next.iceSurface !== castPreview.iceSurface || next.waterAndDamage !== castPreview.waterAndDamage
      || next.position?.x !== castPreview.position?.x || next.position?.y !== castPreview.position?.y
      || JSON.stringify(next.openings) !== JSON.stringify(castPreview.openings)
      || next.markers.join() !== castPreview.markers.join()) setCastPreview(next)
  }
  function revealStrike(restoreFocus = false, onlyIfClipped = false) {
    requestAnimationFrame(() => {
      const pane = actionPane.current
      const turn = pane?.querySelector('.league-turn')
      if (!pane || !turn) return
      const action = turn.querySelector('.league-attack-choice')
      if (restoreFocus) action?.querySelector('button')?.focus({ preventScroll: true })
      if (pane.scrollHeight <= pane.clientHeight) return
      const offset = (action ?? turn).getBoundingClientRect().bottom - pane.getBoundingClientRect().bottom + 4
      if (onlyIfClipped && (!action || offset <= 0 && turn.getBoundingClientRect().top >= pane.getBoundingClientRect().top)) return
      pane.scrollTop += Math.max(turn.getBoundingClientRect().top - pane.getBoundingClientRect().top,
        action && action.clientHeight < pane.clientHeight ? offset : 0)
    })
  }
  const chooseHero = (id: number) => {
    const actor = heroes.find(candidate => candidate.id === id)
    if (actor?.conditions.includes('berserk') || actor?.combat?.attacks.length && !actor.combat.spells.length
      && !actor.conditions.includes('restrained') && !battle.encounter.acted?.heroIds.includes(id)) revealStrike()
    setTrip(undefined)
    setCone(undefined)
    setRecent(undefined)
    if (id !== hero?.id) setSpellOpen(false)
    setHero(id)
    setTarget(undefined)
    setSurface(undefined)
    setDoor(undefined)
    setSkill('')
    setMarkOnAttack(false)
    setRageOnAttack(false)
    setDustedKnuckle(false)
    setGeometry(undefined)
  }
  const heroes = useMemo(() => leagueBattleHeroes(battle), [battle])
  const activeWards = useMemo(() => leagueBattleWards(battle), [battle])
  // A temporary draw and Rage use the pending hero until confirmation or cancellation.
  const mapHeroes = useMemo(() => {
    const pending = battle.pending
    const attack = pending?.kind === 'weapon' ? pending.attack : undefined
    const acting = attack?.request.thrown ? leagueThrowAppearance(attack.hero, attack.request.weapon)
      : attack?.request.rage ? attack.hero : undefined
    const shown = acting ? leagueBattleHeroes({ ...battle, heroes: battle.heroes.map(hero => hero.id === acting.id ? acting : hero) }) : heroes
    if (!battle.focus && !activeWards.length) return shown
    return shown.map(hero => {
      const warded = activeWards.some(ward => ward.targets.includes(hero.id))
      const focus = battle.focus?.[hero.id]?.map(effect => spellVisual(effect.spell))
        .filter(visual => visual !== undefined && !(warded && visual === 'ward'))
      if ((!focus?.length && !warded) || leagueHeroInAntimagic(battle.encounter, hero.id)) return hero
      return { ...hero, mapMagic: { focus, warded } }
    })
  }, [battle, heroes, activeWards])
  const [landing, setLanding] = useState<LeagueBattle>()
  const [recent, setRecent] = useState<object | undefined>(() => {
    // Restore a still-present area without replaying transient casting effects.
    const receipt = battle.lastCast?.cloud
    return receipt && receipt.spell !== 'portal' && battle.phase === 'heroes' && !battle.pending && battle.encounter.spellZones?.some(zone =>
      zone.id === receipt.zone && zone.kind === receipt.spell) ? battle.lastCast : undefined
  })
  const priorBattle = useRef(battle)
  useLayoutEffect(() => {
    const prior = priorBattle.current
    priorBattle.current = battle
    if (prior.lastAttack !== battle.lastAttack) setRecent(battle.lastAttack)
    else if (prior.lastCast !== battle.lastCast) setRecent(battle.lastCast)
    else if (prior.lastDefense !== battle.lastDefense) setRecent(battle.lastDefense)
    else if (prior !== battle && prior.answers === battle.answers && !battle.contact?.relay) setRecent(undefined)
    const trips = takeLeagueInk(battle.encounter)
    const effects = [battle.lastAttack, battle.lastCast, battle.lastOrder, battle.lastDefense, battle.lastRevival, battle.lastLanding, battle.lastHands].flatMap(takeLeagueInk)
    if (!effects.length && !trips.length) { setLanding(undefined); return }
    // The destination is already committed. Blink needs no pre-impact pose or delay.
    setLanding(trips.length ? undefined : prior)
    let timer: number | undefined
    const frame = requestAnimationFrame(() => {
      for (const effect of trips) showImpact(effect, '.league-room .gm-grid:not(.gm-public-map)')
      let contact = 0
      for (const effect of effects) {
        showImpact(effect, '.league-room .gm-grid:not(.gm-public-map)')
        contact = Math.max(contact, impactContact.get(effect) ?? 0)
      }
      const remaining = contact - performance.now()
      if (remaining > 0) timer = window.setTimeout(() => setLanding(undefined), remaining + 60)
      else setLanding(undefined)
    })
    return () => { cancelAnimationFrame(frame); clearTimeout(timer) }
  }, [battle])
  const mustDouse = heroes.some(({ effects }) => leagueBurns(effects).length)
  let leaveLabel = mustDouse ? t('Abafar chamas e voltar ao exterior', 'Douse flames and return to the exterior')
    : t('Voltar ao exterior', 'Return to the exterior')
  if (inRoom) {
    leaveLabel = battle.phase === 'withdrawn'
      ? mustDouse ? t('Abafar chamas e concluir retirada', 'Douse flames and finish withdrawing') : t('Concluir retirada', 'Finish withdrawing')
      : mustDouse ? t('Abafar chamas e continuar exploração', 'Douse flames and continue exploring') : t('Continuar exploração', 'Continue exploring')
  }
  const living = heroes.filter(({ hp }) => (hp ?? 0) > 0)
  const exchange = battle.pending?.kind === 'defense' ? battle.pending.exchange : undefined
  const reaction = exchange?.reaction
  const held = exchange?.held
  const actingEnemy = held && battle.encounter.enemies.find(({ id }) => id === exchange?.enemyId)
  const actingAction = actingEnemy && leagueEnemyActions(actingEnemy).find(({ id }) => id === exchange?.queue[0]?.action)
  const missed = battle.encounter.time.round === 1 ? battle.missedFirstTurn : undefined
  const maintaining = battle.pending?.kind === 'freeze-focus' ? hostileUpkeep(battle.focus, battle.encounter.time.round)
    : battle.pending?.kind === 'ward-focus' ? leagueWardUpkeep(battle.focus, battle.encounter.time.round) : undefined
  const crossing = battle.pending?.kind === 'portal-check' ? battle.pending : undefined
  const portalCaster = crossing && battle.encounter.spellZones?.find(z => z.id === crossing.zone)?.caster
  const acting = battle.pending?.kind === 'tar' || battle.pending?.kind === 'sticky' || battle.pending?.kind === 'escape' || battle.pending?.kind === 'control' ? battle.pending.hero : portalCaster ?? maintaining?.caster ?? pendingCast?.hero.id ?? pendingAttack?.hero.id ?? reaction ?? exchange?.queue[0]?.target?.id ?? selectedHero
  const hero = living.find(({ id }) => id === acting) ?? living.find(({ id }) => !missed?.includes(id)) ?? living[0]
  const member = battle.heroes.find(({ id }) => id === hero?.id)
  const partyHero = member && leagueBattlePartyHero(battle, member)
  // Keep the target under the incoming wave until contact. The committed
  // position and path then go through the normal GM movement player.
  const delayCast = landing && landing.lastCast !== battle.lastCast &&
    (battle.lastCast?.disguises || battle.lastCast?.counter || battle.lastCast?.dispelled || battle.lastCast?.ashes || battle.lastCast?.speakers || battle.lastCast?.summons || battle.lastCast?.rust || battle.lastCast?.launch || battle.lastCast?.pushed?.length || battle.lastCast?.dispersed || battle.lastCast?.cloud || battle.lastCast?.glow || battle.lastCast?.doomed || battle.lastCast?.gear || battle.lastCast?.earth || battle.lastCast?.shrunk || battle.lastCast?.tempo || battle.lastCast?.conditions?.length || battle.lastCast?.damage.some(hit => hit.woke || hit.brokeCharm || hit.drained !== undefined))
  const delayWake = landing && landing.lastAttack !== battle.lastAttack && (battle.lastAttack?.flask || battle.lastAttack?.haymaker || battle.lastAttack?.woke || battle.lastAttack?.brokeCharm || battle.lastAttack?.beast?.status && !battle.lastAttack.beast.pulled)
  const delayRevert = landing && (landing.lastCast !== battle.lastCast || landing.lastAttack !== battle.lastAttack)
    && landing.encounter.druidForms?.some(form => !gmHeroForm(battle.encounter, form.heroId))
  const projected = landing && (delayCast || delayWake || delayRevert) ? landing.encounter : battle.encounter
  const map = useMemo(() => {
    const terrain = leagueRoomLabels(leagueCombatTerrain(projected), english, true)
    const loot = new Set(room?.containers?.filter(({ room: id }) => id === room.current).map(({ token }) => token))
    return { ...terrain, tokens: terrain.tokens.filter((token) => token.publication?.visible !== false
      && (token.door || token.terrain || !loot.has(token.id))).map(token => loot.has(token.id) ? token : leagueScenery(token)),
      enemies: terrain.enemies.map((enemy) => {
        const shown = enemy.effects && leagueSuspendsCondition(enemy.effects, 'burning') && leagueEnemyInAntimagic(battle.encounter, enemy.id)
          ? { ...enemy, conditions: enemy.conditions.filter((condition) => condition !== 'burning') } : enemy
        return battle.surrendered?.includes(enemy.id) ? { ...shown, symbol: 'flag' as const, color: 'steel' as const } : shown
      }),
    }
  }, [projected, battle.encounter, battle.surrendered, room?.current, room?.containers, english])
  const sight = hero && focusedSight(battle.focus, hero.id)
  const perception = useMemo(() => hero && perceptionFor(battle, hero.id), [battle, hero])
  const sheet = partyHero && deriveCharacter(partyHero.choices)
  const piles = useMemo(() => {
    const byCell = new Map<string, { x: number; y: number; count: number }>()
    for (const drop of battle.thrownWeapons ?? []) {
      if (!drop.shed) continue
      const { x, y } = drop
      const key = x + ',' + y
      byCell.set(key, { x, y, count: (byCell.get(key)?.count ?? 0) + 1 })
    }
    return [...byCell.values()]
  }, [battle.thrownWeapons])
  const perceivedMap = useMemo(() => {
    const invisible = map.enemies.filter(e => e.hp && e.conditions.includes('invisible')).map(e => e.id)
    if (!invisible.length && !piles.length) return map
    const tokens = map.tokens.filter(t => !t.enemyId || !invisible.includes(t.enemyId)
      || hero && sensesBeing(map, hero.id, t, perception, hero.conditions.includes('blinded')))
    // Draw the same sword as a post-battle recovery pile. Do not mask an
    // actor standing over it or add an obstacle to the movement solver.
    piles.forEach(({x, y}, index) => {
      if (!tokens.some(token => token.kind !== 'object' && gmFootprintCells(token).some(p => p.x === x && p.y === y)))
        tokens.push({ id: -20000 - index, x, y, kind: 'object', symbol: 'sword', color: 'steel',
          name: english ? 'Dropped gear' : 'Equipamento no chão' })
    })
    return { ...map, tokens }
  }, [map, hero, perception, piles, english])
  const shape = gmDruidProfile(gmHeroForm(battle.encounter, hero?.id))
  const shapeFocus = hero && battle.focus?.[hero.id]?.find(e => e.spell === 'polymorph' && e.targets.length === 1 && e.targets[0] === hero.id)
  const natural = shape && sheet && partyHero && !leagueHeroInAntimagic(battle.encounter, partyHero.id)
    ? formAttacks(battle.encounter, partyHero, sheet, english).map(attack => ({ id: attack.id, attack, label: attack.name, thrown: false })) : []
  const weapons = sheet?.gear.attacks.map((attack, index) => ({ id: attack.id, attack,
    label: english ? hero?.combat?.attacks[index]?.names[1] ?? attack.name : attack.name, thrown: false })) ?? []
  const throws = partyHero && sheet ? leagueThrowableWeapons(partyHero, sheet).map(({ attack, line }) => ({
    id: `${attack.id}:throw`, attack, label: english ? line.item.original ?? attack.name : attack.name, thrown: true,
  })) : []
  const second = hero && battle.secondWeapons?.[hero.id]
  const combo = hero && battle.beastCombos?.[hero.id]
  const sequence = combo && natural.find(a => a.id === combo.source)?.attack.steps
  const attacks = hero?.gaseous ? [] : (shape && !shape.profile.id.startsWith('ape') && natural.length ? natural : [...natural, ...weapons, ...throws]).filter(({ attack }) => !second || (sequence && combo ? attack.id === sequence[combo.index] : second === feralAction ? attack.id.startsWith('beast-') : attack.id === second))
    .map((option) => {
      const match = sheet?.gear.equipped.find(({ line, copy }) => `${line.key}-${copy}` === option.attack.id)
      return match && sheet?.gear.equipped.some((other) => other !== match && other.line === match.line)
        ? { ...option, label: `${option.label} #${match.copy}` } : option
    })
  const hands = partyHero && sheet && handLoadout(partyHero.choices, sheet.gear)
  const needsFreeHand = !second && hands?.left && hands.right && sheet?.gear.lines.some(line =>
    line.carried && line.item.weapon?.properties.includes('thrown') &&
    !sheet.gear.equipped.some(item => item.line === line))
  const setWeapon = (id: string) => {
    if (hero) setPreferredWeapons(previous => ({ ...previous, [hero.id]: id }))
  }
  const selectedWeapon = attacks.find(({ id }) => hero && id === preferredWeapons[hero.id])
    ?? attacks.find(({ id }) => id.startsWith('beast-'))
    ?? attacks.find(({ attack }) => attack.mechanics.ammunition)
    ?? attacks.find(option => !option.thrown && sheet?.gear.equipped.some(({ line, copy }) => option.id === `${line.key}-${copy}`))
    ?? attacks[0]
  const throwingOptions = attacks.filter(option => option.thrown && option !== selectedWeapon)
  const weapon = selectedWeapon?.attack
  const ammo = weapon?.mechanics.ammunition
  const supply = ammo?.find(({ item }) => item.ammunition?.container) ?? ammo?.[0]
  const sourceKey = `${hero?.id}:${weapon?.id}`
  const item = weapon && itemById.get(weapon.id.replace(/(@[^@]+)?-\d+$/, ''))
  const suggested = weapon && gmAttackDamageType([weapon.name, item?.original ?? ''])
  const beastAttack = natural.find(({ id }) => id === weapon?.id)?.attack
  const flask = weapon && weaponFlask(weapon.id)
  const source = flask ? flaskSource(flask) : sourceChoice?.key === sourceKey ? sourceChoice.value
    : beastAttack?.naturalSource ?? (physicalSource(suggested) ? suggested
      : ammo && supply?.item.ammunition?.kind !== 'sling-stones' ? 'pierce' as const : 'blunt' as const)
  const setSkill = (id: string) => setSkillChoice(id ? { key: sourceKey, id } : undefined)
  const preferred = weapon && preferredAttackSkill(weapon.skills)
  const eureka = sheet?.heroClass?.id === 'alchemist' && sheet.level >= 2
  const craft = eureka && weapon?.skills.find(s => s.id === 'craft' && s.difficulty === preferred?.difficulty)
  const skill = weapon && (weapon.skills.find(s => skillChoice?.key === sourceKey && skillChoice.id === s.id) ?? (craft || preferred))
  const targets = map.enemies.filter(({ id, hp }) => {
    const token = linkedToken(map, { type: 'creature', id })
    return hp > 0 && token && gmTokenSide(token) === 'opposition'
  })
  const terrain = leagueCombatTerrain(battle.encounter)
  const marker = hero && linkedToken(battle.encounter, { type: 'hero', id: hero.id })
  const target = targets.find(({ id }) => id === selectedTarget)
    ?? (marker && weapon ? targets.find(({ id }) => {
      const token = linkedToken(map, { type: 'creature', id })
      return token && !leagueShotBlock(terrain, marker, token, selectedWeapon?.thrown ? null : weapon.rangeFeet)
    }) : undefined) ?? targets[0]
  const surfaces = map.tokens.filter(({ spellIce, spiderWeb }) => spellIce || spiderWeb)
  const attackSurface = surfaces.find(({ id }) => id === selectedSurface)
  const door = map.tokens.find(({ id, door }) => id === selectedDoor && door)
  const attackDoor = door?.doorDurability && door
  const guideRounds = Math.max(0, ...target?.effects?.filter(e => e.name.startsWith('guide:') && e.name.endsWith(':timed'))
    .map(e => e.remaining ?? 0) ?? [])
  const movement = marker && leagueParticipantMovement(battle.encounter, marker, hero)
  const mode: GmMovementMode = movement && movement.movementMode || 'walk'
  const moves = useMemo(() => leagueBattleMoves(battle, hero?.id ?? 0, mode), [battle, hero?.id, mode])
  const heroTurn = battle.phase === 'heroes' && !battle.pending
  const carriedAction = hero && battle.encounter.acted?.heroIds.includes(hero.id) && leagueCarriedHold(battle, hero.id, 'action')
  const actionWindow = reaction !== undefined && held !== 'move'
  const reserved = hero && battle.holds?.find(({ hero: owner }) => owner === hero.id)
  const exits = heroTurn ? leagueExits(battle.encounter) : []
  const hasExit = exits.length > 0
  const withdrawal = hasExit ? leagueWithdrawal(battle) : undefined
  const blocker = withdrawal?.blocked ? withdrawal : undefined
  const readyToWithdraw = !!withdrawal && !blocker
  const withdrawalReason = blocker && {
    berserk: battle.heroes.find(({ id }) => id === blocker.hero.id)?.choices.tracking?.conditions?.some(({ id, note }) =>
      id === 'berserk' && note === 'rage')
      ? t('Em Fúria, não pode recuar. Termine o turno sem ter atacado ou sofrido dano desde o último turno.',
        'Cannot withdraw while Raging. End the turn without attacking or taking damage since the last turn.')
      : t('Não pode recuar enquanto estiver em Fúria.', 'Cannot withdraw while Berserk.'),
    adhere: t('Descole do limo e saia da área antes de recuar.', 'Unstick and leave the slime before withdrawing.'),
    action: t('Precisa de uma Ação disponível.', 'Needs an available Action.'),
    move: t('Precisa de Movimento disponível.', 'Needs an available Move.'),
    line: t('Aproxime-se da entrada ou de um aliado na fila.', 'Move Close to the entrance or an ally in line.'),
    path: t('Precisa de um caminho livre até a entrada dentro do Movimento restante.',
      'Needs a clear path to the entrance within the remaining Move.'),
  }[blocker.blocked]
  const routeControls = hasExit && <div className="league-retreat">
      <div className="league-party-actions">{exits.map((exit) => <Button key={exit.id} variant="outlined"
        aria-pressed={door?.id === exit.id} onClick={() => { setDoor(exit.id); setSurface(undefined) }}>
        {t('Rota de retirada', 'Withdrawal route')} · {exit.x + 1}, {exit.y + 1}</Button>)}
        <Button variant={readyToWithdraw ? 'contained' : 'outlined'} disabled={!readyToWithdraw}
          aria-describedby={blocker ? 'league-retreat-block' : undefined} onClick={() => submit({ kind: 'withdraw' })}>
          {t('Recuar em grupo', 'Withdraw as a group')}</Button>
      </div>
      {blocker && <p id="league-retreat-block"><strong>{blocker.hero.name}</strong> · {withdrawalReason}</p>}
      <p className="quiet">{t('Reúna os heróis de pé na entrada indicada. Cada um gasta a Ação e o Movimento restante. A perseguição pode impedir a retirada.',
        'Gather standing Heroes at the indicated entrance. Each spends their Action and remaining Move. Pursuit can prevent withdrawal.')}</p>
    </div>
  const attackTarget = attackDoor || attackSurface || target
  const destination = attackDoor || attackSurface || (target && linkedToken(map, { type: 'creature', id: target.id }))
  const allies = marker && destination && !attackSurface && !attackDoor ? gmAttackFlank(map, heroes, marker, destination) : []
  const exposed = marker && gmFlankers(map, marker, heroes)
  const shotTerrain = attackDoor ? { ...terrain, tokens: terrain.tokens.filter(({ id }) => id !== attackDoor.id) } : terrain
  const shotBlock = marker && weapon && destination
    ? leagueShotBlock(shotTerrain, marker, destination, selectedWeapon?.thrown ? null : weapon.rangeFeet, !!attackSurface?.spellIce) : undefined
  const throwBand = selectedWeapon?.thrown && !shotBlock && marker && destination
    ? leagueThrowBand(shotTerrain, marker, destination, selectedWeapon.attack, !!attackSurface?.spellIce) : undefined
  const loadout = heroTurn && !ammo && hands
  const drawHand = loadout && (!loadout.right ? 'right' as const : !loadout.left ? 'left' as const : undefined)
  const drawable = sheet && loadout && drawHand ? handChoices(sheet.gear, loadout, drawHand).filter((option) =>
    option.kind === 'weapon' && !weapons.some(({ id }) => id === `${option.line.key}-${option.copy}`)) : []
  const spare = drawable.find(({ line }) => line.item.weapon?.ammo)
    ?? drawable.find(({ line }) => line.item.weapon?.properties.includes('thrown'))
  const draw = hero && drawHand && spare && { kind: 'hand-change' as const, hero: hero.id, hand: drawHand, item: spare.id, cost: 'move' as const }
  const stow = heroTurn && hero && !second && hands?.left?.kind === 'weapon' && hands.left.hands === 2 &&
    { kind: 'hand-change' as const, hero: hero.id, hand: 'left' as const, item: '', cost: 'move' as const }
  const swapCost = hero?.conditions.includes('dazed') ? t('Movimento e Ação', 'Move and Action') : t('abrir mão do Movimento', 'skip Move')
  const hunter = sheet?.features.some(({ id }) => id === 'hunters-mark')
  const barbarian = sheet?.features.some(({ id }) => id === 'rage')
  const canRage = !!barbarian && !hero?.conditions.includes('berserk')
  const marked = hero && targets.find(({ id }) => id === battle.hunterMarks?.[hero.id])
  const markMove = hero && hunter && heroTurn && !attackSurface && !attackDoor && target && target.id !== marked?.id &&
    <Button variant="outlined" disabled={!advanceLeagueBattle(battle, { kind: 'hunters-mark', hero: hero.id, target: target.id })}
      onClick={() => submit({ kind: 'hunters-mark', hero: hero.id, target: target.id })}>{t('Marcar · abrir mão do Movimento', 'Mark · give up Move')}</Button>
  const imbue = !attackDoor && !attackSurface && weapon && partyHero && leagueReadyImbue(partyHero, weapon.id)
  const brawlDamage = skill?.id === 'brawl' ? weapon?.alternativeDamage : undefined
  const benefitNames: Record<VirtuosoBenefit, string> = {
    inspiration: t('Inspiração', 'Inspiration'), resolve: t('Resolução', 'Resolve'), valor: t('Valor', 'Valor'),
  }
  const request = weapon && skill && attackTarget ? { weapon: weapon.id, skill: skill.id, target: attackTarget.id, source,
    ...(selectedWeapon?.thrown && { thrown: true as const }),
    ...(!attackDoor && !attackSurface && hunter && markOnAttack && { mark: true as const }),
    ...(!attackDoor && !attackSurface && canRage && rageOnAttack && { rage: true as const }),
    ...(imbue && activateImbue && { imbue: true as const }),
    ...(brawlDamage && dustedKnuckle && { dustedKnuckle: true as const }),
    ...(attackDoor ? { door: true as const } : attackSurface?.spiderWeb ? { web: true as const } : attackSurface && { ice: true as const }) } : undefined
  const canAttack = (heroTurn || actionWindow) && request && hero
    && advanceLeagueBattle(battle, { kind: 'weapon', hero: hero.id, request })
  const aimName = displayName(language, perkById.get('sharpshooter')!)
  const aimOffer = heroTurn && hero && sheet?.countPerk('sharpshooter') && skill?.id === 'ranged' && !second
  const steadyActive = hero && battle.focus?.[hero.id]?.some(f => f.spell === steadyAim)
  const steady = aimOffer && !steadyActive && hero ? advanceLeagueBattle(battle, { kind: 'sharpshooter', hero: hero.id }) : undefined
  const aimed = steady && hero && request && advanceLeagueBattle(steady, { kind: 'weapon', hero: hero.id, request })
  const aimedCritical = aimed?.pending?.kind === 'weapon' ? leagueWeaponPreview(aimed.pending.attack)?.critical : undefined
  const lostFocus = hero && steady && battle.focus?.[hero.id]?.filter(f => !steady.focus?.[hero.id]?.includes(f))
  const strikePreview = canAttack && canAttack.pending?.kind === 'weapon' ? leagueWeaponPreview(canAttack.pending.attack) : undefined
  const directRoll = strikePreview && heroTurn && !second && !carriedAction && !request?.imbue
    && sheet && partyHero && currentResources(sheet, partyHero.choices.tracking).luck === 0
    && !(partyHero.choices.tracking?.counters?.study && strikePreview.edge >= -1 && strikePreview.edge <= 0)
  const charging = hero && beastAttack && beastRecharge(battle.effects[hero.id], beastAttack.id)
  const reason = canAttack || !hero ? undefined
    : charging ? t('Recarregando Cd', 'Recharging Cd') + charging
    : missed?.includes(hero.id) ? t('Perdeu o primeiro turno.', 'Missed the first turn.')
    : !second && !actionWindow && !carriedAction && battle.encounter.acted?.heroIds.includes(hero.id) ? t('Ação já usada.', 'Action already spent.')
    : hero.conditions.includes('charmed') && !hero.effects?.some(effect => effect.charmCaster) ? t('Enfeitiçado.', 'Charmed.')
    : hero.conditions.includes('incapacitated') ? t('Incapacitado.', 'Incapacitated.')
    : ammo && !supply ? t('Sem munição compatível na carga.', 'No compatible ammunition carried.')
    : !destination ? t('Escolha um alvo.', 'Choose a target.')
    : (attackDoor || attackSurface) && beastAttack && !beastAttack.mechanics.damage.base ? t('Escolha um Ser.', 'Choose a Being.')
    : beastAttack?.move === 'web' && target?.effects?.some(e => e.webSource !== undefined) ? t('Alvo já preso na teia.', 'Target already webbed.')
    : requiresHold(beastAttack?.move) && !target?.conditions.includes('restrained') ? t('Requer alvo Contido.', 'Requires a Restrained target.')
    : beastAttack?.move === 'tongue' && marker && !beastSizeAllows(map, marker, destination, 'tongue') ? t('A língua só alcança Seres Médios ou menores.', 'Tongue requires a Medium or smaller Being.')
    : shotBlock === 'range' ? t('Fora de alcance', 'Out of range')
    : shotBlock === 'blocked' ? t('Linha de visão bloqueada', 'Line of sight blocked')
    : weapon?.mechanics.damage.countdown ? t('Dano por contagem regressiva indisponível.', 'Countdown damage unavailable.')
    : t('Ataque indisponível para esta arma e alvo.', 'Attack unavailable for this weapon and target.')
  const reachable = reason && shotBlock && marker && request && hero && ammo && supply && targets.find((other) =>
    other.id !== target?.id && advanceLeagueBattle(battle, { kind: 'weapon', hero: hero.id,
      request: { ...request, target: other.id, door: undefined, ice: undefined, web: undefined } }))
  const firingPosition = heroTurn && hero && marker && request && target && !attackDoor && !attackSurface && shotBlock
    && (!ammo || supply || request.thrown) && (!battle.encounter.acted?.heroIds.includes(hero.id) || second || carriedAction)
    && [...moves].sort((a, b) => a.cost - b.cost).find(({ x, y }) => {
      if (!destination || leagueShotBlock(terrain, { ...marker, x, y }, destination, request.thrown ? null : weapon!.rangeFeet)) return false
      const moved = advanceLeagueBattle(battle, { kind: 'move', hero: hero.id, point: { x, y }, mode })
      return moved && advanceLeagueBattle(moved, { kind: 'weapon', hero: hero.id, request })
    })
  const [dig, setDig] = useState<DigAim>()
  const excavation = dig?.battle === battle ? dig : undefined
  const deposits = useMemo(() => {
    if (!excavation) return []
    const { hero, focus } = excavation
    const board = battle.encounter
    const result = []
    for (let y = 0; y < board.rows; y++) for (let x = 0; x < board.columns; x++) {
      if (planEarth(board, hero, focus.ground, { operation: 'dig', to: { x, y } })) result.push({ x, y })
    }
    return result
  }, [battle, excavation?.hero, excavation?.focus])
  const deposit = deposits.find(p => p.x === excavation?.to?.x && p.y === excavation.to.y)
  const [journey, setJourney] = useState<Journey>()
  const passage = journey?.battle === battle ? journey : undefined
  const destinations = useMemo(() => {
    const token = passage && battle.encounter.tokens.find(t => t.id === passage.token)
    const route = token && passagePlan(battle.encounter, heroes, passage.zone, token)
    return route ? leagueAreaCells(battle.encounter, route.accepts) : []
  }, [battle, heroes, passage])
  const [focusResult, setFocusResult] = useState<string>()
  const actionReceipt = useRef<HTMLDivElement>(null)
  const [learned, setLearned] = useState<{ hero: number; spell: string }>()
  const [reroll, setReroll] = useState<ReturnType<typeof rerollReceipt>>()
  const [hazard, setHazard] = useState<{ command: Extract<LeagueBattleCommand, { kind: 'move' | 'blink' | 'portal-cross' }>; traveler: number; cost?: number; gas: boolean; vulnerable: boolean; burns: number[]; sustained: number[]; check: boolean; restrained: boolean }>()
  const submit = (command: LeagueBattleCommand, confirmed = false): boolean => {
    let next = advanceLeagueBattle(battle, command)
    const traveler = command.kind === 'portal-cross' ? battle.encounter.tokens.find(t => t.id === command.token)?.heroId
      : command.kind === 'move' || command.kind === 'blink' ? command.hero : undefined
    if (!confirmed && next && traveler && (command.kind === 'move' || command.kind === 'blink' || command.kind === 'portal-cross')) {
      const prior = battle.effects[traveler] ?? []
      const check = next.pending?.kind === 'freeze-focus'
      const preview = check ? syncSpellFields(next, true) : next
      const entered = (preview.effects[traveler] ?? []).filter(e => e.gasCloud ? !prior.some(p => p.gasCloud)
        : e.fieldContact && !prior.some(p => p.fieldContact?.zone === e.fieldContact?.zone))
      if (entered.length) {
        const cost = command.kind === 'move' ? moves.find(p => p.x === command.point.x && p.y === command.point.y)?.cost : undefined
        setHazard({ command, traveler, cost, gas: entered.some(e => e.gasCloud), vulnerable: entered.some(e => e.condition === 'vulnerable'),
          check, burns: entered.flatMap(e => e.fieldContact?.die ?? []),
          sustained: entered.flatMap(e => e.fieldContact?.die && preview.encounter.spellZones?.some(zone =>
            zone.id === e.fieldContact?.zone && zone.duration === 'focus') ? [e.fieldContact.die] : []),
          restrained: entered.some(e => e.condition === 'restrained') })
        return false
      }
    }
    // The preview already quotes the roll. When there is no Luck or Study
    // decision, stop only for critical benefits. Save one final state.
    if (command.kind === 'weapon' && directRoll && next?.pending?.kind === 'weapon') {
      const rolled = advanceLeagueBattle(next, { kind: 'weapon-roll', choice: 'roll' })
      if (!rolled) return false
      const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })
      next = accepted ? advanceLeagueBattle(accepted, { kind: 'weapon-apply' }) ?? accepted : rolled
    }
    // Keep Guard dice, secondary Saves and reactions visible. A normal acceptance
    // can resolve the strike in the same local transaction as the player's choice.
    if (command.kind === 'save-accept' && next?.pending?.kind === 'defense' && !next.pending.exchange.incoming?.guard) {
      next = advanceLeagueBattle(next, { kind: 'save-apply', key: command.key }) ?? next
    }
    if (command.kind === 'weapon-roll' && next?.pending?.kind === 'weapon') {
      const { hero } = next.pending.attack
      if (!(hero.choices.tracking?.luck ?? deriveCharacter(hero.choices).luck)) {
        const accepted = advanceLeagueBattle(next, { kind: 'weapon-accept' })
        if (accepted?.pending?.kind === 'weapon' && accepted.pending.attack.damage) next = accepted
      }
    }
    // A miss, immunity or fixed damage leaves no die to inspect or reroll.
    if (command.kind === 'weapon-accept' && next?.pending?.kind === 'weapon'
      && !next.pending.attack.damage?.groups.some(group => group.dice.length)) {
      next = advanceLeagueBattle(next, { kind: 'weapon-apply' }) ?? next
    }
    // With no reroll or critical choice, present the check and damage together.
    // The final confirmation still owns payment, animation and any Ward decision.
    if (command.kind === 'cast-roll' && next?.pending?.kind === 'cast') {
      const spell = next.pending.cast
      const profile = leagueSpellResolutionProfile(spell)
      if (profile?.kind === 'damage' && profile.damage && !profile.antimagic && !profile.resources.luck) {
        next = advanceLeagueBattle(next, { kind: 'cast-accept' }) ?? next
      }
    }
    if (command.kind === 'cast-accept' && next?.pending?.kind === 'cast' && !hexChoicesForCast(next, next.pending.cast).length
      && ((next.pending.cast.request.spell === 'disintegrate' || next.pending.cast.request.spell === 'rust' || next.pending.cast.request.spell === 'terraform') && next.pending.cast.request.mode === 'effect' || next.pending.cast.request.mirage || next.pending.cast.request.spell === 'morph' || next.pending.cast.request.spell === 'shrink' || next.pending.cast.request.spell === 'levitate' || next.pending.cast.request.spell === 'shade' || next.pending.cast.request.spell === 'dispel' || voiceSpell(next.pending.cast.request.spell) || next.pending.cast.request.spell === 'doom' || next.pending.cast.request.spell === 'tempo' || isAffliction(next.pending.cast.request.spell) || sustainedDamage(next.pending.cast.request.spell) && next.pending.cast.request.mode === 'effect'
        || next.pending.cast.request.spell === 'sleep' || next.pending.cast.request.spell === 'hold' || next.pending.cast.request.spell === 'guide'
        || isLeaguePushSpell(next.pending.cast.request.spell) && !next.pending.cast.request.water
        || next.pending.cast.outcome === 'fail' && !next.pending.cast.damage
        && !leagueHeroInAntimagic(next.encounter, next.pending.cast.hero.id))) {
      next = advanceLeagueBattle(next, { kind: 'cast-apply' }) ?? next
    }
    // No Check or roll intervenes for a willing target. Keep the
    // prepared state for the casting animation and persist only the outcome.
    const prepared = command.kind === 'cast' && (command.request.mirage || command.request.summons || command.request.gear || command.request.willing || command.request.beast || (command.request.spell === 'rust' || command.request.earth) && command.request.mode === 'effect') && next?.pending?.kind === 'cast'
      && next.pending.cast.outcome === 'pass' ? next : undefined
    if (prepared) next = advanceLeagueBattle(prepared, { kind: 'cast-apply' })
    if (!next || !save(next)) return false
    if (command.kind === 'weapon-cancel' && !next.pending) revealStrike(true, true)
    if (command.kind === 'link-sense' && command.potion === 'potion-clairvoyance' && command.token
      && !spent && !pickingSpell && !door && strikePreview && !hero?.combat?.spells.length) revealStrike(false, true)
    if (command.kind === 'move' && !next.pending && !confirmed && !pickingSpell && !door && !spent
      && hero?.id === command.hero && !hero.combat?.spells.length && !breathRound && !next.encounter.acted?.heroIds.includes(hero.id)) {
      revealStrike(false, true)
    }
    if (prepared) priorBattle.current = prepared
    if (next.lastCast !== battle.lastCast && (next.lastCast?.disguises || next.lastCast?.counter || next.lastCast?.dispelled || next.lastCast?.ashes || next.lastCast?.speakers || next.lastCast?.summons || next.lastCast?.rust || next.lastCast?.launch || next.lastCast?.pushed?.length || next.lastCast?.dispersed || next.lastCast?.cloud || next.lastCast?.glow || next.lastCast?.doomed || next.lastCast?.gear || next.lastCast?.earth || next.lastCast?.shrunk || next.lastCast?.tempo || next.lastCast?.conditions?.length || next.lastCast?.damage.some(hit => hit.woke || hit.brokeCharm || hit.drained !== undefined))
      || next.lastAttack !== battle.lastAttack && (next.lastAttack?.woke || next.lastAttack?.brokeCharm || next.lastAttack?.beast?.status && !next.lastAttack.beast.pulled)) setLanding(prepared ?? battle)
    setReroll(rerollReceipt(command, battle.pending, next.pending))
    const drinker = command.kind === 'recovery' && next.heroes.find(h => h.id === command.hero)
    const drank = drinker && (drinker.anger?.die ? drinker.anger : drinker.potions?.find(p =>
      !member?.potions?.some(prior => prior.id === p.id)))
    if (drank || command.kind === 'lay-hands' || command.kind === 'page-master' || command.kind === 'recall') {
      // After the modal restores its trigger, keep the cost and next action together.
      requestAnimationFrame(() => {
        if (!actionReceipt.current || !actionPane.current) return
        actionReceipt.current.focus({ preventScroll: true })
        actionPane.current.scrollTop = 0
      })
    }
    if (command.kind === 'lay-hands' && next.lastHands) {
      setFocusResult(handsResult(next, next.lastHands, english))
    } else if (command.kind === 'recovery' && drank) {
      setFocusResult(hero?.name + ' · ' + displayName(language, itemById.get(drank.id)!) + ' · '
        + ('rounds' in drank ? drank.rounds + t(' rodadas', ' rounds') : 'Cd' + drank.die) + ' · ' + (command.cost === 'move'
          ? hero?.conditions.includes('dazed') ? t('Ação e Movimento gastos', 'Action and Move spent') : t('Movimento gasto', 'Move spent')
          : t('1 Ação', '1 Action')))
    } else if (command.kind === 'altitude' && !next.pending) {
      const was = marker?.levitating ?? 0
      setFocusResult(hero?.name + ' · ' + (command.feet ? t('Altura', 'Height') + ' ' + gmFormatMovement(command.feet, english) : t('Pousou', 'Landed'))
        + t(' · Movimento −', ' · Move −') + gmFormatMovement(Math.abs(command.feet - was), english))
    } else if (command.kind === 'page-master' || command.kind === 'recall') {
      const spell = command.kind === 'page-master' ? command.spell : String(command.replacement.after)
      const title = (id: string) => displayName(language, spellById.get(id)!)
      setLearned({ hero: command.hero, spell })
      setSpellOpen(false)
      setGeometry(undefined)
      setFocusResult(hero?.name + ' · ' + (command.kind === 'page-master'
        ? title(spell) + t(' · Esta Jornada · −1 Dado de Estudo', ' · This Shift · −1 Studied Die')
        : title(String(command.replacement.before)) + ' → ' + title(spell)
        + (command.cost === 'move' ? t(' · Movimento gasto', ' · Move spent') : t(' · Ação gasta', ' · Action spent'))
        + (member?.choices.tracking?.counters?.['esoteric-recall'] ? t(' · +1 Fadiga', ' · +1 Fatigue') : '')))
    } else if (command.kind === 'portal-cross' || command.kind === 'portal-accept') {
      setJourney(undefined)
      const route = command.kind === 'portal-cross' ? command : crossing
      const moved = next.encounter.tokens.find(t => t.id === route?.token)
      const arrived = moved && moved.x === route?.point.x && moved.y === route.point.y
      setFocusResult(next.pending?.kind === 'portal-check' ? undefined : 'Portal · ' + (arrived ? portalLabel(route?.point)
        : t('Passagem falhou', 'Crossing failed')) + (moved?.kind === 'object' ? '' : ' · −1 Mana'))
    } else if (command.kind === 'blink') {
      setTrip(undefined)
      setFocusResult(t('Teletransporte', 'Blink') + ' · ' + hero?.name + ' → ' + (command.point.x + 1) + ', ' + (command.point.y + 1)
        + t(' · Movimento gasto', ' · Move spent'))
    } else if (battle.pending?.kind === 'tar' && (command.kind === 'tar-accept' || command.kind === 'tar-release')) {
      const { hero, enemy } = battle.pending
      const dice = (state: LeagueBattle) => state.heroes.find(h => h.id === hero)?.choices.tracking?.counters?.study ?? 0
      setFocusResult('#' + enemy + (tarContest(next, enemy) ? t(' · Fuga impedida', ' · Escape stopped') : t(' · Livre', ' · Free'))
        + (dice(next) > dice(battle) ? t(' · Eureca · +1 Dado de Estudo', ' · Eureka · +1 Studied Die') : ''))
    } else if (command.kind === 'sticky-accept' && battle.pending?.kind === 'sticky') {
      const source = battle.pending.enemy
      const bound = next.effects[command.hero]?.some(effect => effect.restraintSource?.enemy === source)
      setFocusResult(hero?.name + ' · ' + (bound ? t('Contido pelo cubo', 'Restrained by the Cube') : t('Resistiu ao contato', 'Resisted contact')))
    } else if (command.kind === 'golden-needle') {
      const name = heroes.find(entry => entry.id === command.target)?.name
      setFocusResult(t(`Petrificação desfeita · ${name} · −1 Agulha dourada`, `${name} restored to flesh · −1 Golden Needle`))
    } else if (command.kind === 'control-accept' && battle.pending?.kind === 'control') {
      const { hero, enemy, cost } = battle.pending
      const passed = next.control?.some(b => b.hero === hero && b.enemy === enemy)
      setFocusResult('#' + enemy + (passed ? t(' · Sob controle', ' · Controlled') : t(' · Falha', ' · Failure'))
        + (cost === 'action' ? t(' · Ação gasta', ' · Action spent') : t(' · Movimento gasto', ' · Move spent')))
    } else if (command.kind === 'collect-forge') {
      const item = map.tokens.find(t => t.id === command.token)
      setFocusResult(hero?.name + ' · ' + item?.name + t(' na carga · ', ' in pack · ')
        + (command.cost === 'move' ? t('Movimento gasto', 'Move spent') : t('Ação gasta', 'Action spent')))
    } else if (command.kind === 'drop-focus') {
      setFocusResult(t('Concentração encerrada', 'Focus ended') + ' · ' + focusName(language, command.spell))
    } else if (command.kind === 'dismiss-continual') {
      setFocusResult(t('Efeito contínuo encerrado', 'Continual effect ended'))
    } else if (battle.pending?.kind === 'freeze-focus' && battle.pending.struggle &&
      (command.kind === 'freeze-upkeep-accept' || command.kind === 'freeze-upkeep-decline')) {
      const enemy = battle.pending.struggle
      const hold = sproutContest(battle.encounter, enemy)
      const caster = battle.heroes.find(hero => hero.id === command.caster)
      const difficulty = hold && caster && spellForCalculator(deriveCharacter(caster.choices), hold.spell)?.casts[hold.source]?.difficulty
      const stopped = hold && difficulty != null && command.kind === 'freeze-upkeep-accept'
        && upkeepTargets(battle.encounter, hold, battle.pending, difficulty).pass
      setFocusResult('#' + enemy + (stopped ? t(' · Fuga impedida', ' · Escape stopped') : t(' · Livre', ' · Free')))
    } else if (maintaining && (maintaining.spell === 'rust' || maintaining.spell === 'morph' || maintaining.spell === 'shrink' || maintaining.spell === 'levitate' || maintaining.spell === 'shade' || voiceSpell(maintaining.spell) || maintaining.spell === 'doom' || maintaining.spell === 'polymorph' || maintaining.spell === 'tempo' || isAffliction(maintaining.spell) || sustainedDamage(maintaining.spell)) && (command.kind === 'freeze-upkeep-accept' || command.kind === 'freeze-upkeep-decline')) {
      const active = next.focus?.[command.caster]?.some(entry => entry.spell === maintaining.spell)
      setFocusResult(displayName(language, spellById.get(maintaining.spell)!) + ' · ' + (active ? t('Concentração', 'Focus')
        : command.kind === 'freeze-upkeep-accept' && command.continual ? t('Contínuo', 'Continual') : t('Efeito encerrado', 'Effect ended')))
    } else if (maintaining?.spell === 'hold' && (command.kind === 'freeze-upkeep-accept' || command.kind === 'freeze-upkeep-decline')) {
      setFocusResult(next.focus?.[command.caster]?.some(entry => entry.spell === 'hold')
        ? t('Imobilizar mantido', 'Hold maintained') : t('Imobilizar encerrado', 'Hold ended'))
    } else if (maintaining?.spell === 'guide' && (command.kind === 'freeze-upkeep-accept' || command.kind === 'freeze-upkeep-decline')) {
      const maintained = next.focus?.[command.caster]?.some(entry => entry.spell === 'guide')
      const extended = command.kind === 'freeze-upkeep-accept' && command.guideCrit && maintaining.enemies.some(id => guided(next.encounter, id))
      setFocusResult(extended ? t('Marca Mística · 1 minuto', 'Guide · 1 minute')
        : maintained ? t('Marca Mística mantida', 'Guide maintained') : t('Marca Mística encerrada', 'Guide ended'))
    } else if (command.kind !== 'link-sense') setFocusResult(undefined)
    if (command.kind === 'cast') {
      setSpellOpen(false)
      setGeometry(undefined)
    }
    return true
  }
  const phase = {
    surprise: t('Surpresa', 'Surprise'), heroes: t('Turno dos heróis', 'Heroes’ turn'), enemies: t('Turno dos inimigos', 'Enemies’ turn'),
    victory: battle.contact?.passage || battle.controlPass ? t('Passagem pacífica', 'Peaceful passage') : t('Vitória', 'Victory'), defeat: t('Derrota', 'Defeat'), withdrawn: t('Retirada concluída', 'Withdrawal complete'),
  }[battle.phase]
  const spent = heroTurn && hero && battle.encounter.acted?.heroIds.includes(hero.id) && !carriedAction
  const quicken = heroTurn && hero && canQuicken(battle, hero.id)
  const remainingActions = living.filter(entry => battle.secondWeapons?.[entry.id] ||
    (!missed?.includes(entry.id) && !gmImmobile(entry.conditions) &&
      (!battle.encounter.acted?.heroIds.includes(entry.id) || leagueCarriedHold(battle, entry.id, 'action')
        || (entry.id === hero?.id ? quicken : heroTurn && canQuicken(battle, entry.id))))).length
  const outOfActions = heroTurn && !remainingActions
  const soloHeading = living.length === 1 && reaction === undefined && !outOfActions
  const weaponInfo = held !== 'move' && weapon && <small className="league-weapon-info">{selectedWeapon.label} · {skill && (english ? englishSkills[skill.id] : skill.name)} {skill?.difficulty}
    {supply && <> · {displayName(language, supply.item)}{!supply.item.ammunition?.container && ` ×${supply.carried}`}</>}
  </small>
  const [confirmDrop, setConfirmDrop] = useState(false)
  const falling = heroTurn ? potionFallRisks(battle) : []
  const endTurn = reaction === undefined && <Button className="league-end-turn" variant={!falling.length && outOfActions && !canPassPeacefully(battle) ? 'contained' : 'outlined'}
    aria-label={t('Encerrar turno dos heróis', 'End Heroes’ turn')}
    onClick={() => falling.length ? setConfirmDrop(true) : submit({ kind: 'end-turn' })}>{falling.length
      ? t('Encerrar turno · risco de queda', 'End turn · fall risk') : outOfActions ? t('Encerrar turno dos heróis', 'End Heroes’ turn') : <span>
      {t('Encerrar turno', 'End turn')}
      {heroTurn && living.length > 1 && <small className="league-actions-left">{remainingActions === 1 ? t('Resta 1 herói', '1 Hero left')
        : t(`Restam ${remainingActions} heróis`, `${remainingActions} Heroes left`)}</small>}
    </span>}</Button>
  const blink = useMemo(() => hero && leagueBlinkPlan(battle, hero.id, heroes), [battle, hero, heroes])
  const teleport = blink && trip?.battle === battle && trip.hero === hero?.id ? trip : undefined
  const cells = useMemo(() => blink && teleport ? leagueAreaCells(battle.encounter, blink.accepts) : [],
    [blink, !!teleport, battle.encounter])
  const blinkDestination = teleport?.cell === undefined ? undefined : cells[teleport.cell]
  const aimButton = useRef<HTMLButtonElement>(null)
  const cancelBlink = () => {
    setTrip(undefined)
    requestAnimationFrame(() => aimButton.current?.focus())
  }
  const canRush = heroTurn && hero && !!advanceLeagueBattle(battle, { kind: 'rush', hero: hero.id })
  const canSkip = heroTurn && hero && !!advanceLeagueBattle(battle, { kind: 'skip-move', hero: hero.id })
  const moveNotice = !heroTurn || !hero ? undefined
    : missed?.includes(hero.id) ? undefined
    : battle.skippedMoves.includes(hero.id) ? t('Movimento dispensado.', 'Move skipped.')
    : reserved?.kind === 'move' && !canSkip ? t('Movimento reservado.', 'Move held.')
    : !marker || !movement?.effective || movement.unable ? t('Movimento indisponível neste estado.', 'Cannot move in this state.')
    : !canSkip && marker.movement?.extra && !marker.movement.spent ? t('Correr consumiu a Ação. Escolha um destino.', 'Rush spent your Action. Choose a destination.')
    : !canSkip && (marker.movement?.spent || marker.movement?.extra)
      ? t('O movimento já começou. Não é possível pulá-lo.', 'Movement has started and cannot be skipped.')
    : !canRush && !spent ? t('O estado atual impede Correr.', 'Current conditions prevent Rush.') : undefined
  const actionStatus = spent && reason && !second ? 'league-attack-status' : undefined
  const moveStatus = moveNotice ? 'league-move-status' : undefined
  const strike = battle.lastAttack?.strike
  const response = exchange?.queue[0]?.key
  useLayoutEffect(() => {
    if (actionPane.current) actionPane.current.scrollTop = 0
    if (second === feralAction && !battle.pending && !landing && !selectedDoor) revealStrike()
  }, [battle.phase, battle.encounter.time.round, battle.lastAttack, battle.lastCast, !!landing, !!teleport, focusResult, reserved?.kind, outOfActions, battle.pending?.kind, response, reaction, hero?.id, selectedDoor, exchange?.roll, pendingAttack?.check, pendingAttack?.damage, pendingCast?.check, pendingCast?.damage])
  const mark = exchange && reaction === undefined
    ? linkedToken(map, { type: 'creature', id: exchange.enemyId }) : door ?? destination
  const cast = pendingCast
  const useMove = !!hero && heroTurn && !!sheet?.countPerk('deft-hands') && canUse(battle, hero.id, 'move')
  const canCast = partyHero && !hero?.gaseous && !second && (heroTurn && (!battle.encounter.acted?.heroIds.includes(partyHero.id) || carriedAction || quicken) || actionWindow)
  const pickingSpell = !cast && !!hero && spellOpen && !!canCast
  const breathRound = hero && battle.breathRounds?.[hero.id]
  const breath = heroTurn && hero && !second && gmBreath(hero)
  const field = heroTurn && partyHero && shape && !combo && (!second || second === feralAction)
    && !leagueHeroInAntimagic(map, partyHero.id) ? beastArea(battle.encounter, partyHero, sheet) : undefined
  const cooldown = field && hero && beastRecharge(battle.effects[hero.id], field.id)
  const directing = cone?.battle === battle && cone.hero === hero?.id && (cone.beast ? field : breath) ? cone : undefined
  const draft = directing && { delivery: directing.beast?.delivery ?? 'cone' as const, breath: { cost: 'action' as const, save: directing.save }, aim: directing.aim }
  const aiming = pickingSpell && (isAreaDelivery(geometry.delivery) || !!geometry.water)
  const confirmed = cast && leagueSpellResolutionProfile(cast)
  const spellMarkers = confirmed && confirmed.kind !== 'water' ? new Set(confirmed.targets.flatMap(target => {
    const token = map.tokens.find(item => target.kind === 'hero' ? item.heroId === target.id
      : target.kind === 'ice' ? item.id === target.id : item.enemyId === target.id)
    return token ? [token.id] : []
  })) : pickingSpell ? new Set(castPreview.markers) : undefined
  const area = draft && directing ? leagueSpellArea(battle.encounter, directing.hero, draft, !directing.beast && sheet?.draconicElement === 'fire', directing.beast)
    : cast ? leagueSpellArea(battle.encounter, cast.hero.id, cast.request, cast.request.breath ? confirmed?.sheet.draconicElement === 'fire' : leagueCastDamagesIce(cast.request.spell, cast.request.mode), confirmed && 'move' in confirmed ? confirmed.move : undefined)
    : aiming && hero ? leagueSpellArea(battle.encounter, hero.id, geometry, castPreview.iceSurface) : undefined
  const pendingArea = exchange && leaguePendingEnemyArea(exchange)
  const enemyCaster = pendingArea && exchange && linkedToken(battle.encounter, { type: 'creature', id: exchange.enemyId })
  const coverage = enemyCaster && pendingArea && leagueAreaPredicate(battle.encounter, enemyCaster, pendingArea.geometry)
  const waterGeometry = cast?.request ?? (aiming ? geometry : undefined)
  const waterCaster = cast?.hero ?? partyHero
  const waterCells = waterGeometry?.water && waterCaster ? (waterGeometry.water === 'freeze'
    ? planLeagueWater(battle.encounter, waterCaster, waterGeometry, battle.heroes)?.cells ?? []
    : leagueWaterCells(battle.encounter, waterCaster.id, waterGeometry)) : undefined
  const waterAndDamage = cast ? combinesLeagueFreezeDamage(cast.request.spell, cast.request.water, cast.request.mode) : castPreview.waterAndDamage
  const antimagic = leagueAntimagicCoverage(battle.encounter)
  const companions = heroTurn && hero && !pickingSpell && !landing && !excavation && !passage && !teleport && !directing
    ? orderedGroup(battle, hero.id) : []
  const companion = companions.find(e => e.id === beingId) ?? companions[0]
  const order = companion && beingOptions(battle, heroes, companion)
  const passageOrder = order?.bond && !targets.length && !order.acted
  const awaitingCommand = order?.bond && !order.ready && hero &&
    !advanceLeagueBattle(battle, { kind: 'command-control', hero: hero.id, cost: 'action' }) &&
    !advanceLeagueBattle(battle, { kind: 'command-control', hero: hero.id, cost: 'move' })
  const nextBeing = order?.acted && companions.find(e => e.id !== companion?.id &&
    (e.conjured?.acted !== battle.encounter.time.round || e.conjured?.moved !== battle.encounter.time.round))
  const beingStrike = order && (order.strikes.find(s => s.key === orderKey) ?? order.strikes[0])
  const walking = order?.ready && movingBeing === companion?.id && order.moves.length ? order.moves : undefined
  const openings = confirmed?.kind === 'damage' && 'launch' in confirmed && confirmed.launch ? [confirmed.launch.landing] : cast?.request.portal ? [cast.request.portal.first, cast.request.portal.exit] : pickingSpell ? castPreview.openings : undefined
  const highlighted = walking ? walking.map(m => ({ ...m.point, tone: 'reachable' as const })) : excavation ? [...excavation.focus.ground.map(p => ({ ...p, tone: 'spell-target' as const })),
    ...(deposit ? [deposit] : deposits).map(p => ({ ...p, tone: 'reachable' as const }))]
    : passage ? destinations.map(p => ({ ...p, tone: p.x === passage.point?.x && p.y === passage.point.y ? 'reachable' as const : 'spell-target' as const }))
    : openings ? openings.map(p => ({ ...p, tone: 'spell-target' as const }))
    : teleport ? cells.map(point => ({ ...point, tone: 'spell-target' as const }))
    : pickingSpell && castPreview.position ? [{ ...castPreview.position, tone: 'reachable' as const }]
    : (waterAndDamage ? area?.cells ?? waterCells : waterCells ?? area?.cells)?.map((point) => ({ ...point, tone: 'spell-target' as const }))
    ?? (coverage ? leagueAreaCells(battle.encounter, coverage).map((point) => ({ ...point, tone: 'enemy-area' as const })) : undefined)
  const morale = battle.encounter.moraleRecords?.flatMap(({ group, last, checked }) => {
    if (!last || last.round < battle.encounter.time.round - 1) return []
    const members = map.enemies.filter((enemy) => enemy.hp > 0 && (enemy.group ?? '') === group
      && enemy.kind !== 'npc' && linkedToken(map, { type: 'creature', id: enemy.id }))
    if (!members.length) return []
    const surrendered = members.filter(({ id }) => battle.surrendered?.includes(id)).map(({ id, name }) => `${name} #${id}`).join(', ')
    const trigger = checked.at(-1)
    const reason = trigger === 'first-fall' ? t('Primeira morte', 'First casualty')
      : trigger === 'half-disabled' ? t('Metade do grupo incapacitada', 'Half the group incapacitated')
      : trigger?.startsWith('leader-') ? t('Líder morto', 'Leader killed')
      : trigger?.startsWith('half-hp-') ? t('Abaixo da metade dos PV', 'Below half HP')
      : trigger?.startsWith('damage-free-') ? t(`Os inimigos não causaram dano na rodada ${last.round}`, `Enemies dealt no damage in round ${last.round}`) : undefined
    return [{ group, last, surrendered, reason }]
  })

  const beastResult = battle.lastAttack?.beast
  const beastStatus = beastResult?.status && statusRules[beastResult.status][english ? 'en' : 'pt'].name
  const pulled = beastResult?.pulled && t('Puxou ', 'Pulled ') + gmFormatMovement(beastResult.pulled, english)
  const blastTarget = battle.lastAttack?.blast?.find(hit => hit.kind === 'enemy' && hit.target === strike?.target)
  const attackResult = strike && battle.lastAttack && <div role="status">
    <p>{heroes.find(({ id }) => id === strike.hero)?.name} → #{strike.target} · {!strike.hit ? t('Errou', 'Miss')
      : battle.lastAttack.hpLost ? '−' + battle.lastAttack.hpLost + t(' PV', ' HP')
        : battle.lastAttack.flask === 'tanglefoot-bag' || battle.lastAttack.flask === 'thunderstone' || beastResult?.status || beastResult?.immune ? t('Acertou', 'Hit') : strike.immune ? <WeaponImmunity source={strike.source} /> : t('Acertou sem causar dano', 'Hit for no damage')}
      {battle.lastAttack.flask && t(' · Item gasto', ' · Item spent')}
      {blastTarget?.status === 'dazed' && t(' · Atordoado', ' · Dazed')}
      {blastTarget?.status === 'deafened' && t(' · Ensurdecido', ' · Deafened')}
      {battle.lastAttack.flask === 'tanglefoot-bag' && strike.hit && (battle.lastAttack.bound
        ? t(' · Contido', ' · Restrained') : t(' · Sem efeito', ' · No effect'))}
      {blastTarget?.split && t(' · Dividiu-se', ' · Split')}
      {battle.lastAttack.flask && strike.hit && map.enemies.find(enemy => enemy.id === strike.target)?.effects?.some(e =>
        e.name === 'frigid-azote' && battle.lastAttack?.flask === e.name || e.name.startsWith('flask:' + battle.lastAttack?.flask + ':' + strike.hero + ':')) &&
        <> · {battle.lastAttack.flask === 'frigid-azote' ? t('Velocidade pela metade', 'Half Speed')
          : battle.lastAttack.flask === 'dwarfblind-stone' ? t('Cego Cd6', 'Blinded Cd6')
            : battle.lastAttack.flask === 'alchemists-fire' ? t('Em Chamas d6', 'Burning d6') : t('Em Chamas Cd4', 'Burning Cd4')}</>}
      {battle.lastAttack.eureka && t(' · Eureca · +1 Dado de Estudo', ' · Eureka · +1 Studied Die')}
      {beastStatus && ' · ' + beastStatus}
      {beastResult?.status === 'paralyzed' && t(' e Enjoado Cd4', ' and Sickened Cd4')}
      {beastResult?.immune && t(' · Imune ao efeito', ' · Immune to effect')}
      {pulled && ' · ' + pulled}
      {beastResult?.healed && t(' · Recuperou ', ' · Recovered ') + beastResult.healed + t(' PV', ' HP')}
      {battle.lastAttack.brokeCharm && t(' · Encanto desfeito', ' · Charm broken')}
      {battle.lastAttack.woke && t(' · Acordou', ' · Woke up')}{battle.lastAttack.defeated && t(' · Derrotado', ' · Defeated')}</p>
    {battle.lastAttack.blast?.filter(hit => hit.kind === 'hero' || hit.target !== strike.target).map(hit => <div key={hit.kind + hit.target}><small>
      {hit.kind === 'hero' ? heroes.find(h => h.id === hit.target)?.name : '#' + hit.target}
      {battle.lastAttack?.flask === 'levin-shell' && ' −' + hit.hpLost + t(' PV', ' HP')}
      {hit.precision && t(' · Precisão letal +', ' · Lethal Precision +') + hit.precision}
      {hit.status === 'deafened' && t(' · Ensurdecido', ' · Deafened')}
      {hit.status === 'dazed' && t(' · Atordoado', ' · Dazed')}
      {hit.split && t(' · Dividiu-se', ' · Split')}
    </small></div>)}
    {battle.lastAttack.sneak && <p className="quiet" role="status">{t('Ataque Furtivo', 'Sneak Attack')} · +{battle.lastAttack.sneak}d4 · {t('Armadura ignorada', 'Armor ignored')} {battle.lastAttack.sneak}</p>}
    {battle.lastAttack.dice && <AttackDice key={battle.random} dice={battle.lastAttack.dice} />}
    <DamageAccount result={battle.lastAttack.damageSummary} lost={battle.lastAttack.hpLost} />
  </div>
  const spellResult = (battle.lastCast?.quickening || battle.lastCast?.disguises || battle.lastCast?.counter || battle.lastCast?.dispelled || battle.lastCast?.ashes || battle.lastCast?.speakers || battle.lastCast?.summons || battle.lastCast?.rust || battle.lastCast?.mark === 'failed' || battle.lastCast?.blessed?.length || battle.lastCast?.dispersed || battle.lastCast?.cloud || battle.lastCast?.glow || battle.lastCast?.doomed || battle.lastCast?.gear || battle.lastCast?.earth || battle.lastCast?.shrunk || battle.lastCast?.tempo || battle.lastCast?.blink?.length || battle.lastCast?.damage.length || battle.lastCast?.conditions?.length) ? <>
    {battle.lastCast.quickening && <strong>{t('Conjuração rápida · Movimento usado', 'Quickening · Move spent')}</strong>}
    <SpellResult result={battle.lastCast} heroes={heroes} map={map} />
  </> : null
  const showMorale = battle.phase === 'victory' || battle.phase === 'defeat'
  const moraleLog = !!morale?.length && <ul className="league-combat-roster" aria-label={t('Moral dos inimigos', 'Enemy Morale')}>
    {morale.map(({ group, last, surrendered, reason }) => <li key={group}>
      <span>{surrendered ? t(`Rendição · ${surrendered}`, `Surrender · ${surrendered}`)
        : last.passed ? t('Moral mantida', 'Morale held') : t('Moral quebrada', 'Morale broken')}
        {reason && <><br /><small>{reason}</small></>}</span>
      <span>{last.roll === undefined ? t('Liderança', 'Leadership') : `${last.roll} / ${last.target}`}</span>
    </li>)}
  </ul>
  const defenseResult = battle.lastDefense && !(battle.lastDefense.corrosion && battle.lastDefense.receipt.rawDamage === undefined)
          && <p className="quiet">{t('Última defesa', 'Last defense')}
          {(battle.lastDefense.receipt.confirmedDamage > 0 || battle.lastDefense.fatigue === undefined && !battle.lastDefense.receipt.confirmedCondition) &&
            t(` · ${battle.lastDefense.receipt.confirmedDamage} de dano`, ` · ${battle.lastDefense.receipt.confirmedDamage} damage`)}
          {battle.lastDefense.potionReduction && battle.lastDefense.damage && <span>
            {' · ' + battle.lastDefense.damage.groups.flatMap(group => group.dice.flat()).join(' + ')}
            {t(' nos dados · Poção −', ' rolled · Potion −')}{battle.lastDefense.potionReduction}
            {!!battle.lastDefense.receipt.armor && t(' · Armadura −', ' · Armor −') + battle.lastDefense.receipt.armor}
          </span>}
          {battle.lastDefense.petrified ? t(' · Petrificado', ' · Petrified') : battle.lastDefense.receipt.confirmedCondition &&
            ` · ${statusRules[battle.lastDefense.receipt.confirmedCondition][english ? 'en' : 'pt'].name}`}
          {battle.lastDefense.fatigue !== undefined && t(` · ${battle.lastDefense.fatigue} de Fadiga`, ` · ${battle.lastDefense.fatigue} Fatigue`)}
          {battle.lastDefense.receipt.target && ` · ${battle.lastDefense.receipt.target.name}`}</p>
  const feedback = !recent ? null : recent === battle.lastAttack ? attackResult
    : recent === battle.lastCast ? spellResult : recent === battle.lastDefense ? defenseResult : null
  const inFlight = landing?.pending?.kind === 'weapon' ? landing.pending.attack
    : landing?.pending?.kind === 'cast' ? landing.pending.cast : undefined
  const hasEarth = heroTurn && Object.values(battle.focus ?? {}).some(entries => entries.some(e =>
    e.spell === 'terraform' && e.paidThrough < battle.encounter.time.round))
  const controlFocus = order?.bond && battle.focus?.[order.bond.hero]?.find(f => f.spell === order.bond?.potion)
  const activeFocus = battle.focus && Object.values(battle.focus).some(entries => entries.some(e => !heroTurn || e !== shapeFocus && e !== controlFocus)) &&
    <section className="league-combat-controls" aria-label={t('Concentração ativa', 'Active Focus')}>
    <h3>{t('Concentração', 'Focus')}</h3>
    {heroes.flatMap((caster) => battle.focus?.[caster.id]?.map((effect) => {
      if (heroTurn && (effect === shapeFocus || effect === controlFocus)) return null
      const { spell, targets } = effect
      const name = focusName(language, spell)
      const carrier = spell === 'enchant' ? battle.heroes.find(h => h.id === targets[0]) : undefined
      const enchant = carrier?.choices.tracking?.localSpellEffects?.enchant
      const target = enchant?.target
      const gear = carrier && target && target !== 'self' && deriveCharacter(carrier.choices).gear.lines.find(l => l.key === target.item)
      const forgeItems = spell === 'forge' ? [
        ...battle.heroes.flatMap(h => h.choices.tracking?.equipmentState?.flatMap(e => e.forged?.caster === caster.id && !e.forged.round
          ? [(h.id === caster.id ? '' : h.choices.name + ' · ') + displayName(language, itemById.get(e.item)!) + ' #' + e.copy] : []) ?? []),
        ...map.tokens.flatMap(t => t.forged?.caster === caster.id && !t.forged.round ? [t.name + ' · ' + (t.x + 1) + ', ' + (t.y + 1)] : []),
      ] : undefined
      const recipients = isControl(spell) ? (battle.control ?? []).filter(c => c.hero === caster.id).map(c => '#' + c.enemy) : spell === steadyAim || isSight(spell) ? [] : summonsBeing(spell) ? map.enemies.filter(e => e.conjured?.caster === caster.id && e.conjured.spell === spell).map(e => '#' + e.id + ' ' + e.name) : forgeItems ?? (gear ? [...(caster.id === carrier?.id ? [] : [carrier?.choices.name ?? '']),
        displayName(language, gear.item) + ' #' + target.copy] : effect.spell === 'terraform' ? effect.ground.slice(0, 3).map(p => (p.x + 1) + ', ' + (p.y + 1)) : targets.filter(id => spell !== 'rust' && spell !== 'light' && spell !== 'moon' || id !== caster.id || targets.length > 1).map((id) => heroes.find((actor) => actor.id === id)?.name ?? `#${id}`))
      if (effect.spell === 'rust' && targets.includes(caster.id)) recipients.push(t('Equipamento próprio', 'Own gear'))
      if (effect.spell === 'rust') recipients.push(...map.tokens.filter(t => effect.objects.includes(t.id)).map(t => t.name))
      if ('enemies' in effect) {
        recipients.push(...map.enemies.filter(({ id }) => effect.enemies.includes(id) && linkedToken(map, { type: 'creature', id }))
          .map(({ name }) => name))
        if (effect.spell === 'freeze' && effect.ice.length) recipients.push(t('Água congelada', 'Frozen water'))
      }
      return <div key={`${caster.id}-${spell}`} className="league-party-actions">
        <span>{caster.name} · {name}{recipients.length > 0 && ` · ${recipients.join(', ')}`}
          {enchant?.relicPowers && <> · <RelicPowerLabels powers={enchant.relicPowers} /></>}
          {effect.spell === 'levitate' && ' · ' + gmFormatMovement(effect.feet, english)}
          {effect.spell === 'levitate' && effect.feet >= 10 && <strong className="warning">
            {t(' · Queda em piso duro ao encerrar · ', ' · Fall on hard ground when released · ')}{Math.floor(effect.feet / 10)}d6</strong>}
          {effect.spell === 'tempo' && ' · ' + (effect.feet > 0 ? '+' : '−') + gmFormatMovement(Math.abs(effect.feet), english)}
          {effect.spell === 'doom' && t(' · Sem recuperação de PV', ' · Cannot regain HP')}
          {spell === 'life' && t(' · Próximo turno dos heróis', ' · Next Heroes’ Turn')}</span>
        {heroTurn && effect.spell === 'terraform' && <RepeatEarth battle={battle} dig={setDig} hero={caster.id} focus={effect} submit={submit} />}
        {exchange && effect.spell === 'levitate' && effect.feet >= 10
          ? <small>{t('Resolva a defesa antes de soltar o alvo.', 'Resolve the defense before dropping the target.')}</small>
          : exchange && effect.spell === 'polymorph' && 'enemies' in effect && effect.enemies.includes(exchange.enemyId)
          ? <small>{t('Resolva a defesa antes de encerrar a Metamorfose.', 'Resolve the defense before ending Polymorph.')}</small>
          : (heroTurn || exchange) && <Button disabled={spell === 'ward' && !!exchange?.ward}
          onClick={() => submit({ kind: 'drop-focus', hero: caster.id, spell })}>
          {t(`Encerrar Concentração · ${name}`, `Drop Focus · ${name}`)}
        </Button>}
      </div>
    }) ?? [])}
  </section>
  const facing = marker && hero && <LeagueFacing marker={marker} enabled={heroTurn && !gmImmobile(hero.conditions)}
    turn={(direction) => submit({ kind: 'turn', hero: hero.id, direction })} />
  const actorTools = hero && <div className="league-actor-tools">
    {breath && !breathRound && hero && !hero.conditions.includes('berserk') && !pickingSpell && !teleport && !door && !spent &&
      <Button className="league-prepare-breath" variant="outlined" disabled={!advanceLeagueBattle(battle, { kind: 'prepare-breath', hero: hero.id })}
        onClick={() => submit({ kind: 'prepare-breath', hero: hero.id })}>
        {t('Preparar sopro · 1 Ação · 2d6! no próximo turno', 'Prepare breath · 1 Action · 2d6! next turn')}</Button>}
    {member && <Button variant="outlined" aria-haspopup="dialog" aria-label={t('Ficha do herói', 'Hero sheet')} onClick={() => setHeroSheetOpen(true)}>
      <span className="league-sheet-long">{t('Ficha do herói', 'Hero sheet')}</span>
      <span className="league-sheet-short">{t('Ficha', 'Sheet')}</span>
    </Button>}
    {member && sheet?.features.some(f => f.id === 'revelator-lay-on-hands') && !second && (heroTurn || actionWindow) &&
      <LeagueLayHands key={'hands-' + member.id} hero={member.id} battle={battle} submit={submit}
        move={canLayHands(battle, member.id, 'move')} action={canLayHands(battle, member.id, 'action')}
        dazed={hero.conditions.includes('dazed')} />}
    {member && !shape && !second && (heroTurn || actionWindow) &&
      <LeagueProvision key={'provision-' + member.id} hero={member} commit={submit} dazed={hero.conditions.includes('dazed')}
        available={(kind, cost) => canProvision(battle, member.id, kind, cost)} />}
    {member && sheet?.heroClass?.id === 'alchemist' && !shape && (heroTurn || actionWindow && !second) &&
      <LeagueAlchemy key={'alchemy-' + member.id} hero={member} craft={submit} dazed={hero.conditions.includes('dazed')}
        costs={(['move', 'action'] as const).filter(cost => canUse(battle, member.id, cost))} />}
    {!(second && actionWindow) && (heroTurn || actionWindow) && partyHero && <LeagueRecovery combat encounter={battle.encounter} doomed={doomActive(battle, hero.id)} inspiration={leagueVirtuoso(hero.effects, 'inspiration')} key={`recovery-${partyHero.id}`} hero={partyHero}
      enabled={canUse(battle, hero.id, 'action')}
      move={useMove ? { label: swapCost, drink: (key, shape) => submit({ kind: 'recovery', hero: hero.id, key, shape, cost: 'move' }) } : undefined}
      drink={(key, shape) => submit({ kind: 'recovery', hero: hero.id, key, shape })} />}
    {piles.map(p => <small key={p.x + ',' + p.y}>{t('Equipamento no chão', 'Dropped gear')} ×{p.count} · {p.x + 1}, {p.y + 1}
      {t(' · recolha após a luta', ' · recover after combat')}</small>)}
    {(heroTurn || held === 'move') && member && <LeagueAltitude key={'rise-' + hero.id} plan={altitudePlan(battle, hero.id)}
      hero={member} change={feet => submit({ kind: 'altitude', hero: hero.id, feet })} />}
    {heroTurn && marker && movement && !missed?.includes(hero.id) &&
      <LeagueMovement rules={movement} mode={mode}
        locked={!!(marker.movement?.spent || marker.movement?.extra || marker.movement?.forfeited || battle.skippedMoves.includes(hero.id))}
        choose={mode => submit({ kind: 'movement-mode', hero: hero.id, mode })} />}
    {!heroTurn && facing}
  </div>
  const impactPenalty = landing?.pending?.kind === 'cast' && !allTargetsDisplaced(landing.pending.cast) ? undefined : inFlight?.displacement
  const shownBattle = landing ?? battle
  const quick = landing && !inFlight && landing.lastAttack !== battle.lastAttack ? battle.lastAttack?.dice : undefined
  const shot = landing?.pending?.kind === 'weapon' ? landing.pending.attack.request : undefined
  const impactTarget = quick && strike ? linkedToken(map, { type: 'creature', id: strike.target })?.id : shot && (shot.ice || shot.door || shot.web ? shot.target
    : linkedToken(map, { type: 'creature', id: shot.target })?.id)
  return <>
    {confirmDrop && falling.length > 0 && <PlayDialog open title={t('A levitação vai acabar', 'Levitation is ending')}
      onClose={() => setConfirmDrop(false)} footer={<>
        <Button onClick={() => setConfirmDrop(false)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" color="error" onClick={() => {
          if (submit({ kind: 'end-turn' })) setConfirmDrop(false)
        }}>{t('Encerrar mesmo assim', 'End anyway')}</Button>
      </>}>
      <p>{t('Se continuar no ar ao fim da rodada, a queda ignora Armadura e pode matar.',
        'If still aloft at the end of the round, the fall ignores Armor and can kill.')}</p>
      {falling.map(({ id, feet, dice, land }) => <p key={id}><strong>{heroes.find(h => h.id === id)?.name} · {gmFormatMovement(feet, english)} · {dice}d6</strong>
        <br />{land ? t('Ainda pode pousar por ', 'Can still land for ') + gmFormatMovement(feet, english) + t(' de Movimento.', ' of Move.')
          : t('Não pode pousar com o Movimento atual.', 'Cannot land with the current Move.')}</p>)}
    </PlayDialog>}
    {hazard && <PlayDialog open title={hazard.burns.length || hazard.restrained ? t('Terreno perigoso', 'Hazardous ground') : t('Gás Tóxico', 'Gas')} onClose={() => setHazard(undefined)}
      footer={<>
        <Button onClick={() => setHazard(undefined)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" onClick={() => {
          if (submit(hazard.command, true)) setHazard(undefined)
        }}>{hazard.gas ? t('Entrar no gás', 'Enter gas') : t('Entrar na área', 'Enter area')} · {hazard.command.kind === 'portal-cross' ? '1 Mana' : hazard.cost ? gmFormatMovement(hazard.cost, english) : t('Movimento', 'Move')}</Button>
      </>}>
      <strong>{heroes.find(h => h.id === hazard.traveler)?.name} → {hazard.command.point.x + 1}, {hazard.command.point.y + 1}</strong>
      {hazard.check && <p>{t('Risco se a Conjuração passar', 'Risk if the Cast succeeds')}</p>}
      {hazard.gas && <p>{t('Dentro da nuvem', 'Inside the cloud')} · {t('Enjoado', 'Sickened')}{hazard.vulnerable && t(' e Vulnerável', ' and Vulnerable')}</p>}
      {!!hazard.burns.length && <p>{t('Em chamas na área', 'Burning inside the area')} · {hazard.burns.map(d => 'd' + d).join(' + ')}<br />
        {hazard.sustained.length ? t('Se ficar até o início do turno', 'If still here at Turn start') + ' · ' + hazard.sustained.map(d => 'd' + d).join(' + ')
          : t('Acaba antes do seu próximo turno.', 'Ends before your next Turn.')}</p>}
      {hazard.restrained && <p>{t('Contido · sem Movimento', 'Restrained · no Move')}</p>}
    </PlayDialog>}
    <header className="league-expedition-bar">
      <div className="league-room-line">
        <h2 id="league-combat-heading"><Swords size={19} aria-hidden="true" /> {battle.contact?.passage || canPassPeacefully(battle) || battle.contact && battle.encounter.time.round === 1 && !battle.encounter.acted?.heroIds.length
        ? t('Encontro', 'Encounter') : battle.encounter.name || t('Combate', 'Combat')}</h2>
        <p className="league-combat-phase" role="status">{t(`Rodada ${battle.encounter.time.round}`, `Round ${battle.encounter.time.round}`)} · {landing?.pending?.kind === 'cast'
          ? isBeastArea(landing.pending.cast.request.spell) ? t('Ataque da fera…', 'Beast attack…') : landing.pending.cast.request.breath ? t('Sopro…', 'Breath…') : t('Conjurando…', 'Casting…') : landing && battle.lastLanding ? t('Queda…', 'Falling…') : landing ? t('Resolvendo ataque…', 'Resolving attack…') : phase}</p>
        {room && <LeagueExplorationClocks progress={room.progress} stabilized={!!room.conclusion && !(landing && room.finale?.room === room.current && landing.encounter.enemies.some(e => e.id === room.finale?.enemy && e.hp))} />}
      </div>
      <LeaguePartyRoster encounter={landing?.encounter ?? battle.encounter} members={landing?.heroes ?? battle.heroes} heroes={landing ? leagueBattleHeroes(landing) : heroes} pendingHero={inFlight?.hero ?? pendingAttack?.hero ?? pendingCast?.hero} selected={hero?.id} locked={!!landing || reaction !== undefined || !!battle.pending}
        recentDeaths={battle.phase === 'heroes' || battle.phase === 'enemies' ? leagueRecentDeaths(battle, battle.heroes) : []}
        select={chooseHero} turn={(entry) => {
          const token = linkedToken(shownBattle.encounter, { type: 'hero', id: entry.id })
          const movement = token && leagueParticipantMovement(shownBattle.encounter, token, entry)
          const acted = !!shownBattle.encounter.acted?.heroIds.includes(entry.id)
          const remaining = !movement || shownBattle.skippedMoves.includes(entry.id) || movement.dazed && acted && !token?.movement?.dazedAction
            ? 0 : Math.max(0, movement.remaining ?? 0)
          const antimagic = leagueHeroInAntimagic(shownBattle.encounter, entry.id)
          return {
            ready: shownBattle.phase === 'heroes' && (!acted || !!leagueCarriedHold(shownBattle, entry.id, 'action')) && !gmImmobile(entry.conditions),
            movement: shownBattle.phase === 'heroes' && entry.hp && !missed?.includes(entry.id)
              ? `${t('Movimento', 'Move')} ${gmFormatMovement(remaining, english)}` : undefined,
            hold: shownBattle.holds?.find(({ hero }) => hero === entry.id)?.kind,
            combo: shownBattle.beastCombos?.[entry.id]?.index,
            second: !!shownBattle.secondWeapons?.[entry.id], feral: shownBattle.secondWeapons?.[entry.id] === feralAction, reaction: entry.id === reaction && !shownBattle.secondWeapons?.[entry.id],
            missed: !!missed?.includes(entry.id),
            warded: !antimagic && activeWards.some(ward => ward.targets.includes(entry.id)),
            suspendedBurn: antimagic && !!entry.effects?.some(({ burnCaster }) => burnCaster),
            petrified: !antimagic && !!entry.effects?.some(isLeaguePetrification),
          }
        }} />
    </header>

      <LeagueMap aimAtCell={!!walking || !!excavation || !!openings || !!passage || !!directing?.floor || !!teleport || aiming && geometry.delivery !== 'aura'} hunterMarks={battle.hunterMarks} merchants={merchants} compactEnemyLabels encounter={perceivedMap} previewHealthBefore={landing?.encounter.enemies}
        heroes={landing && battle.lastAttack !== landing.lastAttack && battle.lastAttack?.blast ? leagueBattleHeroes(landing) : mapHeroes} outdoors={!inRoom}
        strikeTarget={impactTarget} selected={walking ? order?.token.id : marker?.id} publicTurn={exchange && reaction === undefined ? mark?.id : heroTurn || actionWindow ? marker?.id : undefined}
        movementCells={walking || excavation || passage || directing || pickingSpell || landing || teleport ? undefined : moves}
        rangeTargets={directing ? new Set(area?.tokens.map(token => token.id)) : excavation || passage || teleport ? undefined : landing ? impactTarget !== undefined ? new Set([impactTarget]) : undefined
          : spellMarkers ?? (!area && !cast && mark ? new Set([mark.id]) : undefined)}
        highlights={antimagic ? [...leagueAreaCells(battle.encounter, antimagic).map((point) => ({ ...point, tone: 'antimagic' as const })),
          ...highlighted ?? []] : highlighted}
        onPreviewCell={(point, item) => {
          if (landing || battle.pending && reaction === undefined) return true
          if (walking && hero && companion) {
            const move = walking.find(m => m.point.x === point.x && m.point.y === point.y)
            if (move?.mode && submit({ kind: 'move-being', hero: hero.id, being: companion.id, destination: move.point, mode: move.mode }))
              setMovingBeing(undefined)
            return true
          }
          if (excavation) { setDig({ ...excavation, to: point }); return true }
          if (passage) {
            const cell = destinations.find(p => p.x === point.x && p.y === point.y)
            setJourney({ ...passage, point: cell, invalid: !cell })
            return true
          }
          if (pickingSpell && openings) { spellPicker.current?.(item?.id ?? -1, point); return true }
          if (directing) { if (directing.beast?.delivery !== 'aura') setCone({ ...directing, aim: point }); return true }
          if (teleport) {
            if (blink?.accepts(point)) submit({ kind: 'blink', hero: teleport.hero, point })
            else setTrip({ ...teleport, invalid: true })
            return true
          }
          if (aiming && geometry.delivery !== 'aura') { setGeometry({ ...geometry, aim: point }); return true }
          if (pickingSpell) {
            if (item && !spellPicker.current?.(item.id) && !aiming) {
              if (item.enemyId !== undefined) { setTarget(item.enemyId); setSurface(undefined) }
              if (item.spellIce) setSurface(item.id)
            }
            return true
          }
          if (item?.heroId !== undefined && reaction === undefined) { chooseHero(item.heroId); return true }
          if (item?.enemyId !== undefined && targets.some(enemy => enemy.id === item.enemyId)) {
            setRecent(undefined)
            setTarget(item.enemyId)
            setSurface(undefined)
            setDoor(undefined)
            revealStrike()
            return true
          }
          if (item?.spellIce || item?.spiderWeb) { setSurface(item.id); setDoor(undefined); return true }
          if (item?.door && !aiming) { setDoor(item.id); setSurface(undefined); return true }
          if (aiming) return false
          if (!hero || !moves.some(({ x, y }) => point.x === x && point.y === y)) return false
          submit({ kind: 'move', hero: hero.id, point, mode })
          return true
        }} />
      {landing && <div className="league-combat-side">
        {quick && <div className="league-combat-controls">
          <h3>{hero?.name} · {t('Ataque', 'Attack')}</h3>
          <DiceResults result={quick.check} penaltyDie={quick.displacement
            ? { label: t('Deslocamento', 'Displacement'), face: quick.displacement, sides: 4 } : undefined} />
          {quick.damage && <LeagueDamageDice roll={quick.damage} />}
        </div>}
        {inFlight && <div className="league-combat-controls">
          <h3>{inFlight.hero.choices.name} · {'weapon' in inFlight.request ? t('Ataque', 'Attack') : isBeastArea(inFlight.request.spell) ? t('Ataque da fera', 'Beast attack') : inFlight.request.breath ? t('Sopro', 'Breath') : t('Conjuração', 'Cast')}</h3>
          {inFlight.check && <DiceResults result={inFlight.check}
            bonusDie={'blessing' in inFlight && inFlight.blessing ? { label: t('Bênção', 'Bless'), face: inFlight.blessing, sides: 4 } : undefined} penaltyDie={impactPenalty
            ? { label: t('Deslocamento', 'Displacement'), face: impactPenalty, sides: 4 } : undefined} />}
          {inFlight.damage && <LeagueDamageDice roll={inFlight.damage} />}
        </div>}
        <Button variant="outlined" onClick={() => setLanding(undefined)}>{t('Mostrar resultado', 'Show result')}</Button>
      </div>}
      {excavation && <div className="league-combat-side">
        <section className="league-combat-controls">
          <h3>{t('Escavar e mover', 'Excavate and move')}</h3>
          <p>{t('Marque um destino livre no mapa.', 'Mark an open destination on the map.')}</p>
          <select aria-label={t('Destino da terra', 'Earth destination')} value={deposit ? portalLabel(deposit) : ''}
            onChange={event => setDig({ ...excavation, to: deposits.find(p => portalLabel(p) === event.target.value) })}>
            <option value="">{t('Destino', 'Destination')}</option>
            {deposits.map(p => <option key={portalLabel(p)}>{portalLabel(p)}</option>)}
          </select>
          <p role="status">{!deposits.length ? t('Sem espaço livre próximo.', 'No open space within Near.')
            : excavation.to && !deposit ? t('Escolha uma casa livre destacada.', 'Pick a highlighted open square.')
            : deposit && portalLabel(excavation.focus.ground[0]) + ' → ' + portalLabel(deposit)}</p>
          <Button variant="contained" disabled={!deposit} onClick={() => deposit && submit({ kind: 'earth-focus',
            hero: excavation.hero, change: { operation: 'dig', to: deposit } })}>{t('Mover terra · grátis', 'Move earth · free')}</Button>
          <Button onClick={() => setDig(undefined)}>{t('Cancelar', 'Cancel')}</Button>
        </section>
      </div>}
      {passage && <div className="league-combat-side">
        <PortalDestination trip={passage} cells={destinations} battle={battle} heroes={heroes} submit={submit} change={setJourney} />
      </div>}
      {teleport && <div className="league-combat-side">
        <section className="league-combat-controls league-decision" aria-label={t('Teletransporte', 'Blink')}
          onKeyDown={event => {
            if (event.key === 'Escape') { event.stopPropagation(); cancelBlink() }
          }}>
          <h3>{hero?.name} · {t('Teletransporte', 'Blink')} · {gmFormatMovement(rangeLimits.near, english)}</h3>
          <p>{t('Toque em um espaço marcado para gastar o Movimento.', 'Tap a highlighted space to spend your Move.')}</p>
          {(teleport.invalid || !cells.length) && <p role="status">{t('Destino indisponível. Escolha um espaço livre sem paredes no caminho.',
            'Destination unavailable. Choose an open space with no walls in the way.')}</p>}
          <div className="league-party-actions">
            <Button variant="outlined" autoFocus onClick={cancelBlink}>{t('Cancelar teletransporte', 'Cancel Blink')}</Button>
            {!!cells.length && <select aria-label={t('Destino do teletransporte', 'Blink destination')} value={teleport.cell ?? ''}
              onChange={event => setTrip({ ...teleport, invalid: false, cell: Number(event.target.value) })}>
              <option value="" disabled>{t('Destino', 'Destination')}</option>
              {cells.map(({ x, y }, i) => <option key={i} value={i}>{x + 1}, {y + 1}</option>)}
            </select>}
            {blinkDestination && <Button variant="contained"
              onClick={() => submit({ kind: 'blink', hero: teleport.hero, point: blinkDestination })}>
              {t('Teleportar · Movimento', 'Blink · Move')}</Button>}
          </div>
        </section>
      </div>}
      {directing && hero && <LeagueBreath key={hero.id} battle={battle} hero={hero} area={area} cone={directing} change={setCone}
        cancel={() => { setCone(undefined); requestAnimationFrame(() => breathButton.current?.focus()) }} submit={submit} />}
      <div className="league-combat-side" ref={actionPane} style={excavation || landing || directing || teleport || passage ? { display: 'none' } : undefined}>
        {heroTurn && hero && marker?.movement?.adhesiveAction && moves.length > 0 &&
          leagueGround(leagueCombatTerrain(battle.encounter), marker, hero, false).stuck &&
          <strong role="status">{t('Movimento liberado · escolha um destino no mapa.', 'Move unlocked · choose a destination on the map.')}</strong>}
        {heroTurn && marker && squeezing(battle.encounter, marker) && <p className="warning" role="status">{t(
          'Sem espaço · Terreno difícil. Mova para uma área livre para ocupar o tamanho da Fera.',
          'Squeezing · Difficult Terrain. Move into the open to take the Beast’s full size.')}</p>}
        {heroTurn && hero && marker && leagueGround(leagueCombatTerrain(battle.encounter), marker, hero).stuck &&
          <section className="league-combat-controls league-decision">
            <strong>{hero.name} · {t('Limo de Aderir', 'Adhere slime')}</strong>
            <small>{t('Terreno difícil. Para usar o Movimento nesta rodada, gaste uma Ação.', 'Difficult Terrain. Spend an Action to use your Move this Round.')}</small>
            {advanceLeagueBattle(battle, { kind: 'unstick', hero: hero.id })
              ? <Button variant="contained" onClick={() => submit({ kind: 'unstick', hero: hero.id })}>{t('Descolar · 1 Ação', 'Unstick · 1 Action')}</Button>
              : <small>{spent ? t('Ação já usada.', 'Action already spent.') : t('Movimento indisponível.', 'Move unavailable.')}</small>}
          </section>}
        {heroTurn && hero && marker && map.tokens.flatMap(token => {
          if (!token.forged || token.publication?.visible === false || marker.x !== token.x || marker.y !== token.y) return []
          const plans = (['move', 'action'] as const).flatMap(cost => {
            const command = { kind: 'collect-forge', hero: hero.id, token: token.id, cost } as const
            const result = advanceLeagueBattle(battle, command)
            return result ? [{ command, result }] : []
          })
          const commands = plans.map(p => p.command)
          const recipient = plans[0]?.result.heroes.find(h => h.id === hero.id)
          const next = recipient && deriveCharacter(recipient.choices).gear
          return [<section className="league-combat-controls" key={token.id}>
            <strong>{token.name} · {token.forged.round ? t('até o fim da rodada', 'until round end') : t('enquanto houver Concentração', 'while Focus lasts')}</strong>
            {!!next && <small>{hero.name} · {t('Carga', 'Pack')} {sheet?.gear.occupied} → {next.occupied}/{next.capacity}</small>}
            {commands.length ? commands.map(c => <Button key={c.cost} onClick={() => submit(c)}>
              {t('Recolher', 'Pick up')} · {c.cost === 'move' ? t('Movimento', 'Move') : t('1 Ação', '1 Action')}
            </Button>) : <small>{spent && !canSkip ? t('Recolher exige 1 Ação ou um Movimento inteiro. Você já usou ambos.', 'Pickup takes 1 Action or a full Move. Both have been used.')
              : t('Confira a capacidade e as condições do herói.', 'Check pack capacity and hero conditions.')}</small>}
          </section>]
        })}
        {heroTurn && hero && sheet?.gear.lines.some(line => line.carried && line.item.id === 'golden-needle')
          && living.filter(entry => entry.id !== hero.id && entry.effects?.some(isLeaguePetrification)).map(patient => {
            const command = { kind: 'golden-needle', hero: hero.id, target: patient.id } as const
            return <Button variant="outlined" key={patient.id} disabled={!advanceLeagueBattle(battle, command)} onClick={() => submit(command)}>
              {patient.name} · {t('−1 Agulha dourada · 1 Ação', '−1 Golden Needle · 1 Action')}
            </Button>
          })}
        {battle.pending?.kind === 'control' && <LeagueControl battle={battle} hero={battle.pending.hero} submit={submit} />}
        {battle.pending?.kind === 'tar' && <TarControls battle={battle} submit={submit} />}
        {(battle.pending?.kind === 'sticky' || battle.pending?.kind === 'escape') && <LeagueEscape battle={battle} hero={hero?.id} submit={submit} />}
        <DefenseControls battle={battle} submit={submit} reroll={reroll && reroll.pending === battle.pending ? reroll.text : undefined} />
        {crossing && <PortalRoll battle={battle} heroes={heroes} submit={submit} />}
        <WardUpkeep battle={battle} submit={submit} />
        <HostileUpkeep battle={battle} submit={submit} />
        <AttackControls battle={battle} submit={submit} change={reroll && reroll.pending === battle.pending ? reroll.text : undefined} clock={room && !room.conclusion ? room.progress ?? 0 : undefined} />
        {battle.pending?.kind === 'cast' && battle.pending.warding ? <CastWardReaction battle={battle} submit={submit} />
          : <LeagueSpellResolution battle={battle} targets={targets} submit={submit} />}
        {reroll && reroll.pending === battle.pending && battle.pending.kind !== 'defense' && <div className="league-receipt" role="status">
          {t('Nova rolagem', 'Reroll')} · {reroll.text} · {t('−1 Sorte', '−1 Luck')}
        </div>}
        {focusResult && <div ref={actionReceipt} tabIndex={-1} className="league-receipt" role="status">{focusResult}</div>}
        {feedback && <div className="league-receipt league-impact-result">{feedback}</div>}
        {battle.investigations?.map(({ enemy, point }) => map.tokens.some(token => token.enemyId === enemy && token.publication?.visible !== false) &&
          <small key={'lure' + enemy} role="status">#{enemy}{t(' foi investigar a miragem em ', ' went to investigate the mirage at ')}{portalLabel(point)}</small>)}
        {map.spellZones?.map(z => z.mirage && <small key={z.id}>{t('Miragem', 'Mirage')} · <MirageControls value={z.mirage} /> · {portalLabel(z.cells[0])}</small>)}
        {(!feedback || recent !== battle.lastCast || !battle.lastCast?.disguises) && visibleDisguises(map, heroes).map(({ kind, target, profile }) =>
          <small key={kind + target}>{t('Disfarce', 'Morph')} · {kind === 'hero' ? heroes.find(h => h.id === target)?.name : '#' + target}
            {' → '}{displayName(language, gmCreatureById.get(profile)!)}</small>)}
        {battle.packCheck && <div role="status" className="league-receipt">
          {heroes.find(h => h.id === battle.packCheck?.caster)?.name} · {t('Moral das feras', 'Beast Morale')} · {battle.packCheck.roll}/{battle.packCheck.target}
          {' · '}{battle.packCheck.passed ? t('Sucesso', 'Pass') : t('Feras banidas', 'Beasts banished')}
        </div>}
        {battle.lastOrder && <div role="status" className="league-receipt">
          #{battle.lastOrder.being} → #{battle.lastOrder.target} · {battle.lastOrder.leadership && t('Liderança ', 'Leadership ')}{battle.lastOrder.face}/{battle.lastOrder.difficulty}
          {' · '}{battle.lastOrder.hit ? battle.lastOrder.damage + t(' de dano', ' damage') : t('Falhou', 'Miss')}
          {battle.lastOrder.precision && t(' · Precisão letal +', ' · Lethal Precision +') + battle.lastOrder.precision}
          {!battle.lastOrder.leadership && ' · ' + battle.lastOrder.mana + ' Mana'}
        </div>}
        {hero && companion && <section className="league-combat-controls league-decision" aria-label={t('Criaturas aliadas', 'Allied beings')}>
          <strong>{order?.bond && t('Sob controle · ', 'Controlled · ')}#{companion.id} · {companion.name} · {companion.hp}/{companion.maxHp} {t('PV', 'HP')}</strong>
          {companions.length > 1 && <select aria-label={t('Criatura aliada', 'Allied being')} value={companion.id}
            onChange={event => { setBeingId(Number(event.target.value)); setMovingBeing(undefined) }}>
            {companions.map(e => <option key={e.id} value={e.id}>#{e.id} · {e.name} · {e.hp}/{e.maxHp}</option>)}
          </select>}
          {companion.conjured?.rider && <small>{t('Montado', 'Mounted')} · {heroes.find(h => h.id === companion.conjured?.rider)?.name}
            {t(' · Mova o herói para descer.', ' · Move the hero to dismount.')}</small>}
          {companion.conjured && !companion.conjured.rider && (['move', 'action'] as const).map(cost => {
            const command = { kind: 'ride-being', hero: hero.id, being: companion.id, cost } as const
            return advanceLeagueBattle(battle, command) && <Button key={cost} onClick={() => submit(command)}>
              {t('Montar', 'Mount')} · {cost === 'move' ? t('Movimento', 'Move') : t('1 Ação', '1 Action')}</Button>
          })}
          {!order ? <small>{t('Sem condições de agir.', 'Cannot act.')}</small> : !order.ready ? <>
            {passageOrder ? <small>{t('Dê uma ordem para conseguir passagem sem lutar.', 'Give an order to pass without fighting.')}</small>
              : !awaitingCommand && <small>{order.bond ? t('Não atacará o grupo. Dê ordens a cada rodada para mover ou agir. Não aceita se ferir.',
              'Will spare the party. Give orders each round to move or act. Refuses self-harm.')
              : t('Todas podem se mover. Cada Ação após a primeira custa 1 Mana.', 'All may move. Each Action after the first costs 1 Mana.')}</small>}
            {order.bond && !passageOrder && !awaitingCommand && <small>{t('Liderança', 'Leadership')} {order.difficulty} · {order.actions.length
              ? order.actions.map(a => {
                const strike = order.strikes.find(s => s.action === a)
                return a.names[english ? 1 : 0] + (!strike ? t(' (fora de alcance)', ' (out of reach)') : strike.damage ? ' ' + strike.damage : '')
              }).join(', ') : t('Sem ataque disponível', 'No attack available')}</small>}
            {awaitingCommand ? <small>{t('Sem Ação ou Movimento. Comande na próxima rodada.', 'No Action or Move left. Command next round.')}</small>
              : <div className="league-party-actions">{(['move', 'action'] as const).map(cost => {
              const command = { kind: order.bond ? 'command-control' : 'command-beings', hero: hero.id, cost } as const
              const enabled = !!advanceLeagueBattle(battle, command)
              return <Button key={cost} variant="contained" disabled={!enabled} onClick={() => submit(command)}>
                {t('Comandar', 'Command')} · {cost === 'move' ? t('Movimento', 'Move') : t('1 Ação', '1 Action')}</Button>
            })}</div>}
          </> : <>
            {passageOrder && !walking && advanceLeagueBattle(battle, { kind: 'control-passage', hero: hero.id }) &&
              <Button variant="contained" onClick={() => submit({ kind: 'control-passage', hero: hero.id })}>
                {t('Ordenar que dê passagem', 'Order safe passage')}</Button>}
            {walking ? <small>{t('Toque em uma casa destacada para mover.', 'Choose a highlighted cell to move.')}</small>
              : !order.acted && !passageOrder && (beingStrike ? <label className="field">{order.bond ? t('Liderança', 'Leadership') : t('Conjuração', 'Cast')} {order.difficulty}
                {beingStrike.damage && ' · ' + t('Dano base ', 'Base damage ') + beingStrike.damage}
                <select aria-label={t('Ataque da criatura', 'Being attack')} value={beingStrike.key} onChange={event => setOrderKey(event.target.value)}>
                  {order.strikes.map(s => <option key={s.key} value={s.key}>{s.action.names[english ? 1 : 0]} → #{s.target.id} · {s.target.name}</option>)}
                </select>
              </label> : <small>{order.actions.length ? t('Nenhum alvo ao alcance.', 'No target in reach.')
                : t('Sem ataque disponível.', 'No attack available.')}</small>)}
            <div className="league-party-actions">
              {!!order.moves.length && <Button onClick={() => setMovingBeing(walking ? undefined : companion.id)}>
                {walking ? t('Cancelar', 'Cancel') : t('Mover criatura', 'Move being')}</Button>}
              {!walking && beingStrike && <Button variant="contained" disabled={(hero.mana ?? 0) < order.mana}
                onClick={() => submit({ kind: 'strike-being', hero: hero.id, being: companion.id, action: beingStrike.action.id, target: beingStrike.target.id })}>
                {beingStrike.action.names[english ? 1 : 0]} · {order.bond ? t('Rolar d20', 'Roll d20') : order.mana + ' Mana'}</Button>}
            </div>
            {nextBeing && !walking ? <Button onClick={() => setBeingId(nextBeing.id)}>
              {t('Próxima criatura', 'Next being')} · #{nextBeing.id} {nextBeing.name}
            </Button> : order.acted && !order.moves.length && <small>{t('Turno concluído.', 'Turn complete.')}</small>}
          </>}
          {controlFocus && !walking && <Button onClick={() => submit({ kind: 'drop-focus', hero: hero.id, spell: controlFocus.spell })}>
            {t('Encerrar controle', 'Release control')} · #{companion.id}
          </Button>}
        </section>}
        {heroTurn && !pickingSpell && battle.encounter.spellZones?.some(z => z.kind === 'portal') && <PortalChoices battle={battle} heroes={heroes} start={setJourney} />}
        {room?.conclusion && room.finale?.room === room.current && !battle.pending && <div className="league-heart-result" role="status">
          <strong>{t('O Coração da masmorra caiu', 'Dungeonheart has fallen')}</strong>
          {battle.phase === 'heroes' || battle.phase === 'enemies'
            ? t('O desabamento parou. Ainda há inimigos na sala.', 'The collapse has stopped. Enemies remain in the room.')
            : battle.phase === 'victory' && t('O desabamento parou. Volte a Llerirell para receber XP.', 'The collapse has stopped. Return to Llerirell to earn XP.')}
        </div>}
        {!door && room?.lastDoor?.noise && room.lastEncounterRoll?.noise && room.lastEncounterRoll.result === 'encounter'
          && battle.encounter.time.round === 1 && !battle.pending && !battle.encounter.acted?.heroIds.length && !battle.lastDoor &&
          <LeagueDoorImpact door={room.lastDoor} roll={room.lastEncounterRoll}
            hp={map.tokens.find(token => token.id === room.lastDoor?.door)?.doorDurability?.hp} />}
        {heroTurn && !battle.encounter.acted?.heroIds.length && battle.webHits?.map(hit =>
          map.tokens.some(token => token.enemyId === hit.enemy && token.publication?.visible !== false) &&
          <small key={hit.enemy} role="status">#{hit.enemy} · {t('Atacou a teia', 'Attacked web')} · {hit.rolled} − 1 · {hit.hp
            ? hit.hp + t(' PV restantes', ' HP left') : t('Teia rompida', 'Web broken')}</small>)}
        {heroTurn && !battle.encounter.acted?.heroIds.length && battle.passedEnemies && (['unseen', 'immobile', 'charmed', 'adhere', 'height'] as const).map(reason => {
          const ids = battle.passedEnemies?.filter(row => row.reason === reason && map.tokens.some(token =>
            token.enemyId === row.enemy && token.publication?.visible !== false)).map(row => '#' + row.enemy)
          return ids?.length ? <small key={reason} role="status">{ids.join(', ')} · {reason === 'unseen'
            ? t('Turno sem ataque · Nenhum alvo percebido.', 'No attack this turn · No target detected.')
            : reason === 'height' ? t('Sem ataque · Alvos em outra altura.', 'No attack · Targets at a different height.')
            : reason === 'adhere' ? t('Limo · gastou a Ação para se mover.', 'Slime · spent its Action to move.')
            : reason === 'charmed' ? t('Sem alvo após o encanto.', 'No target after Charm.')
            : t('Sem ação por condição.', 'Unable to act due to a condition.')}</small> : null
        })}
        {showMorale && moraleLog}
        {(battle.phase === 'victory' || battle.phase === 'withdrawn') && <Button variant="contained" onClick={leave}>
          {leaveLabel}</Button>}
        {blink && hero && !pickingSpell && <Button ref={aimButton} variant="outlined" onClick={() => setTrip({ battle, hero: hero.id })}>
          {t('Mirar teletransporte', 'Aim Blink')} · {hero.name} · {gmFormatMovement(rangeLimits.near, english)}
        </Button>}
        {breath && breathRound && hero && !pickingSpell && !teleport && (breathRound < battle.encounter.time.round
          ? <Button ref={breathButton} variant="outlined" onClick={() => setCone({ battle, hero: hero.id,
            save: hero.saves.fortitude === breath.difficulty ? 'fortitude' : 'will',
            aim: destination && { x: destination.x, y: destination.y } })}>{t('Mirar sopro', 'Aim breath')} · 2d6! · {gmFormatMovement(15, english)}</Button>
          : <p role="status">{t('Sopro preparado. A partir do próximo turno, use 1 Ação ou abra mão do Movimento.',
            'Breath prepared. From your next turn, spend 1 Action or skip your Move.')}</p>)}
        {heroTurn && hero && shape && !member?.choices.tracking?.potionForm && <div className="league-party-actions">
          <strong>{displayName(language, shape.profile)} · {t('Armadura', 'Armor')} {hero.armor}
            {battle.formRounds?.[hero.id] && t(' · nesta rodada', ' · this Round')}</strong>
          {shapeFocus && <Button onClick={() => submit({ kind: 'drop-focus', hero: hero.id, spell: 'polymorph' })}>
            {t('Voltar à forma original', 'Return to original form')}</Button>}
        </div>}
        {heroTurn && hero && !pickingSpell && !second && <LeagueControl battle={battle} hero={hero.id} submit={submit} />}
        {heroTurn && hero && !pickingSpell && !second && <BorrowedSenses battle={battle} hero={hero.id} submit={submit} />}
        {heroTurn && hero && sheet && !pickingSpell && !second && sightSources.map(source => {
          if (source === sight || (source === 'potion-esp' ? !member?.potions?.some(p => p.id === source)
            : !sheet.countPerk(source.slice(8)))) return null
          const choices = source === 'potion-esp' ? ['focus'] as const : ['move', 'action'] as const
          const available = choices.flatMap(cost => {
            const command = { kind: 'sight' as const, hero: hero.id, source, cost }
            const result = advanceLeagueBattle(battle, command)
            return result ? [{ command, result }] : []
          })
          const lost = available.length && battle.focus?.[hero.id]?.filter(f => !available[0].result.focus?.[hero.id]?.includes(f))
          return <div key={source} className="league-sight">
            <div><strong>{focusName(language, source)}</strong> · <small>{mindSight(source)
              ? t('Percebe mentes invisíveis ou na névoa.', 'Senses invisible minds and minds in fog.')
              : t('Vê seres invisíveis.', 'Sees invisible beings.')}</small></div>
            {available.length ? <div className="league-party-actions">
              {available.map(({ command }) => <Button key={command.cost} variant="outlined" onClick={() => submit(command)}>
                {t('Focar', 'Focus')}{command.cost === 'action' ? t(' · 1 Ação', ' · 1 Action')
                  : command.cost === 'move' ? t(' · Pular Movimento', ' · Skip Move') : t(' · Grátis', ' · Free')}
              </Button>)}
            </div> : <small>{t('Foco indisponível neste turno.', 'Cannot focus this turn.')}</small>}
            {!!lost && !!lost.length && <small className="warning">{t('Encerra', 'Ends')} {lost.map(f => focusName(language, f.spell)).join(', ')}</small>}
          </div>
        })}
        {heroTurn && <VoiceControls battle={battle} submit={submit} showDeafened={recent !== battle.lastAttack || battle.lastAttack?.flask !== 'thunderstone'} />}
        {heroTurn && <TruthControls battle={battle} submit={submit} />}
        {battle.contact?.voices && <ContactControls battle={battle} actor={hero?.id} submit={submit} />}
        {outOfActions && endTurn}
        {(outOfActions || hasEarth) && activeFocus}
        {heroTurn && hero && [...battle.encounter.hexes ?? [], ...battle.awayHexes?.map(entry => ({
          heroId: entry.hero, enemyId: null, spells: entry.spells.map(effect => effect.spell),
        })) ?? []].filter(row => row.heroId === hero.id).map(row => {
          const enemy = targets.find(e => e.id === row.enemyId)
          const labels = row.spells.map(id => spellById.has(id) ? displayName(language, spellById.get(id)!) : id)
          return <div key={row.heroId} className="league-party-actions">
            <strong>{t('Maldição', 'Hex')} · {enemy ? '#' + enemy.id : t('Fora de vista', 'Out of sight')} · {labels.join(', ')}</strong>
            {row.spells.length > 1 && row.spells.map((spell, index) => <Button key={spell}
              onClick={() => submit({ kind: 'end-hex', hero: hero.id, spell })}>{t('Encerrar', 'End')} · {labels[index]}</Button>)}
            <Button onClick={() => submit({ kind: 'end-hex', hero: hero.id })}>{t('Encerrar Maldição', 'End Hex')}</Button>
            {(hero.level ?? 1) >= 2 && <small>{t('+1 nível e +1 dano dos efeitos de feitiços contra o alvo.', '+1 level and +1 spell effect damage against the target.')}</small>}
          </div>
        })}
        {heroTurn && continualSpells(battle).map(({ spell, caster, name }) => {
          const title = displayName(language, spellById.get(spell)!)
          const source = heroes.find(hero => hero.id === caster)?.name
          const affected = [
            ...heroes.filter(hero => battle.effects[hero.id]?.some(effect => effect.name === name)).map(hero => hero.name),
            ...map.enemies.filter(enemy => enemy.effects?.some(effect => effect.name === name)
              && map.tokens.some(token => token.enemyId === enemy.id && token.publication?.visible !== false)).map(enemy => '#' + enemy.id),
          ]
          return <Button variant="outlined" key={name}
            aria-label={[t('Encerrar efeito contínuo', 'End continual effect'), title, source].join(' · ')}
            onClick={() => submit({ kind: 'dismiss-continual', name })}>
            {t('Encerrar', 'End')} {title} · {source}{affected.length > 0 && ' → ' + affected.join(', ')}
          </Button>
        })}
        {map.tokens.some(({ leyline, publication }) => leyline && publication?.visible !== false) && <p className="quiet">
          {t('Linha de energia · Na área, Conjuração com Vantagem e +1 Mana no início do turno.',
            'Leyline · In its area, Favor on Cast Checks and +1 Mana at the start of the Turn.')}
        </p>}
        {antimagic && <p className="quiet">{t('Cone antimagia · Testes de Conjuração falham na área listrada.',
          'Antimagic cone · Cast Checks fail in the striped area.')}</p>}
        {battle.surprisedEnemies && battle.phase === 'heroes' && <p role="status">
          {t('Os inimigos estão surpresos e perdem o primeiro turno.', 'The enemies are surprised and miss their first Turn.')}
        </p>}
        <LeagueTrapResult receipt={room?.lastTrap} />
        {door && hasExit && !exits.some(({ id }) => id === door.id) && <p role="status" className="quiet">
          {t('Esta passagem não serve para recuar neste combate.', 'This passage cannot be used to withdraw from this fight.')}
        </p>}
        {door && routeControls}
        {(heroTurn || battle.pending?.kind === 'door-check') && <DoorControls battle={battle} selected={door} hero={hero?.id} mode={mode}
          canStep={heroTurn && !!door && moves.some(({ x, y }) => x === door.x && y === door.y)} submit={submit}
          openHeroSheet={heroTurn && member ? () => setHeroSheetOpen(true) : undefined} />}
        {heroTurn && !shape && partyHero && <LeagueImbue key={`imbue-${partyHero.id}`} hero={partyHero}
          valid={(weapon, spell, steps) => !!advanceLeagueBattle(battle, { kind: 'imbue-prepare', hero: partyHero.id, weapon, spell, steps })}
          prepare={(weapon, spell, steps) => submit({ kind: 'imbue-prepare', hero: partyHero.id, weapon, spell, steps })} />}
        {battle.lastDoor && <p className="quiet" role="status">{({
          opened: t('Porta aberta.', 'Door opened.'),
          broken: t('A porta quebrou e fez barulho.', 'The door broke and made noise.'),
          damaged: t('O ataque à porta fez barulho.', 'The attack on the door made noise.'),
          failed: battle.lastDoor.brokenPick ? t('A gazua quebrou e a tentativa fez barulho.', 'The lockpick broke and the attempt made noise.')
            : t('A fechadura resistiu e a tentativa fez barulho.', 'The lock held and the attempt made noise.'),
        })[battle.lastDoor.result]}</p>}
        {!battle.contact?.voices && <ContactControls battle={battle} actor={hero?.id} submit={submit} />}
        <SurpriseControls battle={battle} submit={submit} />
        {heroTurn && <LeagueEscape battle={battle} hero={hero?.id} submit={submit} />}
        {battle.lastEscape && <p role="status">{heroes.find(({ id }) => id === battle.lastEscape?.hero)?.name}
          {battle.lastEscape.passed ? t(' se soltou.', ' escaped.') : t(' continua contido.', ' remains restrained.')}</p>}
        {battle.lastLanding?.map(hit => <p key={hit.side + hit.target} className="warning" role="status">
          {t('Queda · ', 'Fall · ')}{hit.side === 'hero' ? heroes.find(h => h.id === hit.target)?.name : '#' + hit.target}
          {' · '}{hit.faces.length}d6 ({hit.faces.join(' + ')}) · −{hit.damage} {t('PV · Caído', 'HP · Prone')}</p>)}
        {battle.lastBurn && <p className="quiet" role="status">{battle.lastBurn.hits.some(hit => hit.cube)
          ? t('Início do turno · Em chamas', 'Turn start · Burning') : t('Dano das chamas', 'Burning damage')} · {battle.lastBurn.hits.map(({ hero, damage, cube }) =>
          `${heroes.find(({ id }) => id === hero)?.name ?? `#${hero}`} −${damage} ${t('PV', 'HP')}`
          + (cube ? ` · ${t('Cubo', 'Cube')} 2d4 (${cube.join(' + ')})` : '')).join(' · ')}</p>}
        {battle.shakenAwake?.map(({ by, target }) => map.tokens.some(token => token.enemyId === target)
          && <p key={target} role="status">{map.tokens.some(token => token.enemyId === by)
            ? t(`#${by} acordou #${target}.`, `#${by} shook #${target} awake.`) : t(`#${target} acordou.`, `#${target} woke up.`)}</p>)}
        {!!battle.lastEnemyBurn?.hits.length && <p className="quiet" role="status">
          {battle.lastEnemyBurn.round < battle.encounter.time.round && t('Rodada ', 'Round ') + battle.lastEnemyBurn.round + ' · '}
          {t('Dano das chamas', 'Burning damage')} · {battle.lastEnemyBurn.hits.map(({ enemy, damage }) =>
          `${map.enemies.find(({ id }) => id === enemy)?.name ?? `#${enemy}`} −${damage} ${t('PV', 'HP')}`).join(' · ')}</p>}
        {battle.lastReinforcements?.rolls.map(({ summoner, faces, spawned }) => {
          const source = map.enemies.find(({ id }) => id === summoner)
          if (!source || !linkedToken(map, { type: 'creature', id: summoner }) || !faces) return null
          const reinforcement = map.enemies.find(({ id }) => id === spawned)
          return <p key={summoner} className="quiet" role="status">{source.name} · {reinforcement
            ? t(`Invocou ${reinforcement.name}`, `Summoned ${reinforcement.name}`)
            : t('Sem espaço para invocar', 'No room to summon')}</p>
        })}
        {battle.lastEnemyBurn?.doused?.map((id) => <p key={id} className="quiet" role="status">{map.enemies.find((enemy) => enemy.id === id)?.name}
          {t(' abafou as chamas.', ' doused the flames.')}</p>)}
        {battle.lastSickness && <p className="quiet" role="status">{t('Dano por enjoo', 'Sickness damage')} · {battle.lastSickness.hits.map(({ hero, damage }) =>
          `${heroes.find(({ id }) => id === hero)?.name ?? `#${hero}`} −${damage} ${t('PV', 'HP')}`).join(' · ')}</p>}
        {battle.withdrawal?.pursued && battle.phase === 'enemies' && <p className="quiet" role="status">{t('Os inimigos estão perseguindo o grupo.', 'Enemies are pursuing the party.')}</p>}
        {battle.withdrawal?.pursued && heroTurn && battle.withdrawal.round === battle.encounter.time.round - 1 && <p className="quiet" role="status">
          {t('A perseguição impediu a retirada.', 'Pursuit prevented withdrawal.')}</p>}
        {battle.pending?.kind === 'context' && (canResumeLeagueEnemyTurn(battle)
          ? <Button onClick={() => submit({ kind: 'resume-enemy-turn' })}>{t('Continuar turno inimigo', 'Continue enemies’ turn')}</Button>
          : <p role="status">{t('O inimigo tem uma ação que exige resolução contextual.',
            'The enemy has an action that requires contextual resolution.')}</p>)}
        {heroSheetOpen && hero && member && <LeagueHeroSheet key={`hero-sheet-${hero.id}`} member={member} hero={hero} close={() => setHeroSheetOpen(false)}
          combat={{
            action: heroTurn && !battle.pending && !battle.encounter.acted?.heroIds.includes(hero.id),
            move: heroTurn && !!advanceLeagueBattle(battle, { kind: 'skip-move', hero: hero.id })
              && !(hero.conditions.includes('dazed') && battle.encounter.acted?.heroIds.includes(hero.id)),
          }}
          read={heroTurn && !battle.pending && !battle.encounter.acted?.heroIds.includes(hero.id)
            && !member.choices.tracking?.wildShape && !hero.conditions.includes('berserk') && !gmImmobile(hero.conditions)
            && !leagueHeroInAntimagic(battle.encounter, hero.id)
            ? weapon => submit({ kind: 'read-scroll', hero: hero.id, weapon }) : undefined}
          change={!member.choices.tracking?.wildShape && !hero.conditions.includes('berserk') && !gmImmobile(hero.conditions) ? (hand, item, cost) =>
            submit({ kind: 'hand-change', hero: hero.id, hand, item, cost }) : undefined} />}
        {partyHero && canCast && <LeagueSpellSetup key={`spell-${partyHero.id}-${learned?.spell}`}
          initialSpell={learned?.hero === partyHero.id ? learned.spell : undefined} steps={spellOpen && heroTurn ? moves : []} movementMode={mode}
          battle={battle} hero={partyHero} targets={targets} selected={target?.id} selectedIce={attackSurface?.spellIce ? attackSurface.id : undefined}
          reaction={actionWindow || !!carriedAction} quicken={!!quicken} submit={submit}
          geometry={chosenGeometry} setGeometry={setGeometry} onOpen={setSpellOpen} picker={spellPicker} onPreview={previewSpell} />}
        {reaction === undefined && actorTools}
        {member && hero && sheet && !shape && !second && !missed?.includes(hero.id) && (heroTurn || actionWindow)
          && (!!sheet.countPerk('esoteric-recall') || sheet.heroClass?.id === 'wizard' && !!member.choices.tracking?.counters?.study) &&
          <div className="league-party-actions"><LeagueSpellbook key={'book-' + member.id} hero={member} sheet={sheet} submit={submit} combat={{
            action: canRecall(battle, member.id, 'action'), move: canRecall(battle, member.id, 'move'), reacting: !heroTurn,
            dazed: hero.conditions.includes('dazed'), focus: battle.focus?.[member.id],
          }} /></div>}
        {(heroTurn || reaction !== undefined) && hero && <section className="league-combat-controls league-turn" aria-label={t('Ações do herói', 'Hero actions')}>
          {exposed && <FlankNote names={exposed.map(p => {
            const foe = map.enemies.find(e => e.id === p.enemyId)
            return foe ? `#${foe.id} · ${foe.name}` : p.name || '#' + p.id
          })}
            protected={!gmFlankVulnerable(heroes.find(h => h.id === hero.id))} />}
          <div className="league-turn-heading">
            {reaction !== undefined ? <h3>{second === feralAction ? t('Ação da fera', 'Beast Action') : second ? t('Segunda arma', 'Second weapon') : held === 'move' ? t('Movimento preparado', 'Held Move')
              : held === 'action' ? t('Ação preparada', 'Held Action') : t('Ação imediata', 'Immediate Action')} · {hero.name}</h3> : living.length === 1 ? <div className="league-solo">
                <h3 className="league-active-hero">{hero.name}</h3>
                {soloHeading && weaponInfo}
              </div>
              : <label className="field league-active-hero">{t('Herói', 'Hero')}
              <select value={hero.id} onChange={(event) => chooseHero(Number(event.target.value))}>
                {living.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>}
            {!outOfActions && endTurn}
          </div>
          {combo && sequence ? <p role="status">
            {battle.lastAttack?.strike?.hero === hero.id && <>#{battle.lastAttack.strike.target} · {battle.lastAttack.strike.hit
              ? [battle.lastAttack.hpLost ? '−' + battle.lastAttack.hpLost + t(' PV', ' HP') : undefined, beastStatus, pulled]
                .filter(Boolean).join(' · ') || (beastResult?.immune ? t('Imune', 'Immune') : t('Sem dano', 'No damage'))
              : t('Erro', 'Miss')} → </>}
            Combo · {combo.index + 1}/{sequence.length}
          </p> : heroTurn && second && <p className="quiet" role="status">{second === feralAction
            ? (shape ? displayName(language, shape.profile) : t('Forma selvagem', 'Feral Shift')) + t(' · Ação da fera', ' · Beast Action')
            : t('Segunda arma · ataque até o fim do turno', 'Second weapon · attack before the turn ends')}</p>}
          {heroTurn && reserved && <p className="quiet">{reserved.kind === 'action' ? t('Ação preparada', 'Held Action') : t('Movimento preparado', 'Held Move')}</p>}
          {actingEnemy && <p className="quiet">{t(`Turno de ${actingEnemy.name}`, `${leagueEnemyName(actingEnemy, true)}’s turn`)}
            {actingAction && ` · ${actingAction.names[english ? 1 : 0]}`}</p>}
          {reaction !== undefined && <Button variant="outlined" onClick={() => submit({ kind: 'decline-reaction', hero: reaction })}>
              {combo ? t('Encerrar combo', 'End combo') : second === feralAction ? t('Dispensar Ação da fera', 'Skip Beast Action')
                : second ? t('Dispensar segundo ataque', 'Skip second attack') : held ? t('Continuar turno inimigo', 'Continue enemies’ turn') : t('Passar Ação', 'Pass Action')}</Button>}
          {held === 'move' && <p>{t('Escolha para onde mover no mapa.', 'Choose where to move on the map.')}</p>}
          {field && hero && !pickingSpell && !teleport && !door && (!spent || second || cooldown) &&
            <Button ref={breathButton} variant="outlined" disabled={!!cooldown}
              onClick={() => setCone({ battle, hero: hero.id, beast: field, save: 'fortitude',
                aim: field.delivery === 'cone' && destination ? { x: destination.x, y: destination.y } : undefined })}>
              {cooldown ? field.names[Number(english)] + t(' · Recarregando Cd', ' · Recharging Cd') + cooldown
                : t('Mirar · ', 'Aim · ') + beastAreaLabel(field, english)}</Button>}
          {held !== 'move' && weapon && <>
            <div className="league-aim">
              {!soloHeading && weaponInfo}
              <label className="league-target"><span>{spellOpen ? t('Alvo do ataque', 'Attack target') : t('Alvo', 'Target')}</span><select value={attackDoor ? `door-${attackDoor.id}` : attackSurface
                ? `${attackSurface.spiderWeb ? 'web' : 'ice'}-${attackSurface.id}` : target?.id ?? ''} onChange={(event) => {
                const value = event.target.value
                const isSurface = value.startsWith('ice-') || value.startsWith('web-')
                setSurface(isSurface ? Number(value.slice(4)) : undefined)
                setDoor(value.startsWith('door-') ? Number(value.slice(5)) : undefined)
                if (!isSurface && !value.startsWith('door-')) setTarget(Number(value))
              }}>
                {targets.map((entry) => <option key={entry.id} value={entry.id}>#{entry.id} · {entry.name}{sleepRounds(entry) > 0 && t(' · Sono', ' · Sleep')}{guided(battle.encounter, entry.id) && t(' · Marca Mística', ' · Guide')}</option>)}
                {surfaces.map(({ id, x, y, spellIce, spiderWeb }) => <option key={`surface-${id}`} value={`${spiderWeb ? 'web' : 'ice'}-${id}`}>
                  {spiderWeb ? t('Teia', 'Web') : t('Gelo', 'Ice')} · {x + 1}, {y + 1} · {spiderWeb?.hp ?? spellIce?.hp} {t('PV', 'HP')}</option>)}
                {map.tokens.filter(({ doorDurability }) => doorDurability).map(({ id, name, x, y, doorDurability }) =>
                  <option key={`door-${id}`} value={`door-${id}`}>{name || t('Porta', 'Door')} · {x + 1}, {y + 1} · {doorDurability?.hp} {t('PV', 'HP')}</option>)}
              </select></label>
              {strikePreview && (strikePreview.edge !== 0 || strikePreview.displaced) && <small>
                {strikePreview.edge > 0 ? t('Vantagem +d6', 'Favor +d6') : strikePreview.edge < 0 && t('Desvantagem −d6', 'Hinder −d6')}
                {strikePreview.displaced && (strikePreview.edge !== 0 ? ' · ' : '') + t('Deslocamento −d4', 'Displacement −d4')}
              </small>}
              {target?.brokenWeapon && !target.morphed && !attackDoor && !attackSurface &&
                <small>{displayName(language, itemById.get(target.brokenWeapon)!)} · {t('Quebrou · Desarmado', 'Broken · Unarmed')}</small>}
              {target && !attackDoor && !attackSurface && ageBonus(target.effects) > 0 &&
                <small>{t('Idade', 'Age')} +{ageBonus(target.effects)} {t('anos', 'years')}</small>}
              {ageBonus(member?.ageing) > 0 && <small>{hero.name} · {t('Idade', 'Age')} +{ageBonus(member?.ageing)} {t('anos', 'years')}</small>}
              {strikePreview && target && !attackDoor && !attackSurface && charmsTarget(battle, hero.id, target.id) &&
                <small>{t('Causar dano desfaz seu encanto.', 'Dealing damage breaks your Charm.')}</small>}
              {target?.conditions.includes('invisible') && !attackDoor && !attackSurface && <small role="status">
                {perception && perceivedMap.tokens.some(t => t.enemyId === target.id)
                  ? (typeof perception === 'string' ? focusName(language, perception) : t('Clarividência', 'Clairvoyance')) + t(' · percebe o alvo invisível', ' · senses the invisible target')
                  : mindSight(sight) ? t('Alvo invisível · nenhuma mente detectada', 'Invisible target · no mind detected')
                  : t('Alvo invisível', 'Invisible target')}
              </small>}
              {strikePreview && <TerrainRisk actor={strikePreview.actorTerrain} target={strikePreview.targetTerrain} />}
              {strikePreview && request && <StrikePreview preview={strikePreview} request={request} />}
              {strikePreview && request && !attackDoor && !attackSurface && <PrecisionPreview battle={battle} target={request.target} marking={request.mark ? hero.id : undefined} />}
              {strikePreview && eureka && skill?.id === 'craft' && skill.difficulty != null && <small>
                {t('Eureca · +1 Dado de Estudo com total ', 'Eureka · +1 Studied Die on a total of ')}{skill.difficulty + 10}+
              </small>}
              {!selectedWeapon?.thrown && marker && destination && <small className="quiet">
                {t('Distância', 'Distance')} {gmFormatMovement(gmActionDistance(marker, destination), english)}{weapon.rangeFeet != null && <> · {t('Alcance', 'Reach')} {gmFormatMovement(weapon.rangeFeet, english)}</>}
              </small>}
              {target && !attackDoor && !attackSurface && sleepRounds(target) > 0 && <small>
                {t('Sono', 'Sleep')} · {hexSleep(target) ? t('Maldição contínua', 'Continual Hex') : sleepRounds(target) === 1 ? t('1 rodada', '1 Round')
                  : sleepRounds(target) + t(' rodadas', ' Rounds')}{t(' · Dano acorda o alvo.', ' · Damage wakes the target.')}
              </small>}
              {target && !attackDoor && !attackSurface && target.effects?.some(e => e.gasCloud) &&
                <small>{t('Gás · ', 'Gas · ')}{target.effects.filter(e => e.gasCloud && e.condition).map(e => statusRules[e.condition!][language].name).join(' · ')}</small>}
              {target && !attackDoor && !attackSurface && enemyDoomed(battle.encounter, target.id) &&
                <small>{t('Flagelo · Sem recuperação de PV', 'Doom · Cannot regain HP')}</small>}
              {target && !attackDoor && !attackSurface && guided(battle.encounter, target.id) && <small>
                {t('Vantagem nos testes de visão', 'Favor on sight-based Checks')}
                {guideRounds > 1 ? t(` · ${guideRounds} rodadas`, ` · ${guideRounds} Rounds`) : t(' · nesta rodada', ' · this Round')}
              </small>}
              {reason && <p className="quiet" role="status" id="league-attack-status">{reason}</p>}
              {flask && <small>{t('Uso único, mesmo se errar.', 'Single use, even on a miss.')} {target && !attackSurface && !attackDoor && <FlaskPreview item={flask} />}</small>}
              {flask && target && !attackSurface && !attackDoor && <small><BlastWarning battle={battle} item={flask} target={target.id} /></small>}
              {flask === 'tanglefoot-bag' && target && underwater(map, target.id) && <strong>{t('Alvo submerso · sem efeito', 'Underwater · no effect')}</strong>}
              {selectedWeapon?.thrown && <p className="quiet">
                {marker && destination && <strong>{gmFormatMovement(gmActionDistance(marker, destination), english)} · </strong>}
                {throwBand && <>{throwBand === 'near' ? t('Próximo', 'Near')
                  : throwBand === 'hindered' ? t('Distante com Desvantagem', 'Far with Hinder')
                  : t('Distante sem penalidade de alcance', 'Far without range penalty')}. </>}
                {!flask && t('A arma cai junto ao alvo.', 'The weapon lands by the target.')}
              </p>}
            </div>
            {firingPosition && target && <Button onClick={() => {
              if (submit({ kind: 'move', hero: hero.id, point: { x: firingPosition.x, y: firingPosition.y }, mode })) setTarget(target.id)
            }}>{ammo || request?.thrown ? t('Mover para mirar', 'Move to aim at') : t('Aproximar de', 'Approach')} #{target.id} · {gmFormatMovement(firingPosition.cost, english)}</Button>}
            {reachable && <Button onClick={() => { setSurface(undefined); setDoor(undefined); setTarget(reachable.id) }}>
              {t('Mirar', 'Aim at')} #{reachable.id} · {reachable.name}
            </Button>}
            {attackDoor && room && !room.conclusion && <strong>{room.progress === explorationClockLimit - 1
              ? t('Arrombar · 36/36 · Desabamento fatal', 'Break door · 36/36 · Lethal collapse')
              : t('Arrombar · 1 Ação e +1 segmento', 'Break door · 1 Action and +1 segment')}</strong>}
            {canAttack && request?.weapon === 'unarmed' && !attackDoor && !attackSurface &&
              <StickyWarning battle={battle} hero={hero.id} target={request.target} />}
            <div className="league-attack-choice">
              {hunter && !attackSurface && !attackDoor && target && target.id !== marked?.id && <label className="check-field"><input type="checkbox" checked={markOnAttack} onChange={(event) => setMarkOnAttack(event.target.checked)} />
                  {t('Marcar ao atacar', 'Mark with attack')}</label>}
              {canRage && !attackDoor && !attackSurface && <label className="check-field"><input type="checkbox" checked={rageOnAttack}
                onChange={(event) => setRageOnAttack(event.target.checked)} />{t('Entrar em Fúria ao atacar', 'Enter Rage with attack')}</label>}
              <Button variant="contained" disabled={!canAttack} aria-describedby={reason ? 'league-attack-status' : undefined} onClick={() => request && submit({ kind: 'weapon', hero: hero.id, request })}>
                {directRoll ? (selectedWeapon?.thrown ? t('Rolar arremesso', 'Roll throw') : t('Rolar ataque', 'Roll attack'))
                  + t(' · 1 Ação', ' · 1 Action') + (supply && !supply.item.ammunition?.container ? t(' · −1 munição', ' · −1 ammo') : '')
                  : selectedWeapon?.thrown ? t('Arremessar', 'Throw') : attackDoor ? t('Arrombar porta', 'Break door')
                  : attackSurface?.spiderWeb ? t('Romper teia', 'Break web') : t('Atacar', 'Attack')}</Button>
            </div>
            {markMove}
            {!!aimOffer && (steadyActive ? <small role="status">{aimName} · {t('Foco até se mover', 'Focus until you move')}</small>
              : steady ? <>
                <Button variant="outlined" sx={{ py: 0, lineHeight: 1.25, minHeight: 44 }} onClick={() => submit({ kind: 'sharpshooter', hero: hero.id })}>
                  <span>{aimName}{aimedCritical && strikePreview && ' · ' + strikePreview.critical + '+ → ' + aimedCritical + '+'}
                    <br />{t('Pular Movimento e focar', 'Skip Move and focus')}</span>
                </Button>
                {!!lostFocus?.length && <small className="warning">{t('Encerra', 'Ends')} {lostFocus.map(f => focusName(language, f.spell)).join(', ')}</small>}
              </> : <small>{aimName} · {t('Exige Movimento inteiro e Foco.', 'Requires a full Move and Focus.')}</small>)}
            {hunter && target && !attackDoor && !attackSurface && <small className="quiet">
              {sheet?.level === 4 && marked?.id !== target.id && !markOnAttack && t('Precisão letal · +1 ao causar dano à Marca no turno dos heróis, inclusive por aliados. ',
                'Lethal Precision · +1 when you or allies damage the Mark on the Heroes’ turn. ')}{t(
              'Marca · role 2d20 ao rastrear e use o maior. Armas Afiadas ou Brutais ganham ambas as propriedades e podem causar crítico com bônus.',
              'Mark · roll 2d20 to track and keep the higher. Keen or Vicious weapons gain both properties and can crit with a bonus.')}</small>}
          </>}
          {!second && draw && spare && advanceLeagueBattle(battle, draw) && <Button onClick={() => {
            if (submit(draw)) { setWeapon(''); setSkill('') }
          }}>{t('Equipar', 'Equip')} {displayName(language, spare.line.item)} · {swapCost}</Button>}
          {stow && hands?.left && advanceLeagueBattle(battle, stow) && <Button onClick={() => {
            if (submit(stow)) { setWeapon(''); setSkill('') }
          }}>{t('Guardar', 'Stow')} {displayName(language, hands.left.line.item)} · {swapCost}</Button>}
          {held !== 'move' && !!throwingOptions.length && <div className="league-party-actions">
            {throwingOptions.map(({id, label}) => <Button key={id} size="small"
              variant="outlined"
              onClick={() => { if (!attackDoor) setDoor(undefined); setWeapon(id); setSkill(''); revealStrike(true) }}>
              {t('Mirar arremesso', 'Aim throw')} · {label}
            </Button>)}
          </div>}
          {held !== 'move' && needsFreeHand && <Button variant="outlined" onClick={()=>setHeroSheetOpen(true)}>
            {t('Liberar mão para arremessar', 'Free a hand to throw')}
          </Button>}
          {weapon && held !== 'move' && <div className="league-combat-fields">
            <label className="field">{t('Arma', 'Weapon')}<select value={selectedWeapon.id} onChange={(event) => { setWeapon(event.target.value); setSkill(''); revealStrike() }}>
              {attacks.map(({ id, label, thrown }) => <option key={id} value={id}>{label}{thrown && t(' · Arremesso', ' · Throw')}</option>)}
            </select></label>
            <label className="field">{t('Perícia', 'Skill')}<select value={skill?.id ?? ''} onChange={(event) => setSkill(event.target.value)}>
              {weapon.skills.map((entry) => <option key={entry.id} value={entry.id}>{english ? englishSkills[entry.id] : entry.name} · {entry.difficulty ?? '—'}</option>)}
            </select></label>
            {!flask && (!beastAttack || !!beastAttack.mechanics.damage.base) && <label className="field">{t('Fonte de dano', 'Damage source')}<select value={source} onChange={(event) => setSource({ key: sourceKey, value: event.target.value as AttackRequest['source'] })}>
              <option value="blunt">{t('Contusão', 'Blunt')}</option><option value="pierce">{t('Perfuração', 'Pierce')}</option>
              <option value="slash">{t('Corte', 'Slash')}</option>
            </select></label>}
          </div>}
          {hunter && marked && <p role="status">{t('Marca do Caçador', 'Hunter’s Mark')} · {marked.name}</p>}
          {barbarian && hero.conditions.includes('berserk') && <p role="status">{t('Em Fúria', 'Raging')}</p>}
          {canRage && !attackDoor && !attackSurface && <small>{t(
            'Fúria aumenta os dados de dano. Com armadura leve ou sem armadura, sofra −1 por dado. Só pode atacar, saltar ou correr. Impede a retirada.',
            'Rage raises damage dice. In light or no armor, take −1 per damage die. Only Attack, Jump or Rush. Blocks withdrawal.')}</small>}
          {canRage && heroTurn && battle.rageDamage?.includes(hero.id) && <Button onClick={() => submit({ kind: 'rage', hero: hero.id })}>
            {t('Entrar em Fúria', 'Enter Rage')}</Button>}
          {imbue && <label className="check-field"><input type="checkbox" checked={activateImbue} onChange={(event) => setActivateImbue(event.target.checked)} />
            {t('Acionar imbuimento ao acertar', 'Trigger Imbue on hit')} · {imbue.cast.mana} Mana</label>}
          {brawlDamage && held !== 'move' && <label className="check-field">
            <input type="checkbox" checked={dustedKnuckle} onChange={(event) => setDustedKnuckle(event.target.checked)} />
            {t('Punhos de ferro', 'Dusted Knuckle')} · {brawlDamage}
          </label>}
          {heroTurn && sheet?.features.some(({ id }) => id === 'virtuoso') && <details className="league-combat-controls">
            <summary>{t('Tocar · Virtuoso', 'Perform · Virtuoso')}</summary>
            <label className="field">{t('Benefício', 'Benefit')}<select value={benefit} onChange={(event) => setBenefit(event.target.value as VirtuosoBenefit)}>
              {virtuosoBenefits.map((id) => <option value={id} key={id}>{benefitNames[id]}</option>)}
            </select></label>
            <p>{t('Atuação', 'Performance')} · {sheet.skillList.find(({ id }) => id === 'performance')?.difficulty ?? '—'}</p>
            {(['action', 'move'] as const).map((cost) => {
              const performance = { kind: 'perform', hero: hero.id, benefit, cost } as const
              return <Button key={cost} disabled={!advanceLeagueBattle(battle, performance)} onClick={() => submit(performance)}>
                {cost === 'action' ? t('Tocar · 1 Ação', 'Perform · 1 Action') : t('Tocar · abrir mão do Movimento', 'Perform · give up Move')}</Button>
            })}
          </details>}
          {virtuosoBenefits.filter((entry) => leagueVirtuoso(hero.effects, entry)).map((entry) => <p role="status" key={entry}>{benefitNames[entry]} · {t('Nesta rodada', 'This round')}</p>)}
          <FlankNote names={allies.map(p=>heroes.find(h=>h.id===p.heroId)?.name||p.name||'#'+p.id)}/>
          <div className="league-party-actions league-turn-actions">
            {!(second && actionWindow) && (heroTurn || actionWindow) && !!leagueBurns(hero.effects, leagueHeroInAntimagic(battle.encounter, hero.id)).length && <Button disabled={!advanceLeagueBattle(battle, { kind: 'douse', hero: hero.id })}
              onClick={() => submit({ kind: 'douse', hero: hero.id })}>{t('Abafar chamas', 'Douse flames')}</Button>}
            {!(second && actionWindow) && (heroTurn || actionWindow) && !!leaguePoison(hero.effects).length && <Button disabled={!advanceLeagueBattle(battle, { kind: 'antitoxin', hero: hero.id })}
              onClick={() => submit({ kind: 'antitoxin', hero: hero.id })}>{t('Beber Antitoxina', 'Drink Antitoxin')}</Button>}
            {useMove && !!leaguePoison(hero.effects).length && <Button onClick={() => submit({ kind: 'antitoxin', hero: hero.id, cost: 'move' })}>
              {t('Antitoxina', 'Antitoxin')} · {swapCost}</Button>}
            {doomActive(battle, hero.id) && <small>{t('Flagelo · Sem recuperação de PV', 'Doom · Cannot regain HP')}</small>}
            {(held || reserved) && !second && partyHero && partyHero.choices.weapons.length > 0 &&
              !!advanceLeagueBattle(battle, { kind: 'hold-defense', hero: hero.id }) &&
              <HoldDefense trade={() => submit({ kind: 'hold-defense', hero: hero.id })} />}
            {!!battle.heldDefense?.[hero.id]?.length && <small>{t('Defesa até rolar o dado de dano da arma.', 'Guard available until you roll the weapon’s damage die.')}</small>}
            {reaction === undefined && <>
              <Button disabled={!canRush} aria-describedby={canRush ? undefined : actionStatus ?? moveStatus}
                onClick={() => submit({ kind: 'rush', hero: hero.id })}>{t('Correr', 'Rush')}
                {canRush && !!movement?.effective && <> · {t('1 Ação', '1 Action')} · +{gmFormatMovement(movement.rushSpeed ?? movement.effective, english)}</>}
              </Button>
              {hero.conditions.includes('prone') && <Button disabled={!advanceLeagueBattle(battle, { kind: 'stand', hero: hero.id })}
                onClick={() => submit({ kind: 'stand', hero: hero.id })}>{t('Levantar-se', 'Stand up')}</Button>}
              <Button disabled={!canSkip} aria-describedby={canSkip ? undefined : moveStatus}
                onClick={() => submit({ kind: 'skip-move', hero: hero.id })}>{t('Pular movimento', 'Skip Move')}</Button>
              {!reserved && <>
                <Button aria-describedby={actionStatus} disabled={!advanceLeagueBattle(battle, { kind: 'hold', hero: hero.id, choice: 'action' })}
                  onClick={() => submit({ kind: 'hold', hero: hero.id, choice: 'action' })}>{t('Preparar Ação', 'Hold Action')}</Button>
                <Button disabled={!advanceLeagueBattle(battle, { kind: 'hold', hero: hero.id, choice: 'move' })}
                  onClick={() => submit({ kind: 'hold', hero: hero.id, choice: 'move' })}>{t('Preparar Movimento', 'Hold Move')}</Button>
              </>}
              {leagueCarriedHold(battle, hero.id, 'move') && <Button
                disabled={!advanceLeagueBattle(battle, { kind: 'use-held-move', hero: hero.id })}
                onClick={() => submit({ kind: 'use-held-move', hero: hero.id })}>{t('Usar movimento preparado', 'Use held Move')}</Button>}
            </>}
          </div>
          {!weapon && markMove}
          {moveNotice && <small className="quiet" id="league-move-status">{moveNotice}</small>}
          {!door && routeControls}
        </section>}
        {reaction !== undefined && actorTools}
        {heroTurn && facing}
        {!showMorale && moraleLog}
        {!outOfActions && !hasEarth && activeFocus}
        {activeWards.length > 0 && <p className="quiet">{t('Escudo Arcano · +1 Armadura', 'Ward · +1 Armor')} · {heroes
          .filter(({ id }) => activeWards.some(({ targets }) => targets.includes(id))).map(({ name }) => name).join(', ')}</p>}
        {recent !== battle.lastDefense && defenseResult}
        {battle.lastDefense?.ward && <div className="league-combat-controls">
          <p>{t('Redução de Escudo Arcano', 'Ward reduction')}</p>
          <DiceResults result={battle.lastDefense.ward} />
        </div>}
        {battle.lastDefense?.venom && <div className="league-combat-controls">
          <p>{t('Dano adicional da mordida', 'Additional bite damage')}</p>
          <DiceResults result={battle.lastDefense.venom} />
        </div>}
        {[...battle.lastDefense?.corrosion ?? [], ...battle.lastAttack?.corrosion ?? []].map((roll, index) => {
          const item = itemById.get(roll.item)
          return item && <p key={`${roll.item}-${index}`} className="quiet" role="status">
            {index < (battle.lastDefense?.corrosion?.length ?? 0) ? t('Na defesa', 'Defending') : t('Ao atacar', 'Attacking')}
            {' · '}{displayName(language, item)}
            {roll.broken ? t(' quebrou por corrosão', ' broke from corrosion') : t(' resistiu à corrosão', ' resisted corrosion')}
            {t(` · ${roll.face} no d6`, ` · ${roll.face} on the d6`)}</p>
        })}
        {battle.lastAttack?.ice && <p className="quiet" role="status">{battle.lastAttack.defeated ? t('Gelo quebrado', 'Ice broken')
          : t(`Gelo · −${battle.lastAttack.hpLost} PV`, `Ice · −${battle.lastAttack.hpLost} HP`)}</p>}
        {battle.lastAttack?.web && <p className="quiet" role="status">{battle.lastAttack.defeated ? t('Teia rompida', 'Web broken')
          : t(`Teia · −${battle.lastAttack.hpLost} PV`, `Web · −${battle.lastAttack.hpLost} HP`)}</p>}
        {recent !== battle.lastAttack && attackResult}
        {battle.lastAttack?.haymaker && <p className="quiet" role="status">{t('Golpe demolidor · Atordoado', 'Haymaker · Dazed')}</p>}
        {battle.lastAttack?.imbue && <p className="quiet" role="status">{t('Imbuimento', 'Imbue')} · {battle.lastAttack.imbue.mana} Mana ·
          {battle.lastAttack.imbue.passed ? t(' Sucesso', ' Success') : t(' Falha na Conjuração', ' Cast failed')}</p>}
        {battle.lastHands && <p className="quiet">{t('Imposição de Mãos', 'Lay on Hands')} · {handsResult(battle, battle.lastHands, english)}</p>}
        {battle.lastPerformance && <section className="league-combat-controls" aria-label={t('Resultado de Atuação', 'Performance result')}>
          <p role="status">{benefitNames[battle.lastPerformance.benefit]} · {battle.lastPerformance.passed ? t('Sucesso', 'Success') : t('Falha', 'Failure')}</p>
          <DiceResults result={battle.lastPerformance.roll} />
        </section>}
        {(battle.lastCast?.disguises || battle.lastCast?.counter || battle.lastCast?.rust && !battle.lastCast.damageSummary || battle.lastCast?.gear || battle.lastCast?.shrunk || battle.lastCast?.earth && !battle.lastCast.damageSummary) && !battle.lastCast.hp && !battle.lastCast.antimagic ? null : battle.lastCast?.beastArea ? <p className="quiet">{t('Ação da fera', 'Beast Action')}</p>
          : battle.lastCast?.breath ? <p className="quiet">{t('Sopro', 'Breath')} · {battle.lastCast.breath.cost === 'move' ? t('Movimento', 'Move') : t('1 Ação', '1 Action')}</p>
          : battle.lastCast && <p className="quiet">{battle.lastCast.cloud?.spell === 'portal'
            ? t('Abertura do portal', 'Opened portal') : t('Última Conjuração', 'Last Cast')} · {battle.lastCast.mana} Mana
          {battle.lastCast.hp > 0 && t(` · −${battle.lastCast.hp} PV máximos até o Descanso`, ` · −${battle.lastCast.hp} maximum HP until Rest`)}
          {battle.lastCast.antimagic && t(' · Falha por antimagia', ' · Failed in antimagic')}</p>}
        {recent !== battle.lastCast && (battle.lastCast?.gear && spellResult
          ? <details><summary>{t('Última Conjuração · ', 'Last Cast · ')}{displayName(language, spellById.get(battle.lastCast.gear.spell)!)}</summary>{spellResult}</details>
          : battle.lastCast?.shrunk && spellResult
          ? <details><summary>{t('Última Conjuração · Reduzir', 'Last Cast · Shrink')}</summary>{spellResult}</details> : spellResult)}
        {[...new Set([battle.lastAttack?.split, ...battle.lastCast?.splits ?? []])].flatMap((id) => {
          const jelly = map.enemies.find((enemy) => enemy.id === id)
          return jelly ? [<p key={id} className="quiet" role="status">{jelly.name}{t(' se dividiu.', ' split in two.')}</p>] : []
        })}
        {battle.lastCast?.iceDamage?.map(({ target, broken, hpLost }) => <p key={target} className="quiet" role="status">
          {broken ? t('Gelo derretido', 'Ice melted') : t(`Gelo · −${hpLost} PV`, `Ice · −${hpLost} HP`)}
        </p>)}
        {battle.lastCast?.earth && battle.lastCast.damageSummary && <p className="quiet">{t('Terreno alterado', 'Terrain changed')} · {battle.lastCast.earth.cells.length}</p>}
        {battle.lastCast?.water && <p className="quiet" role="status">{battle.lastCast.water.operation === 'freeze'
          ? t('Água congelada', 'Water frozen') : battle.lastCast.water.operation === 'fill'
            ? t('Água criada', 'Water created') : t('Água removida', 'Water removed')} · {battle.lastCast.water.cells}
          {' '}{battle.lastCast.water.cells === 1 ? t('quadrado', 'square') : t('quadrados', 'squares')}
          {battle.lastCast.concentrated ? t(' · Concentração', ' · Focus')
            : (battle.lastCast.water.temporary || battle.lastCast.water.operation === 'freeze') && t(' · Até o fim da rodada', ' · Until the end of the Round')}
        </p>}
        {battle.lastCast?.slowed?.filter(({ target, kind }) => kind === 'hero' || linkedToken(map, { type: 'creature', id: target }))
          .map(({ target, kind }) => <p key={`${kind}-${target}`} className="quiet" role="status">
            {(kind === 'hero' ? heroes : map.enemies).find(({ id }) => id === target)?.name}
            {t(' · Velocidade −', ' · Speed −')}{gmFormatMovement(leagueFreezeSpeedPenalty, english)}
          </p>)}
        {battle.lastCast?.wards?.map(({ target, reduction }) => reduction && <div key={target} className="league-combat-controls">
          <p>{t('Redução de Escudo Arcano', 'Ward reduction')} · {heroes.find(({ id }) => id === target)?.name}</p>
          <DiceResults result={reduction} />
        </div>)}
        {battle.lastCast?.faded?.map((target) => <p key={target} className="quiet" role="status">
          {heroes.find(({ id }) => id === target)?.name} · {t('Desvanecer', 'Fade')}
        </p>)}
        {battle.lastCast?.depetrified?.map((target) => <p key={target} className="quiet" role="status">
          {heroes.find(({ id }) => id === target)?.name} · {t('Petrificação removida', 'Petrification ended')}
        </p>)}
        {(battle.lastRevival ?? battle.lastCast?.restored)?.some(({ hp }) => hp > 0) && <p className="quiet" role="status">
          {battle.lastRevival || battle.lastCast?.revived?.length ? t('Ressurreição', 'Revival') : t('Cura', 'Healing')} · {(battle.lastRevival ?? battle.lastCast?.restored ?? [])
          .filter(({ hp }) => hp > 0).map(({ target, hp }) => `${heroes.find(({ id }) => id === target)?.name ?? `#${target}`} +${hp} ${t('PV', 'HP')}`).join(' · ')}</p>}
        {battle.lastRecovery && <LeagueRecoveryResult receipt={battle.lastRecovery}
          name={heroes.find(({ id }) => id === battle.lastRecovery?.hero)?.name ?? `#${battle.lastRecovery.hero}`} />}
        {battle.lastRegeneration?.map((receipt) => <LeagueRecoveryResult key={receipt.hero} receipt={receipt}
          name={heroes.find(({ id }) => id === receipt.hero)?.name ?? `#${receipt.hero}`} />)}
        {battle.phase === 'defeat' && <>
          <p>{t('O grupo ressuscita em Llerirell no próximo amanhecer.', 'The party will rise in Llerirell at the next dawn.')}</p>
          <Button variant="contained" onClick={returnAtDawn}>{t('Avançar até o amanhecer', 'Advance to dawn')}</Button>
        </>}
        <LeagueExplorationEncounter roll={room?.lastEncounterRoll} history />
      </div>
  </>
}
