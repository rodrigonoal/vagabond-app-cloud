import { LeaguePartyRoster } from './LeaguePartyRoster'
import { leagueCombatHero } from './combat-hero'
import { LeagueLayHands } from './LeagueLayHands'
import { gaseous } from './potion-time'
import { TravelSpellbook } from './LeagueSpellbook'
import { TravelProvision } from './LeagueProvision'
import { LeagueAlchemy } from './LeagueAlchemy'
import { prepareAlchemy } from './alchemy'
import { LeagueResume } from './LeagueResume'
import { PartyTransfer } from './PartyTransfer'
import { ReadyParty } from './ReadyParty'
import { Toast } from '../sheet/Toast'
import { routePath } from '../navigation'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { ClipboardPlus, Sunrise, Trash2, Trophy } from 'lucide-react'
import { deriveCharacter } from '@vagabond/domain/character'
import { availableCatalogCrafts } from '@vagabond/domain/crafting'
import { money } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { characterName } from '@vagabond/rulebook/character-names'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { ImportBackup } from '../sheet/ImportBackup'
import { GeneralCraft } from '../sheet/GeneralCraft'
import { TownEquipment } from './TownEquipment'
import { TownSupplies } from './TownSupplies'
import { PlayDialog } from '../sheet/PlayDialog'
import { AdvanceEditor } from '../sheet/PlayProgress'
import { useLanguage, useT } from '../sheet/language'
import { advanceLeagueHero, leagueAdvancement, leagueMaxLevel, withLeagueProgress } from './advancement'
import { usePartyAntitoxin } from './antitoxin'
import { leaguePoison } from './combat-conditions'
import { needsProfile } from './potion-time'
import { ResolvePotionBody } from './LeaguePotionShape'
import { LeagueRecovery, LeagueRecoveryResult } from './LeagueRecovery'
import { usePartyRecovery } from './recovery-potions'
import { eligiblePartyHero, partySaveKey, readPartySave, readRecovery, rememberParty, saveParty } from './party-save'
import type { PartySave } from './party-save'
import { TownRest } from './TownRest'
import { advanceTownTime, leagueDate, merchantShiftLuck } from './town-time'
import { TownMarket } from './TownMarket'
import { TownStudy } from './TownStudy'
import { strandedOutcome } from './stranded'
import { LeagueStranded } from './LeagueStranded'
import { LeagueRoad } from './LeagueRoad'
import { ExpeditionTreasure, useAccomplishments } from './ExpeditionGoals'
import { xpAccomplishments } from './expedition-xp'
import { LeagueCollapse } from './LeagueCollapse'
import { returnFromCollapse } from './exploration-clock'
import { reuniteDungeonCasualties } from './dungeon-resurrection'
import './ruinous-league.css'

const LeagueDungeon = lazy(() => import('./LeagueDungeon'))

export const leagueSheetPath = routePath('ficha')

type LeagueProps = { draft?: Decisions; title: string; offline?: 'pending' | 'ready' | 'unavailable' }

