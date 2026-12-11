import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Backpack, BookOpen, Compass, Download, FolderArchive, Map, Plus, ScrollText, Trash2, UsersRound } from 'lucide-react'
import { canBackUpCharacter, maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { check, coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { advanceLevel, confirmAdvance } from '@vagabond/domain/advance'
import { initialProgress, recordProgress } from '@vagabond/domain/progress'
import type { LevelChoices } from '@vagabond/domain/progress'
import { applyCastToSheet, castBurn, castCures, castHarm, castHits, castResources, prepareCast, rollCast } from './spell-cast'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { statusRules } from '@vagabond/rulebook/status'
import { collectDragonTreasure } from './dragon-occupation'
import { movementRules } from './combat-movement'
import { doublesDungeonTension } from './icemark-dungeon-events'
import { applyForbiddenRelic, applyPlunder, applyWeaponSack, mediationSkill, tradeConcession } from './icemark-diplomacy'
import { applyRoomFind } from './icemark-room-search'
import { applyLockpickEffect, carriedLockpicks } from './lockpicking'
import type { FinishRoomSearch } from './RoomSearchProcedure'
import { rollPercentile } from './icemark-missions'
import { LibraryHeader } from '../sheet/LibraryHeader'
import { PlayDialog } from '../sheet/PlayDialog'
import { PlayProgress } from '../sheet/PlayProgress'
import { PlayResources } from '../sheet/PlayResources'
import { InventoryShopCatalog } from '../sheet/InventoryShop'
import { serializeSheet } from '../export/sheet'
import { readDraft } from '../sheet/draft'
import { useLanguage, useT } from '../sheet/language'
import { PlayArea } from './PlayArea'
import type { ConfirmBreather } from './BreatherProcedure'
import { CampaignStatus } from './CampaignPanels'
import { CampaignRewards } from './CampaignRewards'
import { campaignAdvanceRequirement, campaignProgress, creditRewards, outstandingRewards } from './rewards'
import type { RewardSubmission } from './rewards'
import { QuickDiceRoller } from '../sheet/QuickDiceRoller'
import type { HeroAttackActions, HeroLink, JourneyActions, SaveTactical } from './PlayArea'
import { applyAttackToBoard, applyAttackToSheet, prepareAttack, rollAttackCheck, weaponOptions } from './hero-attack'
import type { CombatEffect } from './opposition'
import { createRecruit, hireReceipt, payJoiningFee } from './recruits'
import type { AcceptRecruit } from './RecruitOffer'
import { Company, Journal, Missions, World, downloadJson, heroDownload } from './Records'
import { addHeroFile, append, copyCampaign, createCampaign, deleteCampaign, draftLink, emptyLibrary, exportCampaign, importCampaign,
  encodeLibrary, isLocalSheetLink, localSheetLink, maxSoloBytes, readLibrary, replay, storageKey, writeLibrary } from './library'
import type { CampaignRecord, Library, StoredLibrary } from './library'
import { activeMission, applyWeatherRoll, available, consecratedWeaponsFor, currentPickpocketAttempt, dragonBattleAt, dueWeather, foragedHerb, forageMissionAt, reservedForageQuantity, huntGame, inSecretRoom, isContractBattle, isDungeonMission, luckRollTarget, tunnelEventAt, weaponBlessingAt, willCompleteXry, xryMatch, xryTournamentAt } from './engine'
import { applyBleedingDue, applyPickpocketAttempt, useWoundSupply, woundSupplies } from './icemark-urban'
import type { BeginWoundCare } from './WoundCare'
import { hazardEffects, hazardSummary } from './hazards'
import type { ConfirmHazard } from './HazardProcedure'
import { checkPassed } from './checks'
import type { ConfirmPickpocket } from './PickpocketProcedure'
import { applyGatheredSupplies, applyHarvest, carriedMeat, giveMeat, isHuntingBow } from './hunting'
import { carriesSickle, changeSickle, sicklePrice } from './foraging'
import { addRuneDust, addLumberAxe, addWood, breakLumberAxe, carriedAxes, carriedWood, giveWood, lumberAxePrice } from './woodcutting'
import { fugitiveSurrenderReady, shakenInForest, woodGathered } from './engine'
import { canFight, relentlessDice } from './opposition'
import { sewerKin, sewerTollSilver } from './icemark-sewers'
import type { HarvestKind, MeatShare } from './hunting'
import type { Command, SoloState, TensionEffect } from './engine'
import { applyBreatherEffect, applyJourneyEffect, applyTensionFatigue, breatherVitals, carriedRations, isDungeonRest, journeyEffect } from './journey'
import type { BreatherReview, JourneyEffect } from './journey'
import './solo.css'

const tabs = [
  ['play', 'Jogar', 'Play', Compass], ['company', 'Companhia', 'Company', UsersRound], ['missions', 'Missões', 'Missions', ScrollText],
  ['world', 'Mundo', 'World', Map], ['journal', 'Diário', 'Journal', BookOpen],
] as const
const makeId = () => globalThis.crypto.randomUUID()

function snapshot(): StoredLibrary {
  try { return readLibrary(window.localStorage) } catch { return { data: emptyLibrary(), raw: null, issue: 'unavailable' } }
}

function characterLink(id: string, choices: Decisions, sheet = deriveCharacter(choices)): HeroLink | undefined {
  if (!choices.name.trim() || !canBackUpCharacter(sheet, choices)) return
  const { hp, maxHp, fatigue, mana, luck, currency } = currentResources(sheet, choices.tracking)
  const { speed, armor, saves } = trackedStatistics(sheet, choices.tracking)
  return { id, name: choices.name, speed, armor, level: sheet.level, hp, maxHp, fatigue, mana, luck,
    tunnelLight: !!sheet.countPerk('infravision') || sheet.gear.lines.some(({ item, carried }) => carried > 0
      && ['torch-basic', 'hooded-lantern', 'bullseye-lantern', 'lamp'].includes(item.id))
      || choices.tracking?.concentration?.includes('light'),
    breather: breatherVitals(choices, sheet), rations: carriedRations(choices, sheet), lockpicks: carriedLockpicks(sheet),
    rewardReceipts: choices.tracking?.soloReceipts, combatReceipts: choices.tracking?.soloCombatReceipts, usesDestiny: choices.progress?.method === 'destiny',
    currency, weapons: weaponOptions(sheet),
    casting: sheet.spells.length || sheet.heroClass?.id === 'wizard' && sheet.level >= 10
      ? { sheet, resources: castResources(sheet, choices), focus: choices.tracking?.concentration?.[0] } : undefined, meat: carriedMeat(sheet), wood: carriedWood(sheet), lumberAxe: carriedAxes(sheet) > 0, sickle: carriesSickle(sheet),
    mightTest: check(sheet.attributes.might, false),
    small: sheet.ancestry?.size === 'Pequeno', skirmisher: !!sheet.countPerk('skirmisher'),
    treadsLightly: !!sheet.countPerk('treads-lightly'), climb: sheet.modes.some(({ name }) => name === 'Escalada'),
    swim: sheet.modes.some(({ name }) => name === 'Natação'), rushBlockedByLoad: sheet.gear.rushBlockedByLoad,
    ignoresFatigueForRush: sheet.features.some(({ id }) => id === 'wrath'),
    steadyAim: !!sheet.countPerk('steady-aim'), naturalHazardFavor: !!sheet.countPerk('wander-the-wooded'), poisonSaveFavor: !!sheet.countPerk('mithridatism'),
    restrained: !!sheet.gear.restrained || !!choices.tracking?.conditions?.some(condition => condition.id === 'restrained'),
    detect: sheet.skillList.find(skill => skill.id === 'detect')?.difficulty,
    survival: sheet.skillList.find(skill => skill.id === 'survival')?.difficulty,
    survivalTrained: sheet.skillList.find(skill => skill.id === 'survival')?.trained,
    influence: sheet.skillList.find(skill => skill.id === 'influence')?.difficulty,
    leadership: sheet.skillList.find(skill => skill.id === 'leadership')?.difficulty,
    sneak: sheet.skillList.find(skill => skill.id === 'sneak')?.difficulty,
    finesse: sheet.skillList.find(skill => skill.id === 'finesse')?.difficulty,
    medicine: sheet.skillList.find(skill => skill.id === 'medicine')?.difficulty,
    woundSupplies: { bandage: woundSupplies(sheet, 'bandage').length, leaf: woundSupplies(sheet, 'leaf').length },
    ancestry: choices.ancestry, heroClass: choices.heroClass,
    saves: {
      fortitude: saves.find(save => save.id === 'endure')?.difficulty ?? null,
      reflex: saves.find(save => save.id === 'reflex')?.difficulty ?? null,
      will: saves.find(save => save.id === 'will')?.difficulty ?? null,
    },
    conditionIds: choices.tracking?.conditions?.map(({ id }) => id),
    conditions: choices.tracking?.conditions?.map(({ id }) => [statusRules[id].pt.name, statusRules[id].en.name]) }
}

function applyCombatEffect(choices: Decisions, effect: CombatEffect): Decisions | undefined {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(effect.key)) return choices
  const { hp, maxHp, luck } = currentResources(deriveCharacter(choices), tracking)
  if (hp !== effect.hp || (luck ?? 0) !== effect.luck || maxHp === null) return
  const nextHp = Math.min(maxHp, effect.nextHp)
  const focus = effect.loseFocus && tracking?.concentration?.length
  const sickened = effect.sickened && !tracking?.conditions?.some(condition => condition.id === 'sickened')
  const fire = effect.burning && 'Cd4 · ' + effect.burning
  const burning = fire && !tracking?.conditions?.some(condition => condition.id === 'burning' && condition.note === fire)
  const newConditions = effect.conditions?.filter(condition => !tracking?.conditions?.some(current => current.id === condition.id && current.note === condition.note)) ?? []
  const wound = 'Ferimento sangrando / Bleeding wound'
  const newWound = effect.wound && !tracking?.modifiers?.some(modifier => modifier.kind === 'note' && modifier.note === wound)
  if (nextHp === hp && effect.nextLuck === (luck ?? 0) && !focus && !sickened && !burning && !newConditions.length && !newWound) return choices
  return { ...choices, tracking: { ...tracking, hp: nextHp, luck: effect.nextLuck,
    ...(focus && { concentration: [], concentrationDeliveries: undefined }),
    ...(newWound && { modifiers: [...tracking?.modifiers ?? [], { kind: 'note', amount: 0, note: wound }] }),
    ...(sickened || burning || newConditions.length ? { conditions: [...tracking?.conditions ?? [], ...newConditions,
      ...(sickened ? [{ id: 'sickened' as const, note: '' }] : []),
      ...(burning ? [{ id: 'burning' as const, note: fire }] : [])] } : {}),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), effect.key].slice(-4096) } }
}

function companyChoices(data: Library, id: string, draft: Decisions) {
  if (isLocalSheetLink(id)) return id === localSheetLink(draft.name, draft.ancestry, draft.heroClass) || id === draftLink ? draft : undefined
  const file = data.heroes.find(hero => hero.id === id)
  const parsed = file && readCharacterBackup(file.content)
  return parsed && 'backup' in parsed ? parsed.backup.state : undefined
}

function reviewJourney(state: SoloState, data: Library, draft: Decisions, lodging: boolean, share: boolean, firstMeal?: string) {
  const members: { choices: Decisions; effect: JourneyEffect; spare: number }[] = []
  for (const id of state.party) {
    const choices = companyChoices(data, id, draft)
    if (!choices) return
    const effect = journeyEffect(state, choices, id, lodging)
    const procedure = state.pending?.id
    const spare = share && !lodging && (procedure === 'rest' || procedure === 'tunnelCamp' || isDungeonRest(procedure)) && effect.result !== 'fallen'
      ? carriedRations(choices) - Number(effect.food === 'ration') : 0
    members.push({ choices, effect, spare })
  }
  const recipients = members.filter(member => member.effect.result === 'hungry')
    .sort((left, right) => Number(right.effect.hero === firstMeal) - Number(left.effect.hero === firstMeal))
  for (const member of recipients) {
    const donor = members.find(candidate => candidate.spare > 0 && candidate.effect.hero !== member.effect.hero)
    if (!donor) break
    donor.spare--
    member.effect = journeyEffect(state, member.choices, member.effect.hero, false, donor.effect.hero)
  }
  return members.map(member => member.effect)
}

