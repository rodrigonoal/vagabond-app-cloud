import { ReadyParty } from './ReadyParty'
import { Toast } from '../sheet/Toast'
import { routePath } from '../navigation'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import { ClipboardPlus, Trash2 } from 'lucide-react'
import { deriveCharacter } from '@vagabond/domain/character'
import { availableCatalogCrafts } from '@vagabond/domain/crafting'
import { money } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { characterName } from '@vagabond/rulebook/character-names'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { ImportBackup } from '../sheet/ImportBackup'
import { GeneralCraft } from '../sheet/GeneralCraft'
import { InventoryItemGroups, InventoryItemRow } from '../sheet/InventoryEquipControls'
import { InventoryShop } from '../sheet/InventoryShop'
import { PlayDialog } from '../sheet/PlayDialog'
import { AdvanceEditor } from '../sheet/PlayProgress'
import { displayName, useLanguage, useT } from '../sheet/language'
import { advanceLeagueHero, leagueAdvancement, leagueMaxLevel, withLeagueProgress } from './advancement'
import { usePartyAntitoxin } from './antitoxin'
import { leaguePoison } from './combat-conditions'
import { LeagueRecovery, LeagueRecoveryResult } from './LeagueRecovery'
import { usePartyRecovery } from './recovery-potions'
import { eligiblePartyHero, partySaveKey, readPartySave, saveParty } from './party-save'
import type { PartySave } from './party-save'
import { TownRest } from './TownRest'
import { advanceTownTime, leagueDate } from './town-time'
import { TownMarket } from './TownMarket'
import { TownStudy } from './TownStudy'
import { LeagueRoad } from './LeagueRoad'
import { xpAccomplishments } from './expedition-xp'
import { LeagueExplorationClocks } from './LeagueExplorationClocks'
import { returnFromCollapse } from './exploration-clock'
import { reuniteDungeonCasualties } from './dungeon-resurrection'
import './ruinous-league.css'

const preparationSupplies = ['rations', 'waterskin', 'torch-basic', 'lockpick', 'materials', 'antitoxin', 'potion-healing-i', 'potion-mana-i', 'potion-regeneration-i']
const LeagueDungeon = lazy(() => import('./LeagueDungeon'))

export const leagueSheetPath = routePath('ficha')