export function RuinousLeague(props: LeagueProps) {
  const [session, setSession] = useState({ revision: 0, external: false })
  function reload(external: boolean) {
    setSession(old => ({ revision: old.revision + 1, external }))
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if ((event.key === partySaveKey || event.key === null) && event.storageArea === localStorage) reload(true)
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  // Discard all drafts, including open confirmations, when another tab commits.
  return <LeagueSession key={session.revision} {...props} external={session.external} reload={reload} />
}

function LeagueSession({ draft, title, offline, external, reload }: LeagueProps & {
  external: boolean; reload: (external: boolean) => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [saved, setSaved] = useState(readPartySave)
  const [resuming, setResuming] = useState(!!saved.party?.heroes.length && !external)
  const [removingId, setRemovingId] = useState<number>()
  const [retry, setRetry] = useState<{ party?: PartySave; attempts: number }>()
  const [restore, setRestore] = useState(false)
  const [changedElsewhere, setChangedElsewhere] = useState(external)
  const recovery = useMemo(() => saved.error === 'invalid' ? readRecovery() : undefined, [saved])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [advanceIssue, setAdvanceIssue] = useState(false)
  const [equipmentId, setEquipmentId] = useState<number>()
  const [advancingId, setAdvancingId] = useState<number>()
  const [craftReceipt, setCraftReceipt] = useState<{ party: PartySave; hero: number; label: string }>()
  const [restOpen, setRestOpen] = useState(false)
  const source = useMemo(() => draft && deriveCharacter(draft), [draft])
  const party = saved.party
  const rolledBeast = party?.heroes.find(needsProfile)
  const inside = party?.exploration?.outside ? undefined : party?.exploration
  const pendingRoad = party?.road?.pending
  const stranded = party && strandedOutcome(party)
  const atTown = party?.distanceFromTown === 0 && !pendingRoad
  const firstResurrection = party?.heroes.reduce((earliest, { dungeonDeathDawn }) =>
    Math.min(earliest, dungeonDeathDawn ?? Infinity), Infinity) ?? Infinity
  const date = party && leagueDate(party.elapsedShifts)
  const heroes = useMemo(() => party?.heroes.map((hero) => ({ ...hero, sheet: deriveCharacter(hero.choices) })), [party])
  const cards = useRef<HTMLUListElement>(null)
  const [preparing, setPreparing] = useState<number>()
  const townRoster = useMemo(() => atTown && heroes?.length && !inside && !party?.battle
    ? heroes.map(hero => leagueCombatHero(hero)) : undefined, [atTown, heroes, inside, party?.battle])
  useEffect(() => {
    if (!townRoster?.some(hero => hero.id === preparing)) setPreparing(undefined)
  }, [townRoster, preparing])
  const active = townRoster?.find(({ id }) => id === preparing) ?? townRoster?.[0]
  const prepare = (id: number) => {
    const index = townRoster?.findIndex(hero => hero.id === id) ?? -1
    const card = cards.current?.children[index]
    if (!card) return
    setPreparing(id)
    card.querySelector('h3')?.focus({ preventScroll: true })
    const list = cards.current
    if (list) list.scrollLeft = index * list.clientWidth
    const tools = card.querySelector('.league-party-actions')
    if (tools && tools.getBoundingClientRect().top + 44 > window.innerHeight) {
      card.scrollIntoView({ block: 'nearest', inline: 'start' })
    }
  }
  const equippedHero = heroes?.find(h => h.id === equipmentId && !gaseous(h))
  const removingHero = heroes?.find(({ id }) => id === removingId)
  const advancingHero = heroes?.find(({ id }) => id === advancingId)
  const advance = advancingHero && leagueAdvancement(advancingHero.choices)
  const lastExpedition = party?.lastExpedition
  const conclusion = party?.exploration?.conclusion
  const completionDay = conclusion && leagueDate(conclusion.completedAt).day
  const waking = party?.heroes.filter(hero => hero.dungeonDeathDawn === firstResurrection)
    .map(hero => hero.choices.name.trim() || `#${hero.id}`).join(', ')
  const wait = party && firstResurrection < Infinity ? Math.max(0, firstResurrection - party.elapsedShifts) : 0
  const accomplishments = useAccomplishments()

  useEffect(() => {
    const raw = saved.raw
    if (!raw || !saved.party) return
    const timer = window.setTimeout(() => rememberParty(raw), 0)
    return () => window.clearTimeout(timer)
  }, [saved])

  const commit = (party?: PartySave) => {
    const result = saveParty(saved.raw, party)
    if (result.error === 'storage') {
      setRetry(current => ({ party, attempts: (current?.attempts ?? 0) + 1 }))
      return false
    }
    if (party ? result.party !== party : result.raw !== null) {
      reload(true)
      return false
    }
    setResuming(false)
    setAdvanceIssue(false)
    setChangedElsewhere(false)
    setSaved(result)
    return true
  }
  const addHero = (choices: Decisions) => {
    if (!party) return false
    const id = party.heroes.reduce((last, hero) => Math.max(last, hero.id), 0) + 1
    return commit({ ...party, heroes: [...party.heroes, { id, choices: withLeagueProgress(structuredClone(choices)) }] })
  }
  const reviseHero = (id: number, patch: Partial<Decisions>, shifts = 0, label?: string) => {
    const hero = party?.heroes.find((entry) => entry.id === id)
    if (!party || !hero) return false
    const choices = { ...hero.choices, ...patch }
    if (!eligiblePartyHero(choices, deriveCharacter(choices))) return false
    const changed = { ...party, heroes: party.heroes.map((entry) => entry.id === id ? { ...entry, choices } : entry) }
    const next = shifts === 0 ? changed : advanceTownTime(changed, shifts, { craft: id })
    if (shifts > 0 && next?.lastSickness?.hits.some(({ hero, fallen }) => hero === id && fallen)) {
      const interrupted = advanceTownTime(party, shifts)
      return !!interrupted && commit(interrupted)
    }
    if (!next || !commit(next)) return false
    if (label) setCraftReceipt({ party: next, hero: id, label })
    return true
  }

  const resume = resuming && party && <LeagueResume party={party} close={() => setResuming(false)} />
  const heroEligibility = t('Use uma ficha completa de nível 1 a 4.', 'Use a completed Level 1–4 character sheet.')
  return <main className="library-page ruinous-league" id="liga-ruinosa" tabIndex={-1}>
    <h1 className={resume ? 'sr-only' : undefined}>{title}</h1>
    {party && rolledBeast && !retry && <ResolvePotionBody key={rolledBeast.id} hero={rolledBeast} party={party} commit={commit} />}
    {!party?.battle && (!inside || inside.collapse) && resume}
    {changedElsewhere && <Toast severity="info" onDismiss={() => setChangedElsewhere(false)}>{t(
      'Outra aba atualizou a partida. Confira a situação antes de continuar.',
      'Another tab changed the save. Review the current situation before continuing.')}</Toast>}
    {offline && <Toast severity={offline === 'ready' ? 'success' : 'info'}>{offline === 'ready' ? t('Disponível offline.', 'Available offline.')
      : offline === 'pending' ? t('Preparando acesso offline…', 'Preparing offline access…')
        : t('O acesso offline está indisponível neste navegador.', 'Offline access is unavailable in this browser.')}</Toast>}
    {party && (party.battle || inside && !inside.collapse) && <Suspense fallback={<p role="status">{t('Carregando o mapa…', 'Loading the map…')}</p>}>
      <LeagueDungeon party={party} commit={commit} resume={resume} />
      <Button className="league-delete" onClick={() => setConfirmDelete(true)} startIcon={<Trash2 size={16} aria-hidden="true" />}>
        {t('Excluir partida local', 'Delete local save')}
      </Button>
    </Suspense>}
    {conclusion && <section className="league-town league-conclusion" aria-labelledby="league-conclusion-heading">
      <div>
        <h2 id="league-conclusion-heading"><Trophy size={21} aria-hidden="true" /> {t('Aventura concluída', 'Adventure complete')}</h2>
        <p>{t(`As ruínas se estabilizaram no dia ${completionDay}.`, `The ruins stabilized on day ${completionDay}.`)}</p>
      </div>
      <details>
        <summary>{t('Grupo na queda do Coração', 'Party when the Dungeonheart fell')}</summary>
        <ul>{conclusion.heroes.map(({ name, fallen }, index) => <li key={index}>
        {name} · {fallen ? t('Caído quando as ruínas se estabilizaram', 'Fallen when the ruins stabilized')
          : t('De pé quando as ruínas se estabilizaram', 'Standing when the ruins stabilized')}
      </li>)}</ul>
      </details>
    </section>}
    {inside?.collapse && party && <LeagueCollapse room={inside} heroes={party.heroes} recover={() => {
      const restored = returnFromCollapse(party)
      if (restored) commit(restored)
    }} />}
    {party && !party.battle && !inside && date && party.heroes.length > 0 && <div className="league-location">
      {atTown && <section className="league-town" aria-labelledby="league-town-heading">
        <header className="league-town-header">
          <h2 id="league-town-heading">Llerirell</h2>
          <p className="quiet">{t(`Dia ${date.day} · Jornada ${date.shift}`, `Day ${date.day} · Shift ${date.shift}`)}</p>
          <Button variant="outlined" aria-haspopup="dialog" onClick={() => setRestOpen(true)}>{t('Descansar', 'Rest')}</Button>
          {restOpen && <TownRest party={party} close={() => setRestOpen(false)} save={commit} />}
        </header>
        {waking && <div className="league-dawn">
          <Sunrise aria-hidden="true" />
          <div>
            <strong>{t('Ressurreição em Llerirell', 'Resurrection in Llerirell')} · {waking}</strong>
            <p>{wait ? t(`Amanhecer do dia ${leagueDate(firstResurrection).day} · ${wait} ${wait === 1 ? 'Jornada' : 'Jornadas'} de espera`,
              `Dawn of day ${leagueDate(firstResurrection).day} · Wait ${wait} ${wait === 1 ? 'Shift' : 'Shifts'}`)
              : t('Já amanheceu. Reúna o grupo.', 'Dawn has passed. Reunite the party.')}</p>
          </div>
          <Button variant="contained" onClick={() => {
            const restored = firstResurrection <= party.elapsedShifts ? reuniteDungeonCasualties(party)
              : advanceTownTime(party, firstResurrection - party.elapsedShifts)
            if (restored) commit(restored)
          }}>{wait ? t('Avançar até o amanhecer', 'Advance to dawn') : t('Reunir o grupo', 'Reunite party')}</Button>
        </div>}
        {party.lastDawn && <div className="league-dawn" role="status">
          <Sunrise aria-hidden="true" />
          <div>
            <strong>{t('De volta à vida', 'Back to life')}</strong>
            <p>{party.lastDawn.healing.map(({ name, restored }) => `${name} · 0 → ${restored} ${t('PV', 'HP')}`).join('  /  ')}</p>
          </div>
        </div>}
        {lastExpedition && <div className="league-expedition-summary">
          <div>
            <h3>{t('Tesouro coletado', 'Treasure collected')} · <ExpeditionTreasure expedition={lastExpedition} /></h3>
            {lastExpedition.marks.length > 0 && <ul>{lastExpedition.marks.map(mark =>
              <li key={mark} data-earned="true">{accomplishments[mark]} · +1 XP</li>)}</ul>}
            {!lastExpedition.marks.length && <p className="quiet">{t('Nenhuma meta de XP cumprida.', 'No XP goals met.')}</p>}
            <details>
              <summary>{t(`Última expedição · +${lastExpedition.marks.length} XP por herói`, `Last expedition · +${lastExpedition.marks.length} XP per Hero`)}</summary>
              <ul>{xpAccomplishments.filter(mark => !lastExpedition.marks.includes(mark)).map(mark => <li key={mark}>
                {accomplishments[mark]} · 0 XP
              </li>)}</ul>
              <p>{t('Cada meta vale uma vez por expedição. Só o resultado final de um teste conta após rerrolagens.',
                'Each goal counts once per expedition. After rerolls, only the final check counts.')}</p>
            </details>
          </div>
          <div>
            <h3>{t('Experiência do grupo', 'Party experience')} · +{lastExpedition.marks.length} XP</h3>
            {lastExpedition.awards?.map(({ name, before, after }, index) =>
              <p className="league-award" key={index}>{name || t('Herói', 'Hero')} <strong>{before} → {after} XP</strong></p>)}
            {heroes?.filter(hero => !hero.fallen && leagueAdvancement(hero.choices).available).map(hero =>
              <Button key={hero.id} variant="contained" onClick={() => setAdvancingId(hero.id)}>
                {hero.choices.name} · {t('Subir para o nível', 'Advance to Level')} {leagueAdvancement(hero.choices).level}
              </Button>)}
          </div>
        </div>}
      </section>}
      <LeagueRoad party={party} save={commit} equip={setEquipmentId} />
      {party.lastRecovery && (!atTown || party.lastRecovery.inTown) && <LeagueRecoveryResult receipt={party.lastRecovery}
        name={heroes?.find(({ id }) => id === party.lastRecovery?.hero)?.choices.name.trim() || `#${party.lastRecovery.hero}`} />}
      {party.lastRegeneration && <p role="status">{t('Regeneração', 'Regeneration')} · {party.lastRegeneration.healing.map(({ name, restored }) =>
        `${name} +${restored} ${t('PV', 'HP')}`).join(' · ')}</p>}
      {party.lastSickness && <p role="status">{t('Dano por enjoo', 'Sickness damage')} · {party.lastSickness.hits.map(({ name, damage, fallen }) =>
        `${name} −${damage} ${t('PV', 'HP')}${fallen ? t(' · morreu', ' · died') : ''}`).join(' · ')}</p>}
    </div>}
    {!party?.battle && !inside && <section className={townRoster ? 'league-preparation' : undefined} aria-labelledby="league-party-heading">
      <h2 id="league-party-heading" className={atTown && !heroes?.length ? 'sr-only' : undefined}>{atTown ? t('Preparar o grupo', 'Prepare the party') : t('Grupo', 'Party')}</h2>
      {party && !heroes?.length && atTown && <div className="league-arrival">
        <div><h3>{t('O que vocês vão trazer de volta?', 'What will you bring back?')}</h3>
          <p>{t('Saia de Llerirell, explore as ruínas e volte com o tesouro antes do desabamento.',
            'Leave Llerirell, explore the ruins and bring treasure home before the dungeon collapses.')}</p>
          <p>{t('Ao criar sua ficha, compre as armas no criador. Em Llerirell você compra suprimentos e poções.',
            'Buy weapons in the character builder. Llerirell sells supplies and potions.')}</p>
        </div>
        <ReadyParty accept={choices => commit({ ...party, heroes: choices.map((hero, index) => ({ id: index + 1, choices: hero })) })} />
      </div>}
      {townRoster && party && <LeaguePartyRoster members={party.heroes} heroes={townRoster} selected={active?.id}
        locked={false} select={prepare} preparing />}
      {atTown && !townRoster && <p className="league-copy-note">{t('Prepare um herói ou um grupo de nível 1 a 4. A Liga salva suas próprias cópias neste navegador.',
        'Prepare one Hero or a party at Levels 1–4. The League saves its own copies in this browser.')}</p>}
      {saved.error && <div className="league-save-error">
        <p role="alert">{saved.error === 'invalid' ? t('A partida local está ilegível ou é de outra versão.',
          'The local save is unreadable or uses a different version.') : t('O armazenamento local está indisponível.', 'Local storage is unavailable.')}</p>
        <Button variant="outlined" onClick={() => setSaved(readPartySave())}>{t('Tentar ler novamente', 'Retry loading')}</Button>
        {recovery && <Button variant="contained" onClick={() => setRestore(true)}>
          {t('Revisar cópia de recuperação', 'Review recovery copy')}</Button>}
        {saved.raw && <Button component="a" download="liga-ruinosa.json"
          href={'data:application/json;charset=utf-8,' + encodeURIComponent(saved.raw.replace(/[\uD800-\uDFFF]/gu,
            unit => '\\u' + unit.charCodeAt(0).toString(16)))}>{t('Baixar cópia original', 'Download original copy')}</Button>}
      </div>}
      {advanceIssue && <Toast severity="error" onDismiss={() => setAdvanceIssue(false)}>{t('A alteração não foi salva. Confira o armazenamento e tente novamente.',
        'The change was not saved. Check local storage and try again.')}</Toast>}
      {party && !heroes?.length && !atTown && <LeagueStranded party={party} save={commit} />}
      {heroes?.length === 0 && <p className="quiet">{t('O grupo está vazio.', 'The party is empty.')}</p>}
      {party && !!heroes?.length && <ul className="league-party" ref={cards} onScroll={townRoster ? event => {
        const { scrollLeft, clientWidth } = event.currentTarget
        const hero = townRoster[Math.round(scrollLeft / clientWidth)]
        if (hero) setPreparing(hero.id)
      } : undefined} aria-label={t('Heróis do grupo', 'Party Heroes')}>
        {heroes.map((hero) => {
          const { id, choices, sheet } = hero
          const current = currentResources(sheet, choices.tracking)
          const name = choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
          const crafts = atTown ? availableCatalogCrafts(choices, sheet).filter((item) => !item.relic) : []
          const treated = usePartyAntitoxin(party, id)
          const description = [sheet.ancestry, sheet.heroClass].flatMap((entry) => entry
            ? [titleCase(characterName(entry, choices.gender, english))] : []).join(' · ')
          return <li key={id}>
            <div><h3 tabIndex={townRoster ? -1 : undefined}>{name}</h3><span className="quiet">{description} · {t('Nível', 'Level')} {sheet.level}
              {hero.fallen && ` · ${hero.dungeonDeathDawn === undefined ? t('Morto', 'Dead')
                : hero.dungeonDeathDawn > party.elapsedShifts ? t('Ressuscita ao amanhecer', 'Returns at dawn')
                  : t('Aguarda em Llerirell', 'Waiting in Llerirell')}`}
              {!hero.fallen && choices.tracking?.regenerationPotion && ` · ${t('Regeneração', 'Regeneration')} Cd${choices.tracking.regenerationPotion.die}`}
              {!!choices.tracking?.castingHpSpent && t(` · −${choices.tracking.castingHpSpent} PV máximos até o Descanso`,
                ` · −${choices.tracking.castingHpSpent} maximum HP until Rest`)}
              {hero.sickness && !hero.fallen && t(' · Enjoado', ' · Sickened')}</span></div>
            <dl className="reference-facts league-hero-resources">
              <div><dt>{t('PV', 'HP')}</dt><dd>{current.hp ?? '—'} / {current.maxHp ?? '—'}</dd></div>
              {current.maxMana !== null && <div><dt>Mana</dt><dd>{current.mana} / {current.maxMana}</dd></div>}
              <div><dt>{t('Sorte', 'Luck')}</dt><dd>{current.luck ?? '—'} <small>({t('base', 'base')} {sheet.luck ?? '—'})</small></dd></div>
              <div><dt>{t('Saldo', 'Balance')}</dt><dd>{money(current.currency, english)}</dd></div>
              <div><dt>{t('Carga', 'Load')}</dt><dd>{sheet.gear.occupied} / {sheet.gear.capacity}</dd></div>
              <div><dt>XP</dt><dd>{choices.progress?.xp ?? 0}{sheet.level < leagueMaxLevel && ` / ${leagueAdvancement(choices).cost}`}</dd></div>
              {current.fatigue > 0 && <div><dt>{t('Fadiga', 'Fatigue')}</dt><dd>{current.fatigue}</dd></div>}
              {(choices.tracking?.counters?.study ?? 0) > 0 && <div><dt>{t('Dados de Estudo', 'Studied Dice')}</dt>
                <dd>{choices.tracking?.counters?.study}</dd></div>}
            </dl>
            <div className="league-party-actions">
              {!pendingRoad && !hero.fallen && !!leaguePoison(hero.sickness).length && <Button disabled={!treated}
                onClick={() => treated && commit(treated)}>{t('Beber Antitoxina', 'Drink Antitoxin')}</Button>}
              {!pendingRoad && !hero.fallen && <TravelProvision hero={hero} party={party} save={commit} />}
              {!pendingRoad && !hero.fallen && <LeagueAlchemy hero={hero} craft={command => {
                const next = prepareAlchemy(party, command)
                return !!next && commit(next)
              }} />}
              {!pendingRoad && !hero.fallen && <LeagueLayHands hero={id} party={party} save={commit} />}
              {!pendingRoad && !hero.fallen && <LeagueRecovery hero={hero} drink={(key, shape) => {
                const next = usePartyRecovery(party, id, key, party.recoveryRandom ?? crypto.getRandomValues(new Uint32Array(1))[0], shape)
                return !!next && commit(next)
              }} />}
              {atTown && <>
                <TownSupplies owner={id} party={party} save={commit} heroes={heroes} change={reviseHero} prepare={prepare} />
                <TownMarket state={choices} sheet={sheet} change={(patch) => reviseHero(id, patch)} />
                <TownStudy party={party} hero={hero} sheet={sheet} save={commit} />
                {!hero.fallen && !hero.stoneCurse && crafts.length > 0 && <GeneralCraft state={choices} sheet={sheet} items={crafts} luckPerShift={merchantShiftLuck(hero) ? 1 : 0}
                  change={(patch) => reviseHero(id, patch)} schedule={(patch, shifts, label) => reviseHero(id, patch, shifts, label)} />}
              </>}
              {!pendingRoad && <TravelSpellbook hero={hero} party={party} save={commit} />}
              {!pendingRoad && <PartyTransfer party={party} sender={id} save={commit} />}
              {!pendingRoad && <Button disabled={gaseous(hero)} aria-haspopup="dialog" aria-label={t(`Equipamento de ${name}`, `${name}’s equipment`)} onClick={() => {
                setEquipmentId(id)
              }}>{t('Equipamento', 'Equipment')}</Button>}
              {atTown && sheet.level < leagueMaxLevel && <Button aria-haspopup="dialog" aria-label={t(`Avançar ${name}`, `Advance ${name}`)}
                onClick={() => setAdvancingId(id)}>{t('Avançar', 'Advance')}</Button>}
              {(atTown || hero.fallen && !pendingRoad && !stranded && hero.dungeonDeathDawn === undefined) && <Button aria-haspopup="dialog" onClick={() => setRemovingId(id)}>
                {t(`Remover ${name} do grupo`, `Remove ${name} from the party`)}
              </Button>}
            </div>
            {craftReceipt?.party === party && craftReceipt.hero === id &&
              <small role="status">{t('Fabricou', 'Crafted')} · {craftReceipt.label}</small>}
          </li>
        })}
      </ul>}
      {townRoster && <p className="league-copy-note">{t(
        'Fichas de nível 1 a 4 · A Liga salva cópias neste navegador.',
        'Level 1–4 sheets · The League saves copies in this browser.')}</p>}
      {party && atTown && <div className="league-party-actions">
        {draft && source && eligiblePartyHero(draft, source) && <Button variant="contained" onClick={() => addHero(draft)}
          startIcon={<ClipboardPlus size={16} aria-hidden="true" />}>
          {t('Copiar ficha atual', 'Copy current sheet')}
        </Button>}
        <ImportBackup replace={false} validate={({ character, state }) => eligiblePartyHero(state, character) ? undefined : heroEligibility}
          onImport={({ state }) => addHero(state)} />
        <Button component="a" href={leagueSheetPath}>{t('Abrir criador de ficha', 'Open character builder')}</Button>
      </div>}
      {saved.raw !== null && <Button className="league-delete" onClick={() => setConfirmDelete(true)}
        startIcon={<Trash2 size={16} aria-hidden="true" />}>
        {t('Excluir partida local', 'Delete local save')}
      </Button>}
    </section>}
    {removingHero && party && !inside && !party.battle && (atTown || removingHero.fallen && !pendingRoad && !stranded && removingHero.dungeonDeathDawn === undefined) && <PlayDialog
      title={t('Remover herói?', 'Remove Hero?')} open onClose={() => setRemovingId(undefined)} footer={<>
        <Button onClick={() => setRemovingId(undefined)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" color="error" onClick={() => {
          if (commit({ ...party, lastHands: undefined, heroes: party.heroes.filter(({ id }) => id !== removingId) })) setRemovingId(undefined)
        }}>{t('Remover da Liga', 'Remove from League')}</Button>
      </>}>
      <p>{removingHero.choices.name} · {removingHero.choices.progress?.xp ?? 0} XP</p>
      <p>{t('Você perde o progresso e o equipamento desta cópia. A ficha original fica intacta.',
        'This copy loses its progress and equipment. Your original sheet stays intact.')}</p>
    </PlayDialog>}
    {advancingHero && advance && advance.cost !== null && <AdvanceEditor key={advancingHero.id} state={advancingHero.choices}
      sheet={advancingHero.sheet} close={() => setAdvancingId(undefined)} gate={{
        allowed: advance.available, explanation: t(`Custo do avanço: ${advance.cost} XP. Disponível: ${advance.xp} XP.`,
          `Advancement cost: ${advance.cost} XP. Available: ${advance.xp} XP.`) }} save={(selected) => {
        const updated = advanceLeagueHero(advancingHero.choices, selected)
        if (updated === advancingHero.choices || !reviseHero(advancingHero.id, updated)) setAdvanceIssue(true)
        setAdvancingId(undefined)
      }} />}
    {equippedHero && <TownEquipment key={equippedHero.id} state={equippedHero.choices} close={() => setEquipmentId(undefined)}
      save={patch => reviseHero(equippedHero.id, patch)} />}
    <PlayDialog title={t('Excluir partida local?', 'Delete local save?')} critical open={confirmDelete} onClose={() => setConfirmDelete(false)} footer={<>
      <Button onClick={() => setConfirmDelete(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" onClick={() => { if (commit()) setConfirmDelete(false) }}>{t('Excluir partida', 'Delete save')}</Button>
    </>}>
      <p>{t('Isso exclui o grupo da Liga e sua cópia de recuperação neste navegador.', 'This deletes the League party and its recovery copy in this browser.')}</p>
    </PlayDialog>
    {restore && recovery && <PlayDialog title={t('Restaurar a partida?', 'Restore save?')} critical open
      onClose={() => setRestore(false)} footer={<>
        <Button onClick={() => setRestore(false)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" onClick={() => { if (commit(recovery)) reload(false) }}>
          {t('Restaurar cópia', 'Restore copy')}</Button>
      </>}>
      <p>{recovery.heroes.map(hero => hero.choices.name).join(' · ')}</p>
      <p>{t(`Dia ${leagueDate(recovery.elapsedShifts).day} · Jornada ${leagueDate(recovery.elapsedShifts).shift}`,
        `Day ${leagueDate(recovery.elapsedShifts).day} · Shift ${leagueDate(recovery.elapsedShifts).shift}`)}</p>
      <p>{t('Esta cópia substituirá a partida ilegível. Cancele para baixar o arquivo original antes.',
        'This copy will replace the unreadable save. Cancel to download the original file first.')}</p>
    </PlayDialog>}
    {retry && <PlayDialog title={t('Alteração não salva', 'Change not saved')} critical open
      onClose={() => setRetry(undefined)} footer={<>
        <Button onClick={() => setRetry(undefined)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" onClick={() => { if (commit(retry.party)) reload(false) }}>
          {t('Tentar salvar novamente', 'Retry saving')}</Button>
      </>}>
      {retry.attempts > 1 && <p role="status">{t(`Tentativa ${retry.attempts} sem sucesso.`, `Attempt ${retry.attempts} failed.`)}</p>}
      <p role="alert">{t('Confira o espaço disponível e o acesso ao armazenamento deste navegador. A tentativa mantém a mesma decisão e os mesmos dados.',
        'Check available space and browser storage access. Retrying keeps the same decision and dice.')}</p>
    </PlayDialog>}
  </main>
}