function readLocalHero() {
  const choices = readDraft()
  return characterLink(localSheetLink(choices.name, choices.ancestry, choices.heroClass), choices)
}

function hasRecruitPayment(data: Library, offer: string, draft = readDraft()) {
  const key = hireReceipt(offer)
  return draft.tracking?.soloReceipts?.includes(key) || data.heroes.some(file => {
    const parsed = readCharacterBackup(file.content)
    return 'backup' in parsed && parsed.backup.state.tracking?.soloReceipts?.includes(key)
  })
}

export default function SoloWorkspace({ renderSheet, localSheet }: {
  renderSheet: (state: Decisions, change?: (patch: Partial<Decisions>) => void) => ReactNode
  localSheet?: { state: Decisions; change: (patch: Partial<Decisions>) => void; xp: (xp: number) => void; advance: (level: number, choices: LevelChoices) => void
    saveLinkedDraft: (previous: Decisions, updated: Decisions) => boolean }
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const workspace = useRef<HTMLElement>(null)
  const [inspected, setInspected] = useState<string>()
  const [marketOpen, setMarketOpen] = useState(false)
  const [rewardOpen, setRewardOpen] = useState(false)
  const [resting, setResting] = useState(false)
  const inspectHero = (id: string, context?: 'rest') => {
    setResting(context === 'rest')
    setInspected(id)
  }
  const [stored, setStored] = useState(snapshot)
  const [storedLocal, setLocal] = useState(readLocalHero)
  const localState = localSheet?.state
  const local = useMemo(() => localState
    ? characterLink(localSheetLink(localState.name, localState.ancestry, localState.heroClass), localState)
    : storedLocal, [localState, storedLocal])
  const [tab, setTab] = useState<typeof tabs[number][0]>('play')
  const [name, setName] = useState('')
  const [icemarkReputation, setIcemarkReputation] = useState(false)
  const [deleting, setDeleting] = useState<string>()
  const [routeRequest, setRouteRequest] = useState<{ campaign: string; destination: string }>()
  const [warning, setWarning] = useState('')
  const bleedingInFlight = useRef<string | undefined>(undefined)
  const tensionInFlight = useRef<string | undefined>(undefined)
  const weatherInFlight = useRef<CampaignRecord | undefined>(undefined)
  const luckInFlight = useRef(false)
  const library = stored.data
  const campaign = library.campaigns.find(entry => entry.id === library.active)
  const state = useMemo(() => campaign && replay(campaign.commands, campaign.icemarkReputation), [campaign])
  const toDelete = library.campaigns.find(entry => entry.id === deleting)
  const heroes = useMemo(() => [
    ...(local ? [local] : []),
    ...library.heroes.flatMap(hero => {
      const validation = readCharacterBackup(hero.content)
      if (!('backup' in validation)) return []
      const link = characterLink(hero.id, validation.backup.state, validation.backup.character)
      return link ? [link] : []
    }),
  ], [library.heroes, local])

  useEffect(() => {
    const masthead = document.querySelector('.masthead')
    const root = workspace.current
    if (!masthead || !root) return
    const resize = new ResizeObserver(() => root.style.setProperty('--solo-masthead', masthead.getBoundingClientRect().height + 'px'))
    resize.observe(masthead)
    return () => resize.disconnect()
  }, [])

  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setStored(snapshot())
    }
    const refresh = () => setLocal(readLocalHero())
    window.addEventListener('storage', changed)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const transact = async (change: (data: Library) => Library | undefined, invalid?: string, readCurrent = false) => {
    const run = () => {
      const base = readCurrent ? snapshot() : stored
      const next = change(base.data)
      if (!next) return { invalid: true } as const
      return { result: writeLibrary(window.localStorage, base, next) } as const
    }
    try {
      const output = navigator.locks ? await navigator.locks.request(storageKey, run) : run()
      if (output.invalid) {
        setWarning(invalid ?? t('Esta ação não está disponível agora.', 'This action is unavailable now.'))
        return false
      }
      if (!output.result) {
        setStored(snapshot())
        setWarning(t('A alteração não foi salva. Confira o espaço ou recarregue a campanha e tente novamente.',
          'The change was not saved. Check storage or reload the campaign and try again.'))
        return false
      }
      setStored(output.result)
      setWarning('')
      return true
    } catch {
      setWarning(t('Não foi possível salvar neste navegador.', 'Unable to save in this browser.'))
      return false
    }
  }

  const replace = (data: Library, next: CampaignRecord, active = data.active) =>
    ({ ...data, active, campaigns: data.campaigns.map(entry => entry.id === next.id ? next : entry) })

  useEffect(() => {
    if (!campaign || !state || state.pending && state.pending.id !== 'countdown' || !dueWeather(state) || weatherInFlight.current === campaign) return
    weatherInFlight.current = campaign
    void transact(data => {
      const current = data.campaigns.find(entry => entry.id === data.active)
      if (current?.id !== campaign.id || current.commands.length !== campaign.commands.length) return
      let next = replay(current.commands, current.icemarkReputation)
      if (next.pending && next.pending.id !== 'countdown') return
      const faces: number[] = []
      let effect = dueWeather(next)
      while (effect && faces.length < 512) {
        const face = (!faces.length ? next.pending?.face : undefined)
          ?? rollQuickDice([{ sides: effect.sides, count: 1 }]).groups[0]!.dice[0]![0]!
        const result = applyWeatherRoll(next, face)
        if (!result) return
        faces.push(face)
        next = { ...next, weather: result.weather }
        effect = dueWeather(next)
      }
      if (!faces.length) return
      const updated = append(current, { type: 'weatherRolls', faces })
      return updated && replace(data, updated)
    }, undefined, true).finally(() => {
      if (weatherInFlight.current === campaign) weatherInFlight.current = undefined
    })
  }, [campaign, state])

  const resolveLuckReroll = async (die?: number, actor?: string) => {
    if (!campaign || !state?.pending) return false
    const pending = state.pending.luckReroll
    const key = pending?.key ?? 'fluke-' + makeId()
    const target = luckRollTarget(state, pending ? pending.die : die, pending ? pending.actor : actor)
    if (!target) return false
    if (!pending) {
      const prepared = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const choices = companyChoices(data, target.hero, readDraft())
        if (!choices || (currentResources(deriveCharacter(choices), choices.tracking).luck ?? 0) < 1) return
        const face = rollQuickDice([{ sides: target.sides, count: 1 }]).groups[0]!.dice[0]![0]!
        const next = append(current, { type: 'luckRoll', key, face, die, actor })
        return next && replace(data, next)
      }, undefined, true)
      if (!prepared) return false
    }
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      const next = current && append(current, { type: 'luckApply', key })
      if (!next) return
      const draft = readDraft()
      const choices = companyChoices(data, target.hero, draft)
      if (!choices) return
      const { hp, luck } = currentResources(deriveCharacter(choices), choices.tracking)
      const updated = hp !== null && applyCombatEffect(choices, { key, hero: target.hero, hp, nextHp: hp, luck: luck ?? 0, nextLuck: (luck ?? 0) - 1 })
      if (!updated || updated !== choices && (luck ?? 0) < 1) return
      const campaignUpdate = replace(data, next)
      if (updated === choices) return campaignUpdate
      if (isLocalSheetLink(target.hero)) {
        encodeLibrary(campaignUpdate)
        return localSheet?.saveLinkedDraft(draft, updated) ? campaignUpdate : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...campaignUpdate, heroes: data.heroes.map(file => file.id === target.hero ? { ...file, content } : file) }
    }, t('A rolagem foi guardada. Confira a Sorte da ficha e tente concluir o registro.',
      'The roll was saved. Check the sheet’s Luck and try finishing the record again.'), true)
  }

  const rerollLuck = async (die?: number, actor?: string) => {
    if (luckInFlight.current) return false
    luckInFlight.current = true
    try { return await resolveLuckReroll(die, actor) } finally { luckInFlight.current = false }
  }

  const journeyPreview = (lodging: boolean, share: boolean, firstMeal?: string) => state?.pending?.journeyReview?.effects
    ?? (state?.pending?.managedJourney ? reviewJourney(state, library, localState ?? readDraft(), lodging, share, firstMeal) : undefined)

  const finishJourneyReview = (key: string, invalid: string) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const journey = resumed.pending?.journeyReview
      const breather = resumed.pending?.breatherReview
      const review = journey ?? breather
      if (review?.key !== key) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      let updatedDraft = draft
      const contents = new globalThis.Map<string, string>()
      const affected = journey ? journey.effects.map(effect => effect.hero)
        : [...new Set(breather!.effects.flatMap(({ hero, rationFrom }) => [hero, rationFrom]))]
      for (const hero of affected) {
        const choices = companyChoices(data, hero, draft)
        if (!choices) return
        const updated = journey ? applyJourneyEffect(resumed, choices, journey.effects.find(effect => effect.hero === hero)!, journey)
          : applyBreatherEffect(choices, hero, breather!)
        if (!updated) return
        if (updated === choices) continue
        if (choices === draft) updatedDraft = updated
        else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          contents.set(hero, content)
        }
      }
      const updatedCampaign = { ...replace(data, next), heroes: data.heroes.map(file => {
        const content = contents.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      encodeLibrary(updatedCampaign)
      if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
      return updatedCampaign
    }, invalid, true)
  }

  const confirmJourney: JourneyActions['confirmJourney'] = async (lodging, share, firstMeal, inn) => {
    if (!campaign || !state?.pending?.managedJourney) return false
    const invalid = t('Não foi possível aplicar os efeitos. Confira as fichas vinculadas antes de retomar.',
      'The effects could not be applied. Check the linked sheets before resuming.')
    const key = state.pending.journeyReview?.key ?? 'camp-' + makeId()
    if (!state.pending.journeyReview) {
      const reviewed = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id)
        if (data.active !== campaign.id || !current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const effects = reviewJourney(state, data, readDraft(), lodging, share, firstMeal)
        if (!effects) return
        if (inn) {
          const payer = companyChoices(data, inn.payer, readDraft())
          if (!payer || currentResources(deriveCharacter(payer), payer.tracking).currency < inn.total) return
        }
        const next = append(current, { type: 'journeyReview', review: { key, lodging: lodging ? true : undefined, inn, effects } })
        return next && replace(data, next)
      }, invalid, true)
      if (!reviewed) return false
    }
    return finishJourneyReview(key, invalid)
  }

  const confirmBreather: ConfirmBreather = async (selection, water) => {
    if (!campaign || state?.pending?.id !== 'breather') return false
    const saved = state.pending.breatherReview
    const key = saved?.key ?? 'breather-' + makeId()
    const invalid = t('A Pausa ficou pendente. Confira a água, as rações e as fichas de quem participa.',
      'The Breather is pending. Check water, rations, and the participating sheets.')
    if (!saved) {
      if (!water || !selection.length) return false
      const prepared = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const draft = readDraft()
        const effects: BreatherReview['effects'] = []
        for (const choice of selection) {
          const sheet = companyChoices(data, choice.hero, draft)
          const vitals = sheet && breatherVitals(sheet)
          if (!vitals) return
          effects.push({ ...choice, ...vitals })
        }
        const review: BreatherReview = { key, water: true, effects }
        for (const hero of new Set(effects.flatMap(({ hero, rationFrom }) => [hero, rationFrom]))) {
          const sheet = companyChoices(data, hero, draft)
          if (!sheet || !applyBreatherEffect(sheet, hero, review)) return
        }
        const next = append(current, { type: 'breatherReview', review })
        return next && replace(data, next)
      }, invalid, true)
      if (!prepared) return false
    }
    return finishJourneyReview(key, invalid)
  }

  const confirmHarvest = async (hero: string, kind: HarvestKind, quantity?: number) => {
    if (!campaign || state?.pending?.id !== 'hunt') return false
    const saved = state.pending.harvest
    const key = saved?.key ?? 'hunt-' + makeId()
    const invalid = t('A coleta não foi salva. Escolha um integrante com espaço na carga.',
      'The harvest was not saved. Choose a company member with space in their load.')
    const update = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const game = huntGame(resumed.pending)
      if (!game) return
      if (!resumed.pending?.harvest && JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const harvest = resumed.pending?.harvest ?? { key, hero, kind, quantity }
      if (harvest.key !== key) return
      const draft = readDraft()
      const choices = companyChoices(data, harvest.hero, draft)
      const updated = choices && applyHarvest(choices, game, harvest)
      const reviewed = resumed.pending?.harvest ? current : append(current, { type: 'huntHarvest', harvest })
      const next = reviewed && append(reviewed, { type: 'confirm' })
      if (!choices || !updated || !reviewed || !next) return
      return { reviewed, next, draft, choices, updated, recipient: harvest.hero }
    }
    const local = isLocalSheetLink(saved?.hero ?? hero)
    if (local && !saved) {
      const reviewed = await transact(data => {
        const planned = update(data)
        return planned && replace(data, planned.reviewed)
      }, invalid, true)
      if (!reviewed) return false
    }
    return transact(data => {
      const planned = update(data)
      if (!planned) return
      const { next, draft, choices, updated, recipient } = planned
      const updatedCampaign = replace(data, next)
      if (local) {
        encodeLibrary(updatedCampaign)
        if (updated !== choices && !localSheet?.saveLinkedDraft(draft, updated)) return
        return updatedCampaign
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === recipient ? { ...file, content } : file) }
    }, invalid, true)
  }

  const confirmMeat = async (shares: MeatShare[]) => {
    const kind = state && activeMission(state)?.kind
    if (!campaign || state?.pending?.id !== 'success' || kind !== 'provisions' && kind !== 'wood') return false
    const saved = state.pending.meatDelivery
    const delivery = saved ?? { key: 'meat-' + makeId(), shares }
    const locals = delivery.shares.filter(share => isLocalSheetLink(share.hero))
    if (locals.length > 1) return false
    const invalid = kind === 'wood' ? t('Confira as 20 peças de madeira na carga antes de entregar.',
      'Check for 20 carried pieces of wood before delivery.') : t('Confira as quantidades na carga e conclua a entrega de 20 peças de carne.',
      'Check the quantities in the company’s load and complete the delivery of 20 pieces of meat.')
    const prepare = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current) return
      const pending = replay(current.commands, current.icemarkReputation).pending
      if (pending?.meatDelivery ? pending.meatDelivery.key !== delivery.key
        : JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const reviewed = pending?.meatDelivery ? current : append(current, { type: kind === 'wood' ? 'woodDelivery' : 'meatDelivery', delivery })
      const next = reviewed && append(reviewed, { type: 'confirm', sessionXp: true, rewardId: current.icemarkReputation ? delivery.key : undefined })
      if (!reviewed || !next) return
      const draft = readDraft()
      let updatedDraft = draft
      const files = new globalThis.Map<string, string>()
      for (const share of delivery.shares) {
        const choices = companyChoices(data, share.hero, draft)
        const updated = choices && currentResources(deriveCharacter(choices), choices.tracking).hp !== 0
          && (kind === 'wood' ? giveWood : giveMeat)(choices, share.quantity, delivery.key)
        if (!choices || !updated) return
        if (isLocalSheetLink(share.hero)) updatedDraft = updated
        else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          files.set(share.hero, content)
        }
      }
      return { reviewed, next, draft, updatedDraft, files }
    }
    if (locals.length && !saved) {
      const logged = await transact(data => {
        const plan = prepare(data)
        return plan && replace(data, plan.reviewed)
      }, invalid, true)
      if (!logged) return false
    }
    return transact(data => {
      const plan = prepare(data)
      if (!plan) return
      const updated = { ...replace(data, plan.next), heroes: data.heroes.map(file => {
        const content = plan.files.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      encodeLibrary(updated)
      if (plan.updatedDraft !== plan.draft && !localSheet?.saveLinkedDraft(plan.draft, plan.updatedDraft)) return
      return updated
    }, invalid, true)
  }

  const confirmHazard: ConfirmHazard = async (survive) => {
    if (!campaign || !state?.pending?.hazard) return false
    const invalid = t('Confira as fichas vinculadas antes de aplicar os efeitos do perigo.', 'Check the linked sheets before applying the hazard’s effects.')
    const saved = state.pending.hazard.review
    const key = saved?.key ?? 'hazard-' + makeId()
    const reviewed = await transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const hazard = replay(current.commands, current.icemarkReputation).pending?.hazard
      if (!hazard) return
      const draft = readDraft()
      const luck: NonNullable<Extract<Command, { type: 'hazardReview' }>['luck']> = []
      for (const [index, actor] of hazardSummary(hazard).entries()) {
        if (!actor.harm && !actor.sickened) continue
        const choices = companyChoices(data, actor.hero, draft)
        if (!choices) return
        if (choices.tracking?.soloCombatReceipts?.includes(key + '-' + index)) continue
        const resources = currentResources(deriveCharacter(choices), choices.tracking)
        if (resources.hp !== actor.hp) return
        const value = resources.luck ?? 0
        if (value !== actor.luck) luck.push({ hero: actor.hero, value })
      }
      if (saved && !luck.length) return data
      const next = append(current, { type: 'hazardReview', key, survive, ...(luck.length && { luck }) })
      return next && replace(data, next)
    }, invalid, true)
    if (!reviewed) return false
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const hazard = resumed.pending?.hazard
      if (!hazard || hazard.review?.key !== key) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      let updatedDraft = draft
      const contents = new globalThis.Map<string, string>()
      for (const effect of hazardEffects(hazard)) {
        const choices = companyChoices(data, effect.hero, draft)
        const updated = choices && applyCombatEffect(choices, effect)
        if (!updated) return
        if (updated === choices) continue
        if (choices === draft) updatedDraft = updated
        else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          contents.set(effect.hero, content)
        }
      }
      const updatedCampaign = { ...replace(data, next), heroes: data.heroes.map(file => {
        const content = contents.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      encodeLibrary(updatedCampaign)
      if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
      return updatedCampaign
    }, invalid, true)
  }

  const confirmPickpocket: ConfirmPickpocket = async (bribe = false) => {
    if (!campaign || state?.pending?.id !== 'pickpocket' || !state.pending.target) return false
    const recipient = state.pending.target
    const saved = state.pending.pickpocketing?.review
    const key = saved?.key ?? 'plaza-' + makeId()
    const invalid = t('O furto não foi registrado. Confira a ficha e tente concluir com a mesma rolagem.',
      'Pickpocketing was not recorded. Check the sheet and try to finish with the same roll.')
    const prepare = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const attempt = currentPickpocketAttempt(resumed)
      const review = resumed.pending?.pickpocketing?.review
      if (!attempt || resumed.pending?.target !== recipient || (review ? review.key !== key
        : JSON.stringify(current.commands) !== JSON.stringify(campaign.commands))) return
      const draft = readDraft()
      const choices = companyChoices(data, recipient, draft)
      const payment = review?.bribe ?? (!review && bribe ? true : undefined)
      const updated = choices && applyPickpocketAttempt(choices, { ...attempt, bribe: payment }, key, resumed.pending?.sourceWorld)
      if (!choices || !updated) return
      const resources = currentResources(deriveCharacter(updated), updated.tracking)
      const fatigue = review?.fatigue ?? (resources.fatigue > (choices.tracking?.fatigue ?? 0) ? true : undefined)
      const reviewed = review ? current : append(current, { type: 'pickpocketReview', review: { key, bribe: payment, fatigue } })
      if (!reviewed) return
      const next = append(reviewed, { type: 'pickpocketApply', key, fallen: resources.hp === 0 ? true : undefined, fatigue })
      return next && { reviewed, next, updated, choices, draft }
    }
    const local = isLocalSheetLink(recipient)
    if (local && !saved) {
      const reviewed = await transact(data => {
        const plan = prepare(data)
        return plan && replace(data, plan.reviewed)
      }, invalid, true)
      if (!reviewed) return false
    }
    return transact(data => {
      const plan = prepare(data)
      if (!plan) return
      const next = replace(data, plan.next)
      if (local) {
        encodeLibrary(next)
        if (plan.updated !== plan.choices && !localSheet?.saveLinkedDraft(plan.draft, plan.updated)) return
        return next
      }
      const content = serializeSheet(plan.updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...next, heroes: next.heroes.map(file => file.id === recipient ? { ...file, content } : file) }
    }, invalid, true)
  }

  const bleedingKey = state?.bleedingDue?.[0]?.key
  const settleBleeding = async () => {
    if (!campaign || !bleedingKey || bleedingInFlight.current === bleedingKey) return
    bleedingInFlight.current = bleedingKey
    try {
      await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id)
        if (data.active !== campaign.id || !current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const due = resumed.bleedingDue?.[0]
        if (!due || due.key !== bleedingKey) return
        const draft = readDraft()
        const choices = companyChoices(data, due.hero, draft)
        const effect = choices && applyBleedingDue(choices, due)
        if (!effect) return
        const saved = append(current, { type: 'bleedingApply', key: due.key, hpLost: effect.lost, fallen: effect.after === 0 ? true : undefined })
        if (!saved) return
        const next = replace(data, saved)
        if (isLocalSheetLink(due.hero)) {
          encodeLibrary(next)
          if (effect.choices !== choices && !localSheet?.saveLinkedDraft(draft, effect.choices)) return
          return next
        }
        const content = serializeSheet(effect.choices, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...next, heroes: next.heroes.map(file => file.id === due.hero ? { ...file, content } : file) }
      }, t('Confira a ficha vinculada para registrar os PV perdidos por Sangramento.',
        'Check the linked sheet to record HP lost to Bleeding.'), true)
    } finally { bleedingInFlight.current = undefined }
  }
  useEffect(() => {
    if (bleedingKey) void settleBleeding()
  }, [campaign?.id, bleedingKey])

  const tensionKey = state?.pending?.tensionWear?.key
  const settleTension = async () => {
    if (!campaign || !tensionKey || tensionInFlight.current === tensionKey) return
    tensionInFlight.current = tensionKey
    const invalid = t('Confira as fichas vinculadas para registrar a Fadiga da companhia.', 'Check the linked sheets to record the company’s Fatigue.')
    const campaignFor = (data: Library) => data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
    try {
      if (!state?.pending?.tensionWear?.effects) {
        const reviewed = await transact(data => {
          const current = campaignFor(data)
          if (!current) return
          const resumed = replay(current.commands, current.icemarkReputation)
          if (resumed.pending?.tensionWear?.key !== tensionKey) return
          const draft = readDraft()
          const effects: TensionEffect[] = []
          for (const hero of resumed.party) {
            const choices = companyChoices(data, hero, draft)
            if (!choices) return
            const { hp, fatigue } = currentResources(deriveCharacter(choices), choices.tracking)
            if (hp) effects.push({ hero, fatigue })
          }
          const prepared = append(current, { type: 'tensionReview', key: tensionKey, effects })
          return prepared && replace(data, prepared)
        }, invalid, true)
        if (!reviewed) return
      }
      await transact(data => {
        const current = campaignFor(data)
        if (!current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const wear = resumed.pending?.tensionWear
        if (!wear?.effects || wear.key !== tensionKey) return
        const next = append(current, { type: 'tensionApply', key: wear.key })
        if (!next) return
        const draft = readDraft()
        let updatedDraft = draft
        const contents = new globalThis.Map<string, string>()
        for (const effect of wear.effects) {
          const choices = companyChoices(data, effect.hero, updatedDraft)
          const updated = choices && applyTensionFatigue(choices, effect, wear.key)
          if (!updated) return
          if (updated === choices) continue
          if (isLocalSheetLink(effect.hero)) updatedDraft = updated
          else {
            const content = serializeSheet(updated, english)
            if (!('backup' in readCharacterBackup(content))) return
            contents.set(effect.hero, content)
          }
        }
        const updatedCampaign = { ...replace(data, next), heroes: data.heroes.map(file => {
          const content = contents.get(file.id)
          return content === undefined ? file : { ...file, content }
        }) }
        encodeLibrary(updatedCampaign)
        if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
        return updatedCampaign
      }, invalid, true)
    } finally { if (tensionInFlight.current === tensionKey) tensionInFlight.current = undefined }
  }
  useEffect(() => {
    if (tensionKey) void settleTension()
  }, [campaign?.id, tensionKey])

  const finishRoomSearch: FinishRoomSearch = async (carrier, note) => {
    if (!campaign || state?.pending?.id !== 'roomSearch') return false
    const saved = state.pending.roomSearch?.review
    const key = saved?.key ?? 'search-' + makeId()
    const invalid = t('Confira a ficha de quem vai recolher o achado e tente concluir o registro.',
      'Check the receiving sheet and try finishing the record again.')
    const prepare = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const review = resumed.pending?.roomSearch?.review
      if (review ? review.key !== key : JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      return review ? current : append(current, { type: 'roomSearchReview', review: { key, carrier, note } })
    }
    const recipient = saved?.carrier ?? carrier
    if (!saved && recipient && isLocalSheetLink(recipient)) {
      const prepared = await transact(data => {
        const reviewed = prepare(data)
        if (!reviewed) return
        const resumed = replay(reviewed.commands, reviewed.icemarkReputation)
        const search = resumed.pending?.roomSearch
        const choices = companyChoices(data, recipient, readDraft())
        if (!choices || !search?.dice || !applyRoomFind(choices, search.dice, search.quantity, key, english, inSecretRoom(resumed))) return
        return replace(data, reviewed)
      }, invalid, true)
      if (!prepared) return false
    }
    return transact(data => {
      const reviewed = prepare(data)
      if (!reviewed) return
      const resumed = replay(reviewed.commands, reviewed.icemarkReputation)
      const search = resumed.pending?.roomSearch
      const next = append(reviewed, { type: 'confirm' })
      if (!next || !search?.review) return
      const updatedCampaign = replace(data, next)
      const id = search.review.carrier
      if (!id) return updatedCampaign
      const draft = readDraft()
      const choices = companyChoices(data, id, draft)
      const updated = choices && search.dice && applyRoomFind(choices, search.dice, search.quantity, key, english, inSecretRoom(resumed))
      if (!updated) return
      if (isLocalSheetLink(id)) {
        encodeLibrary(updatedCampaign)
        return updated === choices || localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === id ? { ...file, content } : file) }
    }, invalid, true)
  }

  const confirmWoundCare = () => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const treatment = resumed.pending?.treatment ?? resumed.pending?.childAid
      if (!treatment && !resumed.pending?.childWithoutAid) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const updatedCampaign = replace(data, next)
      if (!treatment || resumed.pending?.id === 'treatBleeding' && resumed.pending.check && !checkPassed(resumed.pending.check)) return updatedCampaign
      const draft = readDraft()
      const choices = companyChoices(data, treatment.healer, draft)
      const critical = !!resumed.pending?.childAid && resumed.pending.check?.d20 === 20
      const updated = choices && useWoundSupply(choices, treatment, critical)
      if (!updated) return
      if (isLocalSheetLink(treatment.healer)) {
        encodeLibrary(updatedCampaign)
        if (updated !== choices && !localSheet?.saveLinkedDraft(draft, updated)) return
        return updatedCampaign
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: updatedCampaign.heroes.map(file => file.id === treatment.healer ? { ...file, content } : file) }
    }, t('Confira se o insumo está na carga de quem vai tratar.', 'Check that the healer carries the treatment supply.'), true)
  }
  const confirmLockpick = () => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const { pending } = replay(current.commands, current.icemarkReputation)
      const attempt = pending?.lockpick
      const roll = pending?.check
      if (!attempt || !roll?.actor) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      const choices = companyChoices(data, roll.actor, draft)
      const updated = choices && applyLockpickEffect(choices, roll, attempt.key, attempt.spare)
      if (!updated) return
      const updatedCampaign = replace(data, next)
      if (updated === choices) return updatedCampaign
      if (isLocalSheetLink(roll.actor)) {
        encodeLibrary(updatedCampaign)
        return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === roll.actor ? { ...file, content } : file) }
    }, t('Confira a gazua na carga da ficha vinculada e tente concluir o registro.', 'Check the lockpick in the linked sheet’s load and try finishing the record.'), true)
  }

  const confirmForage = async () => {
    if (!campaign || state?.pending?.id !== 'forage') return false
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const pending = resumed.pending
      const harvest = pending?.harvest
      if (!harvest?.quantity || harvest.kind === 'meat') return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      const choices = companyChoices(data, harvest.hero, draft)
      if (!choices) return
      const herb = foragedHerb(resumed)
      const mission = forageMissionAt(resumed)
      const amount = herb && mission ? (harvest.quantity - reservedForageQuantity(mission, herb, harvest.quantity)) * 5 : harvest.quantity
      const alreadyGathered = choices.tracking?.soloCombatReceipts?.includes(harvest.key)
      const supplied = amount ? applyGatheredSupplies(choices, harvest.kind, amount, harvest.key) : choices
      let updated = supplied
      if (!alreadyGathered && supplied && harvest.dust !== undefined && pending?.faces) {
        const dust = addRuneDust(supplied, pending.faces, harvest.dust)
        updated = dust && (amount ? dust : { ...dust, tracking: { ...dust.tracking,
          soloCombatReceipts: [...dust.tracking?.soloCombatReceipts ?? [], harvest.key].slice(-4096) } })
      }
      if (updated && pending?.check?.d20 === 20) {
        const { hp, luck } = currentResources(deriveCharacter(updated), updated.tracking)
        if (hp != null && luck != null) updated = applyCombatEffect(updated, { key: 'luck-' + harvest.key, hero: harvest.hero,
          hp, nextHp: hp, luck, nextLuck: luck + 1 })
      }
      if (!updated) return
      const written = replace(data, next)
      if (updated === choices) return written
      if (isLocalSheetLink(harvest.hero)) {
        encodeLibrary(written)
        return localSheet?.saveLinkedDraft(draft, updated) ? written : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...written, heroes: data.heroes.map(file => file.id === harvest.hero ? { ...file, content } : file) }
    }, t('Confira o espaço na carga antes de registrar a coleta.', 'Check the room in the forager’s load before recording the find.'), true)
  }

  const buyGatheringTool = (hero: string, type: 'woodAxe' | 'forageSickle') => {
    if (!campaign) return Promise.resolve(false)
    const axe = type === 'woodAxe'
    const key = (axe ? 'wood-axe-' : 'sickle-') + campaign.id.slice(0, 36) + '-' + campaign.commands.length
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const next = append(current, { type, key, hero })
      const draft = readDraft()
      const choices = companyChoices(data, hero, draft)
      if (!choices || !next) return
      const updatedCampaign = replace(data, next)
      if (choices.tracking?.soloCombatReceipts?.includes(key)) return updatedCampaign
      const { hp, currency } = currentResources(deriveCharacter(choices), choices.tracking)
      const price = (axe ? lumberAxePrice : sicklePrice) * coin.silver
      if (!hp || currency < price) return
      const equipped = axe ? addLumberAxe(choices) : changeSickle(choices, true, english)
      if (!equipped) return
      const updated = { ...equipped, tracking: { ...equipped.tracking, currency: currency - price,
        soloCombatReceipts: [...equipped.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
      if (isLocalSheetLink(hero)) {
        encodeLibrary(updatedCampaign)
        return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === hero ? { ...file, content } : file) }
    }, t('Confira as 20 pratas e o espaço na carga do comprador.', 'Check that the buyer has 20 silver and room in their load.'), true)
  }

  const confirmWoodcut = async (record?: Extract<Command, { type: 'woodReview' }>) => {
    if (!campaign || state?.pending?.id !== 'woodcut') return false
    const key = state.pending.wood?.key ?? record?.key
    if (!key) return false
    const invalid = t('Confira as fichas vinculadas e o espaço na carga antes de registrar o corte.',
      'Check the linked sheets and available load before recording the cutting.')
    if (!state.pending.wood?.key) {
      const logged = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || !record || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const next = append(current, record)
        return next && replace(data, next)
      }, invalid, true)
      if (!logged) return false
    }
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const p = resumed.pending
      const actor = p?.check?.actor
      if (p?.id !== 'woodcut' || p.wood?.key !== key || !actor) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      let updatedDraft = draft
      const files = new globalThis.Map<string, string>()
      const saves = p.wood.saves ?? []
      const hive = p.face === 3 && saves.some(roll => !checkPassed(roll))
      const fatigueAdded = p.face === 5 ? 3 : hive ? 2 : 0
      const quantity = woodGathered(resumed)
      for (const hero of resumed.party) {
        const failed = p.face === 2 ? hero === actor : hive && saves.some(roll => roll.actor === hero && !checkPassed(roll))
        const critical = hero === actor && p.check?.d20 === 20 || saves.some(roll => roll.actor === hero && roll.d20 === 20)
        const cutting = hero === actor && (quantity > 0 || p.face === 6)
        if (!cutting && !failed && !critical && !fatigueAdded) continue
        const choices = companyChoices(data, hero, draft)
        if (!choices) return
        if (choices.tracking?.soloCombatReceipts?.includes(key)) continue
        const sheet = deriveCharacter(choices)
        const { hp, fatigue, luck } = currentResources(sheet, choices.tracking)
        if (hp == null || hp === 0 && !cutting) continue
        const armor = trackedStatistics(sheet, choices.tracking).armor
        const lost = failed && p.wood.damage ? Math.max(0, Math.max(1, p.wood.damage - 2) - (armor ?? 0)) : 0
        const inventory = !cutting ? choices : p.face === 6 ? (carriedAxes(sheet) > 0 ? breakLumberAxe(choices) : choices)
          : p.faces ? addWood(choices, p.faces, quantity, p.wood.dust ?? 0) : undefined
        if (!inventory) return
        const updated = { ...inventory, tracking: { ...inventory.tracking,
          ...(lost && { hp: Math.max(0, hp - lost), concentration: [], concentrationDeliveries: undefined }),
          ...(fatigueAdded && { fatigue: Math.min(5, fatigue + fatigueAdded), soloFatigue: true as const }),
          ...(critical && luck !== null && { luck: luck + 1 }),
          soloCombatReceipts: [...inventory.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
        if (isLocalSheetLink(hero)) {
          if (updatedDraft !== draft) return
          updatedDraft = updated
        } else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          files.set(hero, content)
        }
      }
      const updated = { ...replace(data, next), heroes: data.heroes.map(file => ({ ...file, content: files.get(file.id) ?? file.content })) }
      encodeLibrary(updated)
      if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
      return updated
    }, invalid, true)
  }

  const send = async (command: Command) => {
    if (!campaign) return false
    if (command.type === 'woodReview' || command.type === 'confirm' && state?.pending?.id === 'woodcut' && state.pending.wood?.key) {
      return confirmWoodcut(command.type === 'woodReview' ? command : undefined)
    }
    if (command.type === 'confirm' && state?.pending?.id === 'forage' && state.pending.harvest) return confirmForage()
    if (command.type === 'confirm' && state?.pending?.id === 'lockpick') return confirmLockpick()
    if (command.type === 'confirm' && (state?.pending?.id === 'treatBleeding' || state?.pending?.id === 'recoverChild' || state?.pending?.id === 'recoverPriest')) return confirmWoundCare()
    if (command.type === 'confirm' && state?.pending?.id === 'breather') return confirmBreather([], false)
    const result = await transact(data => {
      if (command.type === 'mediationTerms') {
        const mission = state && activeMission(state)
        const actor = mission?.kind === 'mediation' ? mission.opening?.actor : undefined
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.[mediationSkill(command.approach)] == null) return
      }
      if (command.type === 'woodCheck' || command.type === 'woodSave') {
        const draft = readDraft()
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, draft)
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!hero) return
        if (command.type === 'woodCheck') {
          if (!canFight(hero) || !hero.lumberAxe || hero.survival !== command.roll.difficulty || command.assistants.some(id => {
            const helper = companyChoices(data, id, draft)
            const link = helper && characterLink(id, helper)
            return !canFight(link) || !link?.lumberAxe || !link.survivalTrained
          })) return
        } else if (hero.saves?.[state?.pending?.face === 4 ? 'will' : 'reflex'] !== command.roll.difficulty) return
      }
      if (state?.tunnel && (command.type === 'begin' && command.id === 'loseTunnel' || command.type === 'confirm' && state.pending?.id === 'loseTunnel')) {
        const draft = readDraft()
        if (state.party.some(id => {
          const choices = companyChoices(data, id, draft)
          return choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
        })) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'sewerInfluence') {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.influence !== command.roll.difficulty || sewerKin(hero?.ancestry) !== command.roll.kin) return
      }
      if ((command.type === 'tunnelChoice' || command.type === 'sewerChoice' && command.choice === 'paid'
        || command.type === 'mediationTerms' && command.approach === 'trade') && command.payer && state) {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const payer = command.payer
        const toll = command.type === 'mediationTerms' ? tradeConcession
          : command.type === 'tunnelChoice' ? tunnelEventAt(state)?.toll : sewerTollSilver
        const key = command.type === 'mediationTerms' ? 'concession-' + campaign.id.slice(0, 32) + '-' + campaign.commands.length
          : command.key ?? 'toll-' + campaign.id.slice(0, 40) + '-' + campaign.commands.length
        if (!toll) return
        const next = append(current, command.type === 'tunnelChoice' ? { type: 'tunnelChoice', payer, key }
          : command.type === 'mediationTerms' ? command : { type: 'sewerChoice', choice: 'paid', payer, key })
        if (!next) return
        const draft = readDraft()
        const choices = companyChoices(data, payer, draft)
        if (!choices) return
        const paid = choices.tracking?.soloCombatReceipts?.includes(key)
        const { currency, hp } = currentResources(deriveCharacter(choices), choices.tracking)
        const updatedCampaign = replace(data, next)
        if (paid) return updatedCampaign
        if (!hp || currency < toll * coin.silver) return
        const updated = { ...choices, tracking: { ...choices.tracking, currency: currency - toll * coin.silver,
          soloCombatReceipts: [...choices.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
        if (isLocalSheetLink(payer)) {
          encodeLibrary(updatedCampaign)
          return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
        }
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === payer ? { ...file, content } : file) }
      }
      const mission = state && activeMission(state)
      const campaignIsCurrent = (library: Library) => {
        const current = library.campaigns.find(entry => entry.id === campaign.id && library.active === entry.id)
        return !!current && JSON.stringify(current.commands) === JSON.stringify(campaign.commands)
      }
      const saveInventory = (next: CampaignRecord, hero: string, receipt: string,
        change: (choices: Decisions) => Decisions | undefined) => {
        const draft = readDraft()
        const choices = companyChoices(data, hero, draft)
        if (!choices) return
        const updatedCampaign = replace(data, next)
        if (choices.tracking?.soloCombatReceipts?.includes(receipt)) return updatedCampaign
        const carried = change(choices)
        if (!carried) return
        const updated = { ...carried, tracking: { ...carried.tracking,
          soloCombatReceipts: [...carried.tracking?.soloCombatReceipts ?? [], receipt].slice(-4096) } }
        if (isLocalSheetLink(hero)) {
          encodeLibrary(updatedCampaign)
          return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
        }
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === hero ? { ...file, content } : file) }
      }
      const saveCargo = (next: CampaignRecord, hero: string, key: string, operation: 'take' | 'bless' | 'return') =>
        saveInventory(next, hero, operation + '-' + key, choices =>
          operation === 'take' && !canFight(characterLink(hero, choices)) ? undefined : applyWeaponSack(choices, key, operation, english))
      const saveWager = (next: CampaignRecord, hero: string, key: string, silver: number) =>
        saveInventory(next, hero, key, choices => {
          const currency = currentResources(deriveCharacter(choices), choices.tracking).currency + silver * coin.silver
          if (currency >= 0) return { ...choices, tracking: { ...choices.tracking, currency } }
        })
      if (command.type === 'xryBet') {
        if (!state || !campaignIsCurrent(data)) return
        const choices = companyChoices(data, command.hero, readDraft())
        if (!choices || !canFight(characterLink(command.hero, choices))) return
        const key = 'xry-' + campaign.id.slice(0, 32) + '-' + campaign.commands.length
        const next = append(campaign, { ...command, key })
        if (!next) return
        return xryTournamentAt(state) ? replace(data, next) : saveWager(next, command.hero, key, -command.silver)
      }
      if (command.type === 'weaponCargo') {
        if (command.action !== 'take' || !campaignIsCurrent(data)) return
        const key = 'weapons-' + campaign.id.slice(0, 32) + '-' + state!.missions.length
        const next = append(campaign, { ...command, key })
        return next && saveCargo(next, command.hero, key, 'take')
      }
      if (command.type === 'plunderCargo') {
        if (mission?.kind !== 'palacePlunder' || !campaignIsCurrent(data)) return
        const key = 'plunder-' + campaign.id.slice(0, 32) + '-' + state!.missions.length
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, command.hero, 'take-' + key, choices =>
          canFight(characterLink(command.hero, choices)) ? applyPlunder(choices, key, true, english) : undefined)
      }
      if (command.type === 'relicCustody') {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || mission?.kind !== 'forbiddenRelic' || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const take = command.action === 'take'
        const key = take ? 'relic-' + campaign.id.slice(0, 32) + '-' + state!.missions.length : mission.relic?.key
        if (!key) return
        const next = append(current, { ...command, key })
        if (!next) return
        const hero = command.hero
        const draft = readDraft()
        const choices = companyChoices(data, hero, draft)
        if (!choices || !(take ? canFight(characterLink(hero, choices)) : state!.party.some(id => {
          const member = companyChoices(data, id, draft)
          return !!member && canFight(characterLink(id, member))
        }))) return
        const receipt = command.action + '-' + key
        const updatedCampaign = replace(data, next)
        if (choices.tracking?.soloCombatReceipts?.includes(receipt)) return updatedCampaign
        const carried = applyForbiddenRelic(choices, key, take, english)
        if (!carried) return
        const updated = { ...carried, tracking: { ...carried.tracking,
          soloCombatReceipts: [...carried.tracking?.soloCombatReceipts ?? [], receipt].slice(-4096) } }
        if (isLocalSheetLink(hero)) {
          encodeLibrary(updatedCampaign)
          return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
        }
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === hero ? { ...file, content } : file) }
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'ulrokTracks') {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!hero || hero.survival !== command.roll.difficulty) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'foraging' && state?.pending?.target === 'herbs'
        && forageMissionAt(state)?.kind === 'ale') {
        const draft = readDraft()
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, draft)
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || !hero?.sickle || hero.survival !== command.roll.difficulty
          || command.forageAssistants?.some(id => {
            const member = companyChoices(data, id, draft)
            const link = member && characterLink(id, member)
            return !canFight(link) || !link?.sickle || !link.survivalTrained
          })) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'mediation') {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.[mediationSkill(state?.pending?.mediationTerms)] !== command.roll.difficulty) return
      }
      const action = command.type === 'begin' ? command.id : command.type === 'confirm' ? state?.pending?.id : undefined
      const beginsBattle = command.type === 'begin' && (isContractBattle(command.id) || command.id === 'dungeonContractBattle')
      const capture = state && action === 'fugitiveBattle' && !state.pending?.resolution && fugitiveSurrenderReady(state)
      if (state && (mission?.kind === 'recovery' || mission?.kind === 'purge' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt' || mission?.kind === 'infestation' || mission?.kind === 'justice' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'redDragons' || mission?.kind === 'fugitive' || mission?.kind === 'missingPerson' || mission?.kind === 'caravan' || mission?.kind === 'lostPet' || mission?.kind === 'graveyard' || mission?.kind === 'mediation' || mission?.kind === 'forbiddenRelic' || mission?.kind === 'cursedSite' || mission?.kind === 'fallenWarrior' || mission?.kind === 'ulrokRescue' || mission?.kind === 'mountainBounty' || mission?.kind === 'escort' && mission.sacred || isDungeonMission(mission))
        && (beginsBattle || action === 'recoveryLoot' || action === 'caravanRecovery' || action === 'releasePrisoners' || action === 'success' || action === 'escortArrival' || action === 'fugitiveSearch' || capture)) {
        const draft = readDraft()
        const living = state.party.filter(id => {
          const choices = companyChoices(data, id, draft)
          return choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
        }).length
        if (!living || beginsBattle && command.companySize !== living) return
      }
      if (command.type === 'combatMove' || command.type === 'combatRush') {
        const id = state?.party[command.step.actor - 1]
        const choices = id && companyChoices(data, id, readDraft())
        const member = id && choices ? characterLink(id, choices) : undefined
        if (!member || JSON.stringify(movementRules(member)) !== JSON.stringify(command.step.rules)) return
      }
      if (command.type === 'consecrateWeapons') {
        const draft = readDraft()
        for (const { hero, weapon } of command.weapons) {
          const choices = companyChoices(data, hero, draft)
          if (!choices) return
          const sheet = deriveCharacter(choices)
          if (!currentResources(sheet, choices.tracking).hp || !weaponOptions(sheet).some(option => option.id === weapon)) return
        }
      }
      if (command.type === 'recruitDecline' && hasRecruitPayment(data, command.offer)) return
      if (command.type === 'childMedicine') {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        if (!currentResources(sheet, choices.tracking).hp || !woundSupplies(sheet, 'bandage').length
          || sheet.skillList.find(skill => skill.id === 'medicine')?.difficulty !== command.roll.difficulty
          || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
      }
      if (command.type === 'doorCheck') {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        if (!currentResources(sheet, choices.tracking).hp || check(sheet.attributes.might, false) !== command.roll.difficulty
          || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'lockpick') {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        if (!currentResources(sheet, choices.tracking).hp || !carriedLockpicks(sheet)
          || sheet.skillList.find(skill => skill.id === 'finesse')?.difficulty !== command.roll.difficulty
          || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
        const next = append(campaign, { ...command, spareLockpick: sheet.countPerk('master-breaker') ? true : undefined })
        return next && replace(data, next)
      }
      const campCheck = command.type === 'checkRoll' && command.roll.kind === 'dungeonRest'
      const herdCheck = command.type === 'checkRoll' && command.roll.kind === 'herdCare'
      const forageCheck = command.type === 'checkRoll' && command.roll.kind === 'foraging'
      const tunnelCheck = command.type === 'checkRoll' && command.roll.kind === 'tunnelCamp'
      const fugitiveCheck = command.type === 'checkRoll' && command.roll.kind === 'fugitiveDetect'
      if (command.type === 'checkRoll' && (campCheck || herdCheck || forageCheck || tunnelCheck || fugitiveCheck || command.roll.kind === 'roomSearch' || command.roll.kind === 'disarm')) {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        const skillId = campCheck || herdCheck || forageCheck || tunnelCheck ? 'survival' : command.roll.kind === 'disarm' ? 'finesse' : 'detect'
        if (!currentResources(sheet, choices.tracking).hp || sheet.skillList.find(skill => skill.id === skillId)?.difficulty !== command.roll.difficulty
          || (campCheck || herdCheck || forageCheck || tunnelCheck || fugitiveCheck || command.roll.kind === 'disarm') && choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'hunting' && state?.pending?.contractHunt) {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices || !weaponOptions(deriveCharacter(choices)).some(weapon => isHuntingBow(weapon.id))) return
      }
      if (command.type === 'closeSession' && command.party.length) {
        const draft = readDraft()
        const eligible = command.party.every(id => {
          const choices = companyChoices(data, id, draft)
          return !!choices && choices.progress?.method !== 'destiny'
        })
        if (!eligible) return
      }
      const completedQuest = command.type === 'confirm' && state?.pending
        && (['success', 'dragonClaim'].includes(state.pending.id) || willCompleteXry(state))
      const roomEvent = command.type === 'confirm' && state?.pending?.survey?.event
      const recorded: Command = command.type === 'checkRoll' && command.roll.kind === 'disarm' ? { ...command, pressureKey: 'trap-' + makeId() }
        : command.type === 'doorCheck' || campCheck ? { ...command, pressureKey: 'tension-' + makeId() }
        : command.type === 'beginLockpick' ? { ...command, key: 'lock-' + makeId() }
        : command.type === 'secretSleeper' ? { ...command, key: 'sleeper-' + makeId() }
        : completedQuest ? { ...command, sessionXp: true, rewardId: state.icemarkReputation ? makeId() : undefined }
          : roomEvent && doublesDungeonTension(rollPercentile(roomEvent)) ? { type: 'confirm', tensionEvent: true } : command
      const appended = append(campaign, recorded)
      const next = (command.type === 'fugitiveRelocate' || command.type === 'missingEscort') && appended ? append(appended, { type: 'confirm' }) : appended
      if (!next) return
      if (command.type === 'confirm' && state?.pending?.id === 'dragonBattle' && state.pending.dragonLoot?.hero) {
        const { dragonLoot: { hero }, dragonSpoils } = state.pending
        const dragon = dragonBattleAt(state)
        if (!dragon || !hero || !dragonSpoils || !campaignIsCurrent(data)) return
        const receipt = 'dragon-loot-' + (campaign.origin ?? campaign.id).slice(0, 27) + '-' + dragon.id + '-' + (dragon.loot?.length ?? 0)
        return saveInventory(next, hero, receipt, choices =>
          canFight(characterLink(hero, choices)) ? collectDragonTreasure(choices, dragonSpoils, english) : undefined)
      }
      if (command.type === 'confirm' && state?.pending?.id === 'forage' && state.pending.face === 7 && state.pending.target === 'herbs'
        && forageMissionAt(state)?.kind === 'ale' && state.pending.check?.actor) {
        if (!campaignIsCurrent(data)) return
        const key = 'broken-sickle-' + campaign.id.slice(0, 28) + '-' + campaign.commands.length
        return saveInventory(next, state.pending.check.actor, key, choices =>
          carriesSickle(deriveCharacter(choices)) ? changeSickle(choices, false, english) : choices)
      }
      if (command.type === 'confirm' && state?.pending?.id === 'xry') {
        if (!campaignIsCurrent(data)) return
        const wager = state.pending.xryWager
        if (wager && !xryTournamentAt(state) && xryMatch(state.pending.faces)?.result === 'win') {
          return saveWager(next, wager.hero, 'win-' + wager.key, wager.silver * 2)
        }
      }
      if (command.type === 'confirm' && state?.pending?.id === 'success' && mission?.kind === 'palacePlunder') {
        if (!campaignIsCurrent(data) || !mission.plunder) return
        const { hero, key } = mission.plunder
        return saveInventory(next, hero, 'return-' + key, choices => applyPlunder(choices, key, false, english))
      }
      if (command.type === 'confirm' && mission?.kind === 'weaponBlessing') {
        if (!campaignIsCurrent(data)) return
        if (state?.pending?.id === 'success' && mission.cargo) {
          return saveCargo(next, mission.cargo.hero, mission.cargo.key, 'return')
        }
        if (mission.cargo && !mission.objectiveDone) {
          const cargo = weaponBlessingAt(replay(next.commands, next.icemarkReputation))
          if (cargo) {
            const choices = companyChoices(data, cargo.hero, readDraft())
            if (choices && applyWeaponSack(choices, cargo.key, 'bless', english)) {
              const consecrated = append(next, { type: 'weaponCargo', action: 'bless', ...cargo })
              return consecrated && saveCargo(consecrated, cargo.hero, cargo.key, 'bless')
            }
          }
        }
      }
      const updatedCampaign = replace(data, next)
      const pending = state?.pending
      const roll = pending?.check
      if (command.type !== 'confirm' || roll?.d20 !== 20 || !roll.actor) return updatedCampaign
      const criticalReceipt = roll.kind === 'disarm' ? pending?.dungeonTrap?.key : roll.kind === 'herdCare' ? 'herd-' + makeId()
        : roll.kind === 'fugitiveDetect' ? 'detect-' + campaign.id.slice(0, 40) + '-' + campaign.commands.length
          : roll.kind === 'mediation' ? 'mediation-' + campaign.id.slice(0, 32) + '-' + campaign.commands.length : undefined
      if (!criticalReceipt) return updatedCampaign
      const draft = readDraft()
      const choices = companyChoices(data, roll.actor, draft)
      if (!choices) return
      const { hp, luck } = currentResources(deriveCharacter(choices), choices.tracking)
      if (hp == null || luck == null) return updatedCampaign
      const updated = applyCombatEffect(choices, { key: criticalReceipt, hero: roll.actor, hp, nextHp: hp, luck, nextLuck: luck + 1 })
      if (!updated) return
      if (updated === choices) return updatedCampaign
      if (isLocalSheetLink(roll.actor)) {
        encodeLibrary(updatedCampaign)
        return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === roll.actor ? { ...file, content } : file) }
    }, command.type === 'xryBet' ? t('Confira se o personagem está apto e tem saldo para a aposta.', 'Check that the hero can play and cover the stake.')
      : command.type === 'weaponCargo'
      ? t('Confira se o personagem está de pé e tem 2 espaços livres na carga.', 'Check that the hero is standing and has two open inventory slots.')
      : command.type === 'confirm' && state?.pending?.id === 'success' && activeMission(state)?.kind === 'weaponBlessing'
        ? t('Confira se o saco de armas consagradas está na carga do portador.', 'Check that the bearer is carrying the sack of consecrated weapons.')
        : command.type === 'confirm' && state?.pending?.id === 'success' && activeMission(state)?.kind === 'palacePlunder'
        ? t('Confira se o saque está na carga do portador.', 'Check that the bearer is carrying the plunder.')
        : command.type === 'plunderCargo' ? t('Escolha alguém capaz de carregar o saque e libere 1 espaço na carga.', 'Choose someone who can carry the plunder and free one inventory slot.')
        : command.type === 'relicCustody' ? command.action === 'take'
      ? t('Confira se o personagem está de pé e tem 1 espaço livre na carga.', 'Check that the hero is standing and has one open inventory slot.')
      : t('Confira se a relíquia está na carga do portador e há um integrante de pé.', 'Check that the bearer is carrying the relic and a company member is standing.')
      : command.type === 'confirm' && state?.pending?.id === 'dragonBattle' && state.pending.dragonLoot?.hero
        ? t('Confira se o personagem consegue carregar os espólios e tente novamente.', 'Check whether the hero can carry the spoils and retry.')
      : undefined, command.type === 'xryBet' || command.type === 'weaponCargo' || command.type === 'relicCustody' || command.type === 'mediationTerms' || command.type === 'plunderCargo'
        || command.type === 'confirm' && !!state && (state.pending?.id === 'xry' || state.pending?.id === 'dragonBattle' && !!state.pending.dragonLoot?.hero || activeMission(state)?.kind === 'weaponBlessing' || activeMission(state)?.kind === 'palacePlunder' && state.pending?.id === 'success'
          || state.pending?.id === 'forage' && state.pending.face === 7 && forageMissionAt(state)?.kind === 'ale'))
    if (result && command.type === 'begin' && command.id === 'travel') setRouteRequest(undefined)
    return result
  }
  const beginWoundCare: BeginWoundCare = treatment => send({ type: 'beginTreatment', treatment: { ...treatment, key: 'aid-' + makeId() } })
  const acceptRecruit: AcceptRecruit = (offerId, payer) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current) return
      const state = replay(current.commands, current.icemarkReputation)
      const offer = state.pending?.recruit
      if (!offer || offer.id !== offerId) return
      const candidate = createRecruit(offer)
      if (!candidate) return
      const content = serializeSheet({ ...candidate.choices, notes: candidate.quirk[english ? 1 : 0] }, english)
      if (!('backup' in readCharacterBackup(content))) return
      const id = makeId()
      const next = append(current, { type: 'recruitAccept', offer: offerId, hero: id })
      if (!next) return
      const updatedCampaign = { ...replace(data, next), heroes: [...data.heroes, { id, content }] }
      if (!offer.silver || hasRecruitPayment(data, offerId)) return updatedCampaign
      if (!payer || !state.party.includes(payer)) return
      if (isLocalSheetLink(payer)) {
        const draft = readDraft()
        if (payer !== localSheetLink(draft.name, draft.ancestry, draft.heroClass)) return
        const resources = currentResources(deriveCharacter(draft), draft.tracking)
        if (resources.hp === 0) return
        const updated = payJoiningFee(draft, resources.currency, offer)
        if (!updated) return
        encodeLibrary(updatedCampaign)
        if (localSheet?.saveLinkedDraft(draft, updated)) return updatedCampaign
        return
      }
      const file = data.heroes.find(item => item.id === payer)
      const saved = file && readCharacterBackup(file.content)
      if (!file || !saved || !('backup' in saved)) return
      const { state: choices, character } = saved.backup
      const resources = currentResources(character, choices.tracking)
      if (resources.hp === 0) return
      const updated = payJoiningFee(choices, resources.currency, offer)
      if (!updated) return
      const payerContent = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(payerContent))) return
      return { ...updatedCampaign, heroes: updatedCampaign.heroes.map(item => item.id === payer ? { ...item, content: payerContent } : item) }
    }, t('Não foi possível registrar a entrada. Confira o saldo da ficha e tente novamente com o mesmo candidato.',
      'The recruit could not be added. Check the sheet’s balance and try again with the same candidate.'), true)
  }
  const startAttack: HeroAttackActions['startAttack'] = selection => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const board = resumed.pending?.tactical
      const actor = resumed.party[selection.actor - 1]
      const choices = actor && companyChoices(data, actor, readDraft())
      const plan = board && actor && choices && !shakenInForest(resumed, actor) && prepareAttack(board, selection, choices, resumed.pending?.attacks ?? [], resumed.pending?.movement,
        consecratedWeaponsFor(resumed, actor))
      if (!plan) return
      const next = append(current, { type: 'attackCheck', attack: rollAttackCheck('attack-' + makeId(), plan) })
      return next && replace(data, next)
    }, t('Confira a arma, o alcance e a munição antes de atacar.', 'Check the weapon, range, and ammunition before attacking.'), true)
  }
  const finishAttack: HeroAttackActions['finishAttack'] = (key, acted, sunlight) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const attack = resumed.pending?.attack
      if (!attack || !resumed.pending?.tactical || attack.key !== key) return
      const id = resumed.party[attack.plan.actor - 1]
      if (!id) return
      const draft = readDraft()
      const choices = companyChoices(data, id, draft)
      const updated = choices && applyAttackToSheet(choices, attack)
      const board = resumed.pending.tactical
      const zombie = sunlight ? 'sunlight' : 'protect'
      const damage = applyAttackToBoard(board, attack, acted, zombie)
      const count = relentlessDice(board, damage, resumed.pending.opposition, attack.plan.target, resumed.minute)
      const relentless = count > 0 ? rollQuickDice([{ sides: 4, count }]).groups[0]!.dice.map(chain => chain[0]!) : undefined
      const next = append(current, { type: 'attackApply', key, acted, zombie, relentless })
      if (!choices || !updated || !next) return
      const campaignUpdate = replace(data, next)
      if (updated === choices) return campaignUpdate
      if (isLocalSheetLink(id)) {
        encodeLibrary(campaignUpdate)
        return localSheet?.saveLinkedDraft(draft, updated) ? campaignUpdate : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...campaignUpdate, heroes: data.heroes.map(file => file.id === id ? { ...file, content } : file) }
    }, t('O ataque ficou pendente. Confira a ficha antes de confirmar a mesma rolagem.',
      'The attack is pending. Check the character sheet before confirming the same roll.'), true)
  }
  const startCast: HeroAttackActions['startCast'] = selection => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const board = resumed.pending?.tactical
      const actor = resumed.party[selection.actor - 1]
      const choices = actor && companyChoices(data, actor, readDraft())
      const plan = board && choices && prepareCast(board, selection, choices, resumed.pending?.movement)
      if (!plan) return
      const next = append(current, { type: 'spellCheck', cast: rollCast('cast-' + makeId(), plan) })
      return next && replace(data, next)
    }, t('Confira a Forma de Entrega, os alvos e os recursos da ficha.', 'Check the delivery, targets, and sheet resources.'), true)
  }
  const finishCast: HeroAttackActions['finishCast'] = key => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const cast = resumed.pending?.spellCast
      const board = resumed.pending?.tactical
      if (!cast || !board || cast.key !== key) return
      const next = append(current, { type: 'spellApply', key })
      if (!next) return
      const nextLibrary = replace(data, next)
      const draft = readDraft()
      const recipients = new globalThis.Map<number, typeof cast.plan.targets[number] | undefined>([[cast.plan.actor, undefined]])
      if (castHits(cast)) for (const target of cast.plan.targets) {
        const marker = board.tokens.find(token => token.id === target.token)
        if (marker?.heroId !== undefined && target.relation !== 'guided' && target.relation !== 'immune') recipients.set(marker.heroId, target)
      }
      let nextDraft: Decisions | undefined
      const files = new globalThis.Map<string, string>()
      for (const [actor, target] of recipients) {
        const id = resumed.party[actor - 1]
        const choices = id && companyChoices(data, id, draft)
        if (!id || !choices) return
        const harm = target ? castHarm(cast, target, trackedStatistics(deriveCharacter(choices), choices.tracking).armor ?? 0) : 0
        if (!harm && actor !== cast.plan.actor && !(target && (castBurn(cast, target) || castCures(cast)))) continue
        const updated = applyCastToSheet(choices, cast, actor === cast.plan.actor, harm, target)
        if (!updated) return
        if (updated === choices) continue
        if (isLocalSheetLink(id)) {
          if (nextDraft) return
          nextDraft = updated
        } else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          files.set(id, content)
        }
      }
      const updated = { ...nextLibrary, heroes: nextLibrary.heroes.map(file => {
        const content = files.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      if (nextDraft) {
        encodeLibrary(updated)
        if (!localSheet?.saveLinkedDraft(draft, nextDraft)) return
      }
      return updated
    }, t('A Conjuração ainda está pendente. Confira se as fichas vinculadas estão disponíveis e confirme a mesma rolagem.',
      'The cast is still pending. Check the linked sheets and confirm the same roll.'), true)
  }
  const saveTactical: SaveTactical = (command, effect) => {
    if (!effect) return send(command)
    if (!campaign || state?.pending?.opposition?.turn?.incoming?.id !== effect.key) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const next = append(current, command)
      if (!next) return
      const updatedCampaign = replace(data, next)
      if (isLocalSheetLink(effect.hero)) {
        const draft = readDraft()
        if (effect.hero !== localSheetLink(draft.name, draft.ancestry, draft.heroClass)) return
        const updated = applyCombatEffect(draft, effect)
        encodeLibrary(updatedCampaign)
        if (!updated || updated !== draft && !localSheet?.saveLinkedDraft(draft, updated)) return
        // The draft has its own storage key. Its receipt lets a retry finish the campaign write safely.
        return updatedCampaign
      }
      const file = data.heroes.find(item => item.id === effect.hero)
      const backup = file && readCharacterBackup(file.content)
      if (!file || !backup || !('backup' in backup)) return
      const updated = applyCombatEffect(backup.backup.state, effect)
      if (!updated) return
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(item => item.id === file.id ? { ...item, content } : item) }
    }, t('Não foi possível registrar a defesa. Confira a ficha e recarregue a campanha para retomar da rolagem salva.',
      'The defense could not be recorded. Check the sheet and reload the campaign to resume from the saved roll.'), true)
  }
  const localInspection = !!inspected && isLocalSheetLink(inspected)
  const inspectedFile = localInspection ? undefined : library.heroes.find(hero => hero.id === inspected)
  const inspectedBackup = inspectedFile && readCharacterBackup(inspectedFile.content)
  const draft = localInspection ? localState ?? readDraft() : undefined
  const sheet = draft && (inspected === localSheetLink(draft.name, draft.ancestry, draft.heroClass) || inspected === 'local-sheet')
    ? draft : inspectedBackup && 'backup' in inspectedBackup ? inspectedBackup.backup.state : undefined
  const inspectedCharacter = useMemo(() => sheet && deriveCharacter(sheet), [sheet])
  const changeBackup = (patch: Partial<Decisions>) => {
    if (!sheet || !inspectedFile) return Promise.resolve(false)
    return transact(data => {
      const content = serializeSheet({ ...sheet, ...patch }, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...data, heroes: data.heroes.map(file => file.id === inspectedFile.id ? { ...file, content } : file) }
    }, t('A ficha não pôde ser atualizada. Confira as escolhas e a capacidade.', 'The sheet could not be updated. Check its choices and capacity.'))
  }
  const changeSheet = localInspection ? localSheet?.change : inspectedFile && changeBackup
  const shoppers = heroes.filter(hero => hero.hp !== 0 && state?.party.includes(hero.id) && (!isLocalSheetLink(hero.id) || localSheet))
  const closeMarket = () => { setMarketOpen(false); setInspected(undefined) }
  const progressActions = localInspection ? localSheet : sheet && inspectedFile ? {
    xp: (total: number) => changeBackup({ progress: recordProgress(sheet.progress ?? initialProgress, { type: 'xp', total }) }),
    advance: (level: number, choices: LevelChoices) => {
      const next = advanceLevel(sheet, level, choices)
      if (next !== sheet) changeBackup({ progress: next.progress, tracking: next.tracking })
    },
  } : undefined
  const recipients = state ? heroes.filter(hero => (!isLocalSheetLink(hero.id) || localSheet)
    && (state.missions.some(mission => mission.rewardParty?.includes(hero.id) || mission.kind === 'dragon' && mission.loot?.some(wave => wave.party.includes(hero.id)))
      || state.sessionAwards?.some(award => award.answers.length && award.party.includes(hero.id)))) : []
  const postRewards = async (input: RewardSubmission) => {
    if (!campaign) return false
    const run = () => {
      const base = snapshot()
      const current = base.data.campaigns.find(entry => entry.id === campaign.id && entry.id === base.data.active)
      if (!current || base.issue) return false
      const draft = readDraft()
      const usesDraft = isLocalSheetLink(input.hero)
      const file = base.data.heroes.find(item => item.id === input.hero)
      const backup = file && readCharacterBackup(file.content)
      const choices = usesDraft && localSheet && input.hero === localSheetLink(draft.name, draft.ancestry, draft.heroClass)
        ? draft : backup && 'backup' in backup ? backup.backup.state : undefined
      if (!choices) return false
      const sheet = deriveCharacter(choices)
      if (!canBackUpCharacter(sheet, choices)) return false
      const receipts = new Set(choices.tracking?.soloReceipts)
      if (input.kind === 'silver') {
        for (const receipt of draft.tracking?.soloReceipts ?? []) receipts.add(receipt)
        for (const item of base.data.heroes) {
          const loaded = readCharacterBackup(item.content)
          if ('backup' in loaded) for (const receipt of loaded.backup.state.tracking?.soloReceipts ?? []) receipts.add(receipt)
        }
      }
      const updated = creditRewards(choices, sheet, input.kind,
        outstandingRewards(current, replay(current.commands, current.icemarkReputation), input.hero, input.kind, receipts),
        input.keys, input.alreadyRecorded)
      if (!updated) return false
      if (usesDraft) return localSheet?.saveLinkedDraft(draft, updated) ?? false
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return false
      const saved = writeLibrary(window.localStorage, base, {
        ...base.data, heroes: base.data.heroes.map(item => item.id === input.hero ? { ...item, content } : item),
      })
      if (saved) setStored(saved)
      return !!saved
    }
    try { return await (navigator.locks ? navigator.locks.request(storageKey, run) : run()) }
    catch { return false }
  }
  const requiresCampaignXp = !!(state?.icemarkReputation && inspected && state.party.includes(inspected))
  const requirement = requiresCampaignXp && sheet && inspectedCharacter
    ? campaignAdvanceRequirement(sheet, inspectedCharacter.level + 1) : undefined
  const advanceGate = requirement && { allowed: requirement.allowed,
    explanation: requirement.progress.method === 'destiny'
      ? requirement.allowed ? t('Este avanço usa um marco de Destino.', 'This advancement uses one Destiny milestone.')
        : t('Você precisa de um marco de Destino para avançar.', 'You need a Destiny milestone to advance.')
      : requirement.required != null ? t('Custo do avanço', 'Advancement cost') + ' · ' + requirement.required + ' XP. '
        + t('XP disponível', 'Available XP') + ' · ' + requirement.progress.xp + '.'
        : t('Defina a meta de XP desta ficha para avançar.', 'Set the sheet’s XP target to advance.') }
  const advanceInCampaign = (level: number, choices: LevelChoices) => {
    const next = (prior: Decisions) => {
      const updated = { ...prior, progress: campaignProgress(prior) }
      const advanced = confirmAdvance(updated, level, choices)
      return advanced !== updated ? advanced : undefined
    }
    void transact(data => {
      if (localInspection) {
        const prior = readDraft()
        if (inspected !== localSheetLink(prior.name, prior.ancestry, prior.heroClass)) return
        const update = next(prior)
        if (!update || !localSheet?.saveLinkedDraft(prior, update)) return
        return data
      }
      const file = data.heroes.find(item => item.id === inspected)
      const current = file && readCharacterBackup(file.content)
      if (!file || !current || !('backup' in current)) return
      const update = next(current.backup.state)
      if (!update) return
      const content = serializeSheet(update, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...data, heroes: data.heroes.map(item => item.id === inspected ? { ...item, content } : item) }
    }, undefined, true)
  }
  const offer = (entry: CampaignRecord) => {
    const draft = localState ?? readDraft()
    const activeId = localSheetLink(draft.name, draft.ancestry, draft.heroClass)
    const localId = entry.commands.find(command => command.type === 'link' && command.hero === activeId)
      ? activeId : draftLink
    const snapshot = entry.commands.some(command => command.type === 'link' && command.hero === localId)
      && characterLink(localId, draft) ? { id: localId, content: serializeSheet(draft, english) } : undefined
    downloadJson(exportCampaign(entry, library, snapshot), 'vagabond-solo-' + entry.id + '.json')
  }
  const importFile = async (file: File, hero = false) => {
    const invalid = hero ? t('Selecione um backup válido de uma ficha nomeada de Vagabond.', 'Select a valid backup of a named Vagabond sheet.')
      : t('Selecione um backup válido da Mesa Solo desta versão.', 'Select a valid Solo Table backup for this version.')
    try {
      if (file.size > (hero ? maxBackupBytes : maxSoloBytes)) { setWarning(invalid); return }
      const content = await file.text()
      const saved = await transact(data => hero ? addHeroFile(data, content, makeId) : importCampaign(data, content, makeId), invalid)
      if (saved && !hero) setTab('play')
    } catch { setWarning(invalid) }
  }
  const view = (next: typeof tabs[number][0]) => setTab(next)
  const openCampaign = (id: string) => {
    setRouteRequest(undefined)
    view('play')
    void transact(data => {
      if (id && !data.campaigns.some(entry => entry.id === id && !entry.archived)) return
      return { ...data, active: id || undefined }
    }, undefined, true)
  }

  const removeCampaign = async () => {
    if (!toDelete) return
    if (await transact(data => deleteCampaign(data, toDelete.id))) {
      setDeleting(undefined)
      if (campaign?.id === toDelete.id) view('play')
    }
  }

  return <main className="library-page solo-workspace" id="solo" tabIndex={-1} ref={workspace} data-tab={campaign ? tab : undefined}>
    <LibraryHeader title={t('Mesa Solo', 'Solo Table')} icon={<Compass size={23} />}>
      <QuickDiceRoller />
    </LibraryHeader>
    <details className="solo-library" open={!campaign}>
      <summary>{campaign ? campaign.name : t('Campanhas locais', 'Local campaigns')}</summary>
      <div className="solo-library-body">
        {library.campaigns.some(entry => !entry.archived) && <label className="field">{t('Abrir campanha', 'Open campaign')}
          <select value={campaign?.id ?? ''} onChange={event => openCampaign(event.currentTarget.value)}>
            <option value="">{t('Escolha uma campanha', 'Choose a campaign')}</option>
            {library.campaigns.filter(entry => !entry.archived).map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
          </select>
        </label>}
        <div className="solo-library-intake">
        <form className="solo-library-create" onSubmit={async event => {
          event.preventDefault()
          if (await transact(data => createCampaign(data, name, makeId, icemarkReputation ? true : undefined))) {
            setName('')
            setIcemarkReputation(false)
            setTab('play')
          }
        }}>
          <label className="field">{t('Nome da campanha', 'Campaign name')}
            <input maxLength={100} required value={name} onChange={event => setName(event.currentTarget.value)} />
          </label>
          <button className="button solo-primary"><Plus size={16} aria-hidden="true" />{t('Criar campanha', 'Create campaign')}</button>
          <label className="solo-map-grid-option"><input type="checkbox" checked={icemarkReputation}
            onChange={event => setIcemarkReputation(event.currentTarget.checked)} />
            {t('Reputação de Icemark', 'Icemark reputation')}</label>
        </form>
        <div className="solo-library-import">
          <label className="field">{t('Importar campanha', 'Import campaign')}
            <input type="file" accept=".json,application/json" onChange={event => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void importFile(file)
            }} />
          </label>
        </div>
        </div>
        {campaign && <div className="solo-actions">
          <button type="button" className="button" onClick={() => offer(campaign)}><Download size={15} aria-hidden="true" />
            {t('Exportar campanha', 'Export campaign')}</button>
          <button type="button" className="button" onClick={async () => {
            const suffix = t(' (cópia)', ' (copy)')
            const copied = await transact(data => copyCampaign(data, campaign, campaign.name.slice(0, 100 - suffix.length) + suffix, makeId))
            if (copied) setTab('play')
          }}>{t('Duplicar campanha', 'Duplicate campaign')}</button>
          <button type="button" className="button" onClick={() => void transact(data => ({ ...replace(data, { ...campaign, archived: true }), active: undefined }))}>
            <FolderArchive size={16} aria-hidden="true" />{t('Arquivar campanha', 'Archive campaign')}</button>
          <button type="button" className="button solo-danger" onClick={() => setDeleting(campaign.id)}>
            <Trash2 size={16} aria-hidden="true" />{t('Excluir campanha', 'Delete campaign')}</button>
        </div>}
        {library.campaigns.some(entry => entry.archived) && <ul className="solo-records solo-archived" aria-label={t('Campanhas arquivadas', 'Archived campaigns')}>
          {library.campaigns.filter(entry => entry.archived).map(entry => <li key={entry.id}>
            <strong>{entry.name}</strong>
            <div className="solo-actions">
              <button type="button" className="button" onClick={async () => {
                if (await transact(data => replace(data, { ...entry, archived: false }, entry.id))) setTab('play')
              }}>{t('Desarquivar', 'Unarchive')}</button>
              <button type="button" className="button" onClick={() => offer(entry)}>{t('Exportar', 'Export')}</button>
              <button type="button" className="button solo-danger" onClick={() => setDeleting(entry.id)}
                aria-label={t('Excluir campanha ', 'Delete campaign ') + entry.name}>{t('Excluir', 'Delete')}</button>
            </div>
          </li>)}
        </ul>}
      </div>
    </details>
    {stored.issue && <p className="warning" role="alert">{stored.issue === 'unreadable'
      ? t('O arquivo local de campanhas não pôde ser lido. O navegador preservou os dados originais.',
        'The local campaign library could not be read. The browser preserved the original data.')
      : t('O armazenamento local está indisponível.', 'Local storage is unavailable.')}</p>}
    {warning && <p className="warning" role="alert">{warning}</p>}
    {campaign && state && <>
      <div className="solo-navigation">
      <nav className="solo-tabs" aria-label={t('Áreas da Mesa Solo', 'Solo Table areas')}>
        {tabs.map(([id, pt, en, Icon]) => <button key={id} type="button" className="button" aria-pressed={tab === id}
          onClick={() => view(id)}><Icon aria-hidden="true" size={16} /><span>{t(pt, en)}{id === 'play' && state.pending
            ? <span aria-label={t('Procedimento pendente', 'Pending procedure')} className="solo-pending-dot" /> : null}</span></button>)}
      </nav>
      <CampaignStatus state={state} />
      {bleedingKey && <p className="warning" role="status">{t('Registrando perda de PV por Sangramento.', 'Recording HP lost to Bleeding.')}
        {warning && <button className="text-button" type="button" onClick={() => void settleBleeding()}>{t('Retomar registro', 'Resume recording')}</button>}
      </p>}
      </div>
      {tab === 'play' && <PlayArea key={campaign.id} state={state} heroes={heroes} send={send} saveTactical={saveTactical} acceptRecruit={acceptRecruit} startAttack={startAttack} finishAttack={finishAttack} startCast={startCast} finishCast={finishCast}
        journeyPreview={journeyPreview} confirmJourney={confirmJourney} confirmBreather={confirmBreather} confirmHarvest={confirmHarvest} confirmMeat={confirmMeat} buyGatheringTool={buyGatheringTool} confirmPickpocket={confirmPickpocket} finishRoomSearch={finishRoomSearch} settleTension={settleTension} rerollLuck={rerollLuck} beginWoundCare={beginWoundCare} confirmHazard={confirmHazard}
        requestedDestination={routeRequest?.campaign === campaign.id ? routeRequest.destination : undefined}
        onPlanDestination={destination => setRouteRequest(destination ? { campaign: campaign.id, destination } : undefined)}
        onCompany={() => view('company')} onWorld={() => view('world')} onInspect={inspectHero}
        onMarket={shoppers.length ? () => { setInspected(shoppers[0]!.id); setMarketOpen(true) } : undefined} />}
      {tab === 'company' && <Company key={campaign.id} state={state} heroes={heroes} send={send}
        importHero={file => void importFile(file, true)} exportHero={id => heroDownload(library, id)} inspectHero={inspectHero} onPlay={() => view('play')} onRewards={recipients.length ? () => setRewardOpen(true) : undefined} />}
      {tab === 'missions' && <Missions state={state} />}
      {tab === 'world' && <World key={campaign.id} state={state} send={send} onPlay={() => view('play')}
        plannedDestination={routeRequest?.campaign === campaign.id ? routeRequest.destination : undefined}
        onTravel={!state.pending && available(state).includes('travel') && heroes.some(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0 && (hero.speed ?? 0) > 0)
          ? destination => { setRouteRequest({ campaign: campaign.id, destination }); setTab('play') } : undefined} />}
      {tab === 'journal' && <Journal key={campaign.id} state={state} send={send} heroes={heroes} />}
    </>}
    {rewardOpen && campaign && state && <CampaignRewards key={campaign.id} campaign={campaign} state={state} heroes={heroes}
      recipients={recipients} close={() => setRewardOpen(false)} save={postRewards} />}
    {toDelete && <PlayDialog title={t('Excluir campanha', 'Delete campaign')} critical open onClose={() => setDeleting(undefined)}>
      <div className="solo-delete-confirm">
        <p>{t('Excluir permanentemente', 'Permanently delete')} <strong>{toDelete.name}</strong>?</p>
        <p>{t('As fichas da Companhia continuarão disponíveis. Exporte a campanha aqui se quiser guardar uma cópia.',
          'Company sheets will stay available. Export the campaign here if you want to keep a copy.')}</p>
        {warning && <p className="warning" role="alert">{warning}</p>}
        <div className="solo-actions">
          <button className="button" type="button" onClick={() => setDeleting(undefined)}>{t('Cancelar', 'Cancel')}</button>
          <button className="button" type="button" onClick={() => offer(toDelete)}>{t('Exportar cópia', 'Export copy')}</button>
          <button className="button solo-delete-submit" type="button" onClick={() => void removeCampaign()}>
            {t('Excluir definitivamente', 'Delete permanently')}</button>
        </div>
      </div>
    </PlayDialog>}
    {marketOpen && sheet && inspectedCharacter && changeSheet && shoppers.some(hero => hero.id === inspected) && <InventoryShopCatalog key={inspected}
      title={t('Mercado', 'Market')} state={sheet} sheet={inspectedCharacter} change={changeSheet} close={closeMarket}
      shopper={shoppers.length > 1 ? <label className="field">{t('Comprar para', 'Shop for')}
        <select value={inspected} onChange={event => setInspected(event.currentTarget.value)}>
          {shoppers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
        </select>
      </label> : <strong>{sheet.name}</strong>} />}
    {!marketOpen && sheet && inspected && <PlayDialog
      title={resting ? t('Descanso de ', 'Rest for ') + sheet.name : sheet.name || t('Ficha de personagem', 'Character sheet')} open wide className="solo-hero-dialog"
      onClose={() => setInspected(undefined)}>
      {!resting && <p className="solo-sheet-note quiet">{localInspection
        ? changeSheet ? t('Os ajustes são salvos na ficha local.', 'Changes are saved on the local sheet.')
          : t('Ficha local em consulta. Abra a Ficha para editar.', 'Local sheet preview. Open the Sheet to edit.')
        : t('Os ajustes são salvos nesta ficha da Companhia.', 'Changes are saved to this Company sheet.')}</p>}
      {localInspection && !changeSheet && <a className="solo-sheet-note" href="#ficha" target="_blank" rel="noopener">{t('Editar ficha local', 'Edit local sheet')}</a>}
      {warning && <p className="warning" role="alert">{warning}</p>}
      <div className="character-sheet solo-hero-sheet">
        {resting && inspectedCharacter ? <RestSheet state={sheet} sheet={inspectedCharacter} change={changeSheet} /> : <>
          {progressActions && inspectedCharacter && <PlayProgress state={sheet} sheet={inspectedCharacter}
            onXp={progressActions.xp} onAdvance={requiresCampaignXp ? advanceInCampaign : progressActions.advance} advanceGate={advanceGate} />}
          {renderSheet(sheet, changeSheet)}
        </>}
      </div>
    </PlayDialog>}
  </main>
}