export function RuinousLeague({ draft, title, offline }: {
  draft?: Decisions; title: string; offline?: 'pending' | 'ready' | 'unavailable'
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [saved, setSaved] = useState(readPartySave)
  const [removingId, setRemovingId] = useState<number>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [writeIssue, setWriteIssue] = useState(false)
  const [equipmentId, setEquipmentId] = useState<number>()
  const [equipmentIssue, setEquipmentIssue] = useState(false)
  const [advancingId, setAdvancingId] = useState<number>()
  const [restOpen, setRestOpen] = useState(false)
  const source = useMemo(() => draft && deriveCharacter(draft), [draft])
  const party = saved.party
  const inside = party?.exploration?.outside ? undefined : party?.exploration
  const pendingRoad = party?.road?.pending
  const atTown = party?.distanceFromTown === 0 && !pendingRoad
  const firstResurrection = party?.heroes.reduce((earliest, { dungeonDeathDawn }) =>
    Math.min(earliest, dungeonDeathDawn ?? Infinity), Infinity) ?? Infinity
  const date = party && leagueDate(party.elapsedShifts)
  const heroes = useMemo(() => party?.heroes.map((hero) => ({ ...hero, sheet: deriveCharacter(hero.choices) })), [party])
  const equippedHero = heroes?.find(({ id }) => id === equipmentId)
  const removingHero = heroes?.find(({ id }) => id === removingId)
  const advancingHero = heroes?.find(({ id }) => id === advancingId)
  const advance = advancingHero && leagueAdvancement(advancingHero.choices)
  const lastExpedition = party?.lastExpedition
  const conclusion = party?.exploration?.conclusion
  const completionDay = conclusion && leagueDate(conclusion.completedAt).day
  const accomplishments = {
    quest: t('Concluiu a missão', 'Completed a quest'),
    failed: t('Resolveu um teste que falhou', 'Let a failed check resolve'),
    boss: t('Derrotou um chefe', 'Defeated a boss'),
    hindered: t('Passou num teste com Desvantagem', 'Passed a Hindered check'),
    discovery: t('Fez uma descoberta', 'Made a discovery'),
    treasure: t('Recolheu pelo menos 50 ouros em tesouro', 'Looted treasure worth at least 50 gold'),
  }

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === partySaveKey || event.key === null)) setSaved(readPartySave())
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  const commit = (party?: PartySave) => {
    const result = saveParty(saved.raw, party)
    const success = party ? result.party === party : result.raw === null && !!result.party
    setWriteIssue(!success)
    if (result.error !== 'storage') setSaved(result)
    return success
  }
  const addHero = (choices: Decisions) => {
    if (!party) return false
    const id = party.heroes.reduce((last, hero) => Math.max(last, hero.id), 0) + 1
    return commit({ ...party, heroes: [...party.heroes, { id, choices: withLeagueProgress(structuredClone(choices)) }] })
  }
  const reviseHero = (id: number, patch: Partial<Decisions>, shifts = 0) => {
    const hero = party?.heroes.find((entry) => entry.id === id)
    if (!party || !hero) return false
    const choices = { ...hero.choices, ...patch }
    if (!eligiblePartyHero(choices, deriveCharacter(choices))) return false
    const changed = { ...party, heroes: party.heroes.map((entry) => entry.id === id ? { ...entry, choices } : entry) }
    const next = shifts === 0 ? changed : advanceTownTime(changed, shifts)
    if (shifts > 0 && next?.lastSickness?.hits.some(({ hero, fallen }) => hero === id && fallen)) {
      const interrupted = advanceTownTime(party, shifts)
      return !!interrupted && commit(interrupted)
    }
    return !!next && commit(next)
  }

  const heroEligibility = t('Use uma ficha completa de nível 1 a 4.', 'Use a completed Level 1–4 character sheet.')
  return <main className="library-page ruinous-league" id="liga-ruinosa" tabIndex={-1}>
    <h1>{title}</h1>
    {offline && <Toast severity={offline === 'ready' ? 'success' : 'info'}>{offline === 'ready' ? t('Disponível offline.', 'Available offline.')
      : offline === 'pending' ? t('Preparando acesso offline…', 'Preparing offline access…')
        : t('O acesso offline está indisponível neste navegador.', 'Offline access is unavailable in this browser.')}</Toast>}
    {conclusion && <section className="league-town" aria-labelledby="league-conclusion-heading">
      <h2 id="league-conclusion-heading">{t('Aventura concluída', 'Adventure complete')}</h2>
      <p>{t(`As ruínas se estabilizaram no dia ${completionDay}.`, `The ruins stabilized on day ${completionDay}.`)}</p>
      <ul>{conclusion.heroes.map(({ name, fallen }, index) => <li key={index}>
        {name} · {fallen ? t('Caído quando as ruínas se estabilizaram', 'Fallen when the ruins stabilized')
          : t('De pé quando as ruínas se estabilizaram', 'Standing when the ruins stabilized')}
      </li>)}</ul>
    </section>}
    {party && (party.battle || inside && !inside.collapse) && <Suspense fallback={<p role="status">{t('Carregando o mapa…', 'Loading the map…')}</p>}>
      <LeagueDungeon party={party} commit={commit} writeIssue={writeIssue} />
      {writeIssue && <Toast severity="error" onDismiss={() => setWriteIssue(false)}>{t('A alteração não foi salva.', 'The change was not saved.')}</Toast>}
      <Button className="league-delete" onClick={() => setConfirmDelete(true)} startIcon={<Trash2 size={16} aria-hidden="true" />}>
        {t('Excluir partida local', 'Delete local save')}
      </Button>
    </Suspense>}
    {inside?.collapse && party && <section className="league-town" aria-labelledby="league-collapse-heading">
      <h2 id="league-collapse-heading">{t('Desabamento', 'Collapse')}</h2>
      <LeagueExplorationClocks progress={inside.progress} />
      <p>{t('O grupo ressuscita em Llerirell no próximo amanhecer.', 'The party will rise in Llerirell at the next dawn.')}</p>
      <Button variant="contained" onClick={() => {
        const restored = returnFromCollapse(party)
        if (restored) commit(restored)
      }}>{t('Avançar até o amanhecer', 'Advance to dawn')}</Button>
      {writeIssue && <Toast severity="error" onDismiss={() => setWriteIssue(false)}>{t('A alteração não foi salva.', 'The change was not saved.')}</Toast>}
    </section>}
    {party && !party.battle && !inside && date && party.heroes.length > 0 && <div className="league-location">
      {atTown && <section className="league-town" aria-labelledby="league-town-heading">
        <h2 id="league-town-heading">Llerirell</h2>
        <p className="quiet">{t(`Dia ${date.day} · Jornada ${date.shift}`, `Day ${date.day} · Shift ${date.shift}`)}</p>
        <Button variant="outlined" aria-haspopup="dialog" onClick={() => setRestOpen(true)}>{t('Descansar', 'Rest')}</Button>
        {firstResurrection < Infinity && <Button variant="outlined" onClick={() => {
          const restored = firstResurrection <= party.elapsedShifts ? reuniteDungeonCasualties(party)
            : advanceTownTime(party, firstResurrection - party.elapsedShifts)
          if (restored) commit(restored)
        }}>{t('Avançar até o amanhecer', 'Advance to dawn')}</Button>}
        {restOpen && <TownRest party={party} close={() => setRestOpen(false)} save={commit} />}
        {lastExpedition && <details className="league-expedition-summary">
          <summary>{t(`Última expedição · +${lastExpedition.marks.length} XP por herói`, `Last expedition · +${lastExpedition.marks.length} XP per Hero`)}</summary>
          {lastExpedition.marks.length ? <ul>{xpAccomplishments.filter((mark) => lastExpedition.marks.includes(mark))
            .map((mark) => <li key={mark}>{accomplishments[mark]} · +1 XP</li>)}</ul>
            : <p>{t('Nenhuma meta do Questionário de XP atingida.', 'No XP Questionnaire accomplishments this expedition.')}</p>}
        </details>}
      </section>}
      <LeagueRoad party={party} save={commit} />
      {party.lastRecovery && <LeagueRecoveryResult receipt={party.lastRecovery}
        name={heroes?.find(({ id }) => id === party.lastRecovery?.hero)?.choices.name.trim() || `#${party.lastRecovery.hero}`} />}
      {party.lastRegeneration && <p role="status">{t('Regeneração', 'Regeneration')} · {party.lastRegeneration.healing.map(({ name, restored }) =>
        `${name} +${restored} ${t('PV', 'HP')}`).join(' · ')}</p>}
      {party.lastSickness && <p role="status">{t('Dano por enjoo', 'Sickness damage')} · {party.lastSickness.hits.map(({ name, damage, fallen }) =>
        `${name} −${damage} ${t('PV', 'HP')}${fallen ? t(' · morreu', ' · died') : ''}`).join(' · ')}</p>}
    </div>}
    {!party?.battle && !inside && <section aria-labelledby="league-party-heading">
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
      {atTown && <p className="league-copy-note">{t('Prepare um herói ou um grupo de nível 1 a 4. A Liga salva suas próprias cópias neste navegador.',
        'Prepare one Hero or a party at Levels 1–4. The League saves its own copies in this browser.')}</p>}
      {saved.error && <div className="league-save-error">
        <p role="alert">{saved.error === 'invalid' ? t('A partida local está ilegível ou é de outra versão.',
          'The local save is unreadable or uses a different version.') : t('O armazenamento local está indisponível.', 'Local storage is unavailable.')}</p>
        <Button variant="outlined" onClick={() => setSaved(readPartySave())}>{t('Tentar ler novamente', 'Retry loading')}</Button>
        {saved.raw && <Button component="a" download="liga-ruinosa.json"
          href={'data:application/json;charset=utf-8,' + encodeURIComponent(saved.raw)}>{t('Baixar cópia original', 'Download original copy')}</Button>}
      </div>}
      {writeIssue && <Toast severity="error" onDismiss={() => setWriteIssue(false)}>{t('A alteração não foi salva. Confira o armazenamento e tente novamente.',
        'The change was not saved. Check local storage and try again.')}</Toast>}
      {heroes?.length === 0 && <p className="quiet">{t('O grupo está vazio.', 'The party is empty.')}</p>}
      {party && !!heroes?.length && <ul className="league-party" aria-label={t('Heróis do grupo', 'Party Heroes')}>
        {heroes.map((hero) => {
          const { id, choices, sheet } = hero
          const current = currentResources(sheet, choices.tracking)
          const name = choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
          const crafts = atTown ? availableCatalogCrafts(choices, sheet).filter((item) => !item.relic) : []
          const treated = usePartyAntitoxin(party, id)
          const description = [sheet.ancestry, sheet.heroClass].flatMap((entry) => entry
            ? [titleCase(characterName(entry, choices.gender, english))] : []).join(' · ')
          return <li key={id}>
            <div><h3>{name}</h3><span className="quiet">{description} · {t('Nível', 'Level')} {sheet.level}
              {hero.fallen && ` · ${hero.dungeonDeathDawn === undefined ? t('Morto', 'Dead')
                : hero.dungeonDeathDawn > party.elapsedShifts ? t('Ressuscita ao amanhecer', 'Returns at dawn')
                  : t('Aguarda em Llerirell', 'Waiting in Llerirell')}`}
              {!hero.fallen && choices.tracking?.regenerationPotion && ` · ${t('Regeneração', 'Regeneration')} Cd${choices.tracking.regenerationPotion.die}`}
              {hero.sickness && !hero.fallen && t(' · Enjoado', ' · Sickened')}</span></div>
            <dl className="reference-facts league-hero-resources">
              <div><dt>{t('PV', 'HP')}</dt><dd>{current.hp ?? '—'} / {current.maxHp ?? '—'}</dd></div>
              {current.maxMana !== null && <div><dt>Mana</dt><dd>{current.mana} / {current.maxMana}</dd></div>}
              <div><dt>{t('Sorte', 'Luck')}</dt><dd>{current.luck ?? '—'} / {sheet.luck ?? '—'}</dd></div>
              <div><dt>{t('Saldo', 'Balance')}</dt><dd>{money(current.currency, english)}</dd></div>
              <div><dt>XP</dt><dd>{choices.progress?.xp ?? 0}{sheet.level < leagueMaxLevel && ` / ${leagueAdvancement(choices).cost}`}</dd></div>
              {current.fatigue > 0 && <div><dt>{t('Fadiga', 'Fatigue')}</dt><dd>{current.fatigue}</dd></div>}
              {(choices.tracking?.counters?.study ?? 0) > 0 && <div><dt>{t('Dados de Estudo', 'Studied Dice')}</dt>
                <dd>{choices.tracking?.counters?.study}</dd></div>}
            </dl>
            <div className="league-party-actions">
              {!pendingRoad && !hero.fallen && !!leaguePoison(hero.sickness).length && <Button disabled={!treated}
                onClick={() => treated && commit(treated)}>{t('Beber Antitoxina', 'Drink Antitoxin')}</Button>}
              {!pendingRoad && !hero.fallen && <LeagueRecovery hero={hero} drink={(key) => {
                const next = usePartyRecovery(party, id, key, party.recoveryRandom ?? crypto.getRandomValues(new Uint32Array(1))[0])
                return !!next && commit(next)
              }} />}
              {atTown && <>
                <InventoryShop state={choices} sheet={sheet} stock={preparationSupplies}
                  label={t(`Comprar suprimentos para ${name}`, `Buy supplies for ${name}`)} change={(patch) => reviseHero(id, patch)} />
                <TownMarket state={choices} sheet={sheet} change={(patch) => reviseHero(id, patch)} />
                <TownStudy party={party} hero={hero} sheet={sheet} save={commit} />
                {crafts.length > 0 && <GeneralCraft state={choices} sheet={sheet} items={crafts}
                  change={(patch) => reviseHero(id, patch)} schedule={(patch, shifts) => reviseHero(id, patch, shifts)} />}
              </>}
              {!pendingRoad && <Button aria-haspopup="dialog" aria-label={t(`Equipamento de ${name}`, `${name}’s equipment`)} onClick={() => {
                setEquipmentIssue(false)
                setEquipmentId(id)
              }}>{t('Equipamento', 'Equipment')}</Button>}
              {atTown && sheet.level < leagueMaxLevel && <Button aria-haspopup="dialog" aria-label={t(`Avançar ${name}`, `Advance ${name}`)}
                onClick={() => setAdvancingId(id)}>{t('Avançar', 'Advance')}</Button>}
              {(atTown || hero.fallen && !pendingRoad) && <Button aria-haspopup="dialog" onClick={() => setRemovingId(id)}>
                {t(`Remover ${name} do grupo`, `Remove ${name} from the party`)}
              </Button>}
            </div>
          </li>
        })}
      </ul>}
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
    {removingHero && party && !inside && !party.battle && (atTown || removingHero.fallen && !pendingRoad) && <PlayDialog
      title={t('Remover herói?', 'Remove Hero?')} open onClose={() => setRemovingId(undefined)} footer={<>
        <Button onClick={() => setRemovingId(undefined)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" color="error" onClick={() => {
          if (commit({ ...party, heroes: party.heroes.filter(({ id }) => id !== removingId) })) setRemovingId(undefined)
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
        if (updated === advancingHero.choices || !reviseHero(advancingHero.id, updated)) setWriteIssue(true)
        setAdvancingId(undefined)
      }} />}
    {equippedHero && <PlayDialog title={t('Equipamento do herói', 'Hero equipment')} open onClose={() => setEquipmentId(undefined)} wide>
      {equipmentIssue && <Toast severity="error" onDismiss={() => setEquipmentIssue(false)}>{t('A troca deixou o equipamento ou a carga inválidos.',
        'The change would leave the equipment or load invalid.')}</Toast>}
      {writeIssue && <Toast severity="error" onDismiss={() => setWriteIssue(false)}>{t('A troca não foi salva.', 'The change was not saved.')}</Toast>}
      <InventoryItemGroups gear={equippedHero.sheet.gear} hideEmpty>{(line) => <InventoryItemRow key={line.key}
        state={equippedHero.choices} sheet={equippedHero.sheet} change={(patch) => {
          setEquipmentIssue(!reviseHero(equippedHero.id, patch))
        }} line={line}>
        <span>{displayName(language, line.item)}{line.metal && ` · ${displayName(language, line.metal)}`}
          {line.carried === line.quantity ? ` ×${line.quantity}` : ` · ${line.carried}/${line.quantity} ${t('na carga', 'carried')}`}</span>
      </InventoryItemRow>}</InventoryItemGroups>
    </PlayDialog>}
    <PlayDialog title={t('Excluir partida local?', 'Delete local save?')} critical open={confirmDelete} onClose={() => setConfirmDelete(false)} footer={<>
      <Button onClick={() => setConfirmDelete(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" onClick={() => { if (commit()) setConfirmDelete(false) }}>{t('Excluir partida', 'Delete save')}</Button>
    </>}>
      <p>{t('Isso exclui o grupo salvo na Liga neste navegador.', 'This deletes the party saved in the League in this browser.')}</p>
      {writeIssue && <Toast severity="error" onDismiss={() => setWriteIssue(false)}>{t('Não foi possível excluir a partida.', 'The save could not be deleted.')}</Toast>}
    </PlayDialog>
  </main>
}