function RestSheet({ state, sheet, change }: {
  state: Decisions; sheet: ReturnType<typeof deriveCharacter>; change?: (patch: Partial<Decisions>) => void | Promise<boolean>
}) {
  const t = useT()
  const ration = sheet.gear.lines.find(({ item }) => item.id === 'rations')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const consume = async () => {
    if (!ration?.carried || !change || saving) return
    const result = planInventoryChange(state, sheet, { id: ration.item.id, quantity: ration.quantity - 1, carried: ration.carried - 1 })
    if (result.error) {
      setMessage(t('Confira as rações na ficha.', 'Check rations on the sheet.'))
      return
    }
    setSaving(true)
    try {
      const saved = await change(result.patch)
      setMessage(saved === false ? t('Falha ao salvar o consumo.', 'Failed to save ration use.')
        : t('Uma ração consumida.', 'One ration consumed.'))
    } finally { setSaving(false) }
  }
  return <div className="solo-rest-sheet">
    <section className="solo-rest-food" aria-labelledby="solo-rest-food-heading">
      <span className="solo-rest-food-icon" aria-hidden="true"><Backpack size={21} /></span>
      <div>
        <h2 id="solo-rest-food-heading">{t('Alimentação', 'Food')}</h2>
        <p>{t('Rações na carga', 'Carried rations')} <strong>{ration?.carried ?? 0}</strong></p>
      </div>
      {change && <button type="button" className="button solo-primary" disabled={!ration?.carried || saving} onClick={() => void consume()}>
        {saving ? t('Salvando…', 'Saving…') : t('Consumir 1 ração', 'Consume 1 ration')}</button>}
      {message && <small role="status">{message}</small>}
    </section>
    <PlayResources state={state} sheet={sheet} change={change} confirmSteps showLuckRest />
  </div>
}


