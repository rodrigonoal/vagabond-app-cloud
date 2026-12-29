import { openQuickDice } from './QuickDiceRoller'
import { Toast } from './Toast'
import { routePath } from '../navigation'
import { useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { Ban, BicepsFlexed, BookOpen, Brain, CircleHelp, CircleX, Coins, Eye, EyeOff, FlaskConical, PawPrint, Sparkles } from 'lucide-react'
import { statusRules } from '@vagabond/rulebook/status'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { traitText } from '@vagabond/rulebook/draconic'
import { glossary } from '@vagabond/rulebook/glossary'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { potencyBonus } from '@vagabond/domain/attack-dice'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import { beingTypes, coin, money, skills, stats } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/domain/choices'
import { carriedCraftMaterials } from '@vagabond/domain/crafting'
import { emptyHands, equipInHand } from '@vagabond/domain/gear-actions'
import { creaturePerks } from '@vagabond/domain/play-creatures'
import { craftManaValue, formulaMaterialCost, hasAlchemyTools, planTransfiguration } from '@vagabond/domain/sheet-inventory'
import { currentResources, endTemporarySpells, spendStudiedDie } from '@vagabond/domain/sheet-tracking'
import type { SheetConditionId, SheetTracking } from '@vagabond/domain/sheet-tracking'
import { MerchantTransmutation } from './MerchantTransmutation'
import { focusIssue, Section, SelectField, TextBlocks } from './controls'
import { HelperText } from './HelperText'
import { MechanicalText } from './MechanicalText'
import { FormulaText, FormulaTitle } from './FormulaText'
import { englishSource } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { PlayVisibilityDialog } from './PlayVisibilityDialog'
import { usePlayPanelGrip } from './PlayDesktopGrid'
import { PlayRageButton } from './PlayRage'
import { PlayBeastRules } from './PlayWildShape'
import { SpellPicker } from './SpellPicker'
import { SpellText } from './SpellText'
import { SpellTitle } from './SpellIndicators'
import { displayName, englishSkills, englishStats, localizedSkillList, useLanguage, useT } from './language'
import { BookPages } from './BookPages'
import { creatureReferencePages } from './reference-routes'
import { PerkPurposeIcons } from './PerkIndicators'
import { AttributeHint, ruleHintHoverDelay, SkillLabel, skillHelpText } from './SheetLabels'
import { playTalentVisibility } from './perk-play-visibility'
import type { PlayTalentVisibility } from './perk-play-visibility'
import { perkAcquisition, perkSourceText } from './perk-text'
import { PlayHandEquipment } from './InventoryEquipControls'
import { PlayCapabilityNotes } from './PlayCapabilityNotes'

const perkCreatureUse = { conjurer: 'summon', familiar: 'familiar', 'animal-companion': 'companion' } as const

export function PlaySkills({ sheet, desktop, conditions, canRoll }: { canRoll?: boolean; sheet: Character; desktop: boolean; conditions: ReadonlySet<SheetConditionId> }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const automaticFailure = t('Falha automática', 'Automatic failure')
  const sortedSkills = localizedSkillList(language, sheet.skillList)
  const list = <ul className="play-skill-list" style={{ '--skill-column-rows': Math.ceil(sortedSkills.length / 2) } as CSSProperties}>
    {sortedSkills.map((skill) => <li key={skill.id}>
      <HelperText toggle interactive={false} hoverDelay={ruleHintHoverDelay} text={<>
        {conditions.has('incapacitated') && (skill.stat === 'might' || skill.stat === 'dexterity') && <p><strong>{automaticFailure}</strong></p>}
        <p><MechanicalText interactive={false} text={skillHelpText(language, skill.id, skill.text)} /></p>
        {skill.base !== null && <p>{t('Atributo', 'Stat')} · {(english ? englishStats : stats)[skill.stat]} {sheet.attributes[skill.stat]}
          {' · '}{skill.trained ? t('Treinada', 'Trained') : t('Sem treino', 'Untrained')}
          {skill.trained && ` · ${skill.base} → ${skill.difficulty}`}</p>}
        {conditions.has('confused') && <p>{t('Confuso · Desvantagem no Teste.', 'Confused · Hinder on the Check.')}</p>}
        {skill.socialCrit !== undefined && <p><MechanicalText interactive={false} text={t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} /> · {skill.socialCrit}+</p>}
        {skill.id === 'detect' && sheet.ancestry?.id === 'ratman' && <p>{t('Vantagem pelo olfato. Reconheça cheiros familiares e siga rastros de odor.', 'Favor when using smell. Recognize familiar scents and follow scent trails.')}</p>}
        {skill.id === 'craft' && <p><MechanicalText interactive={false} text={t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} /> · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}</p>}
        {skill.sources.length > 0 && <small className="quiet">{skill.sources.map((source) => english ? englishSource(source) : source).join(' · ')}</small>}
        <PlayCapabilityNotes sheet={sheet} surface={skill.id} />
        <BookPages pages={[20, 21]} />
      </>}>
        <button type="button" className="play-skill-help">
          <SkillLabel name={skill.name} stat={skill.stat} trained={skill.trained} emphasized />
        </button>
      </HelperText>
      {conditions.has('incapacitated') && (skill.stat === 'might' || skill.stat === 'dexterity')
        ? <span className="skill-failure" role="img" title={automaticFailure} aria-label={automaticFailure}><CircleX size={16} aria-hidden="true" /></span>
        : !canRoll || skill.difficulty == null ? <span className="skill-difficulty">{skill.difficulty ?? '—'}</span>
        : <button type="button" className="skill-difficulty skill-roll"
          aria-label={t(`Rolar ${skill.name} · ${skill.difficulty}+`, `Roll ${skill.name} · ${skill.difficulty}+`)}
          onKeyDown={event => { if (event.repeat) event.preventDefault() }}
          onClick={event => event.detail < 2 && openQuickDice([{ sides: 20, count: 1, edge: conditions.has('confused') ? 'hinder' : undefined }],
            undefined, { title: skill.name, illustration: sheet.heroClass?.id, difficulty: skill.difficulty, immediate: true })}>{skill.difficulty}+</button>}
    </li>)}
  </ul>
  return <Section id="pericias-jogo" title={t('Perícias', 'Skills')}>
    {(conditions.has('confused') || conditions.has('incapacitated')) && <ul className="play-rule-notes play-skill-notes"
      aria-label={t('Modificadores de Perícia', 'Skill modifiers')}>
      {conditions.has('confused') && <li data-condition="confused"><strong><Brain size={14} aria-hidden="true" />
        {statusRules.confused[language].name}</strong> · {t('Desvantagem nos Testes de perícia.', 'Hinder on Checks.')}</li>}
      {conditions.has('incapacitated') && <li data-condition="incapacitated"><strong><Ban size={14} aria-hidden="true" />
        {statusRules.incapacitated[language].name}</strong> · {t('Falha automática em Testes de Força e Destreza.', 'Automatically fail Might and Dexterity Checks.')}</li>}
    </ul>}
    {desktop ? <div className="play-skill-table">{list}</div> : <details className="reference play-skill-toggle">
      <summary>{t('Todas as perícias', 'All skills')}</summary>{list}
    </details>}
  </Section>
}

export function PlayMagic({ sheet, castMax, openCalculator, calculatorBlocker, heldEquipment, conditionHelp, imbueAction, hexAction, tracking, onTrackingChange }: {
  sheet: Character; castMax: number | null; openCalculator?: () => void; calculatorBlocker?: string
  imbueAction?: ReactNode; hexAction?: ReactNode
  heldEquipment?: { state: SheetProps['state']; change: SheetProps['change'] }
  conditionHelp?: string
  tracking?: SheetTracking; onTrackingChange?: (tracking: SheetTracking) => void
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  const pickerId = useId()
  const calculator = useRef<HTMLButtonElement>(null)
  const [study, setStudy] = useState<string>()
  const [ending,setEnding]=useState(false)
  const [original,setOriginal]=useState<SheetTracking>()
  const submitted=useRef(false)
  const openStudy=(end:boolean)=>{
    submitted.current=false
    setOriginal(tracking)
    if(end)setEnding(true)
    else setStudy('')
  }
  const [remedy, setRemedy] = useState<string>()
  const supplemental = tracking?.lastSupplementalCast
  const supplementalSpell = supplemental && spellById.get(supplemental.extra)
  const pageMaster = sheet.heroClass?.id === 'wizard' && !!onTrackingChange
  const available = ({ id }: { id: string }) => !sheet.spells.some(({ entry }) => entry.id === id)
  const learn = () => {
    if (!study || !available({ id: study }) || !pageMaster || !spellById.has(study)) return
    const payment = spendStudiedDie(tracking)
    if (!payment || submitted.current || original!==tracking) return
    submitted.current=true
    onTrackingChange?.({ ...payment, temporarySpells: [...payment.temporarySpells ?? [], study] })
    setStudy(undefined)
  }
  return <Section id="magia-jogo" title={t('Feitiços', 'Spells')} lead={(openCalculator || imbueAction || hexAction) &&
    <span className="play-heading-actions play-spell-actions">
      {imbueAction}
      {hexAction}
      {pageMaster && (tracking?.counters?.study ?? 0) > 0 && <button className="play-calculator-button" type="button"
        aria-haspopup="dialog" onClick={() => openStudy(false)}><BookOpen size={16} aria-hidden="true" />
        {t('Estudar feitiço', 'Study a spell')}
      </button>}
      {calculatorBlocker && heldEquipment && <button type="button" className="icon-action" aria-haspopup="dialog"
        aria-label={t('Por que não posso conjurar?', 'Why is casting blocked?')}
        onClick={() => setRemedy(calculatorBlocker)}>
        <CircleHelp size={17} aria-hidden="true" />
      </button>}
      {openCalculator && <button ref={calculator} className="play-calculator-button play-magic-calculator" type="button" aria-haspopup="dialog"
        disabled={!!calculatorBlocker} title={calculatorBlocker}
        onClick={() => openCalculator()}>
        <Sparkles size={17} aria-hidden="true" />{t('Conjurar', 'Cast')}
      </button>}
    </span>
  }>
    {conditionHelp && <p className="quiet">{conditionHelp}{' '}
      <button type="button" className="text-button" onClick={() => focusIssue({ area: 'habilidades', field: 'estados-jogo-heading' })}>
        {t('Ver Estados', 'Review Conditions')}
      </button>
    </p>}
    {remedy && heldEquipment && <PlayHandEquipment {...heldEquipment} sheet={sheet} reason={calculatorBlocker ? remedy : undefined} close={() => {
      setRemedy(undefined)
      if (!calculatorBlocker) requestAnimationFrame(() => calculator.current?.focus({ preventScroll: true }))
    }} />}
    {castMax !== null && <p className="play-cast-limit"><HelperText toggle text={<>
      <p>{t('O custo deve caber neste limite e na Mana disponível.',
        'The cost must fit within this limit and your available Mana.')}</p>
      <p>{t('Limite da ficha', 'Sheet limit')} · {sheet.castMax ?? '—'}{castMax !== sheet.castMax && ` → ${castMax}`}</p>
      {sheet.countPerk('secret-of-mana') > 0 && <p>{t('Inclui Segredo da Mana.', 'Includes Secret of Mana.')}</p>}
    </>}><button type="button" className="play-metric-help">{t(glossary.casting.castMax, 'Max Mana per Spell')} <strong>{castMax}</strong></button></HelperText></p>}
    {sheet.countPerk('gish') > 0 && <p className="play-cast-limit">
      {t('Armas servem como Focos de Conjuração.', 'Weapons can serve as Casting Trinkets.')}
    </p>}
    {pageMaster && !!tracking?.temporarySpells?.length && <button type="button" className="text-button"
      onClick={() => openStudy(true)}>
      {t('Encerrar feitiços da Jornada', 'End Shift spells')}
    </button>}
    {ending&&tracking&&<PlayDialog title={t('Encerrar feitiços da Jornada','End Shift spells')} open onClose={()=>setEnding(false)} footer={<>
      <Button onClick={()=>setEnding(false)}>{t('Cancelar','Cancel')}</Button>
      <Button variant="contained" disabled={original!==tracking} onClick={()=>{
        if(submitted.current||original!==tracking)return
        submitted.current=true
        onTrackingChange?.(endTemporarySpells(tracking))
        setEnding(false)
      }}>{t('Confirmar','Confirm')}</Button>
    </>}>
      <p>{t('Remover os feitiços temporários e seus efeitos de Foco','Remove temporary spells and their Focus effects')} · {sheet.spells.filter(row=>row.temporary).map(({entry})=>displayName(language,entry)).join(', ')}</p>
    </PlayDialog>}
    {study !== undefined && <PlayDialog title={t('Mestre dos Grimórios', 'Page Master')} open onClose={() => setStudy(undefined)} footer={<>
      <Button onClick={() => setStudy(undefined)}>{t('Cancelar','Cancel')}</Button>
      <Button variant="contained" disabled={!study||original!==tracking} onClick={learn}>{t('Gastar 1 Dado de Estudo', 'Spend 1 Studied Die')}</Button>
    </>}>
      <p>{t('Dados de Estudo','Studied Dice')} · {tracking?.counters?.study} → {(tracking?.counters?.study??1)-1} · {t('Encerre manualmente ao fim da Jornada.','Clear manually at the end of the Shift.')}</p>
      <SpellPicker id={pickerId} label={t('Feitiço para esta Jornada', 'Spell for this Shift')} value={study}
        available={available} canRoll={() => false} onChange={setStudy} />
    </PlayDialog>}
    <div className="text-blocks known-spells">{sheet.spells.map(({ entry, source, casts, temporary, ancestryDeliveryDiscount }) => <details key={entry.id}>
      <summary><SpellTitle entry={entry} /><small>{temporary ? t('Até o fim da Jornada', 'Until the end of the Shift') : english ? englishSource(source) : source}</small></summary>
      <SpellText entry={entry} />
      {supplemental?.primary === entry.id && supplementalSpell && <p className="quiet">
        {t('Última Disciplina Extracurricular', 'Last Extracurricular effect')} · {displayName(language, supplementalSpell)}
      </p>}
      {Boolean(ancestryDeliveryDiscount) && <p className="quiet">
        {t('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.', 'Ancestry affinity: 1 Mana discount on Delivery.')}
      </p>}
      {casts.some(({ discount }) => discount) && <p className="quiet">
        <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} />
      </p>}
    </details>)}</div>
  </Section>
}

export function PlayAlchemy({ state, sheet, change }: Omit<SheetProps, 'change'> & { change?: SheetProps['change'] }) {
  const t = useT()
  const language = useLanguage()
  const field = useId()
  const [selected, setSelected] = useState<string>()
  const [created, setCreated] = useState<string>()
  const [useMana, setUseMana] = useState(false)
  const canSubstitute = sheet.countPerk('arcane-artisan') > 0 && (currentResources(sheet, state.tracking).mana ?? 0) > 0
  const manaContribution = canSubstitute && useMana ? 1 : 0
  const title = t('Fabricar', 'Craft')
  const formula = sheet.formulas.find(({ id }) => id === selected)
  const materials = carriedCraftMaterials(sheet)
  const plan = formula && planTransfiguration(state, sheet, formula.id, manaContribution)
  const errors = {
    invalid: t('Selecione uma fórmula conhecida.', 'Select a known formula.'),
    tools: t('Tenha ferramentas de alquimia na carga.', 'Carry Alchemy Tools to craft.'),
    mana: t('Mana insuficiente ou indisponível para fabricar.', 'Not enough available Mana to craft.'),
    materials: t('Materiais insuficientes na carga.', 'Not enough Materials in your carried gear.'),
    capacity: t('Espaços insuficientes na carga.', 'Not enough carrying slots.'),
    'unknown-load': t('Não foi possível calcular a carga para esta fabricação.', 'Could not calculate the load for this craft.'),
  }
  const canTransfigure = change && sheet.heroClass?.id === 'alchemist' && hasAlchemyTools(sheet)
    && materials + (canSubstitute ? craftManaValue : 0) >= formulaMaterialCost
  return sheet.formulas.length > 0 && <Section id="alquimia-jogo" title={t('Fórmulas alquímicas', 'Alchemical formulas')}
    lead={canTransfigure && <button className="play-calculator-button play-craft-button" type="button" aria-haspopup="dialog" onClick={() => {
      setCreated(undefined)
      setUseMana(false)
      setSelected('')
    }}><FlaskConical size={17} aria-hidden="true" />{title}</button>}>
    {created && <Toast severity="success">{t(`${created} adicionado ao inventário.`, `${created} added to inventory.`)}</Toast>}
    <div className="text-blocks">{sheet.formulas.map((entry) => <details key={entry.id}>
      <summary><FormulaTitle entry={entry} /></summary><FormulaText entry={entry} potency={potencyBonus(sheet.heroClass?.id, sheet.level)} />
    </details>)}</div>
    {canTransfigure && <PlayDialog title={title} mechanic="craft" open={selected !== undefined} onClose={() => setSelected(undefined)} footer={
      <Button variant="contained" disabled={!plan?.patch} onClick={() => {
        if (!plan?.patch || !formula) return
        change(plan.patch)
        setCreated(displayName(language, formula))
        setSelected(undefined)
      }}>{title}</Button>
    }>
      <SelectField id={field} label={t('Fórmula', 'Formula')} options={sheet.formulas.map((entry) => ({
        id: entry.id, name: displayName(language, entry),
      }))} value={selected ?? ''} onChange={setSelected} />
      <p className="transfiguration-cost">{t('Custo em materiais', 'Material cost')} · <strong>{money(formulaMaterialCost, language === 'en')}</strong></p>
      {formula && canSubstitute && <label className="check-field">
        <input type="checkbox" checked={useMana} onChange={(event) => setUseMana(event.currentTarget.checked)} />
        {t('Substituir 5 pratas em materiais por 1 Mana', 'Replace 5 silver in Materials with 1 Mana')}
      </label>}
      {formula && manaContribution > 0 && <p className="quiet">
        {t('Materiais a gastar', 'Materials to spend')} · {money(formulaMaterialCost - 5 * coin.silver, language === 'en')} + 1 Mana
      </p>}
      <p>{t('Materiais e ingredientes na carga', 'Carried materials and ingredients')} · <strong>{money(materials, language === 'en')}</strong></p>
      <div role="status" aria-atomic="true">
        {plan?.error && <Alert severity="error" role="none">{errors[plan.error]}</Alert>}
      </div>
    </PlayDialog>}
  </Section>
}

export function PlayTraits({ state, sheet, change, shape, incapacitated, registerCompanion, action, hasRestReminder }: Omit<SheetProps, 'change'> & {
  change?: SheetProps['change']; shape?: CreatureProfile; incapacitated: boolean; registerCompanion?: () => void; action?: ReactNode
  hasRestReminder?: boolean
}) {
  const language = useLanguage()
  const t = useT()
  const [showHidden, setShowHidden] = useState(false)
  const [managePerks, setManagePerks] = useState(false)
  const [transmuting, setTransmuting] = useState(false)
  const [transmuted, setTransmuted] = useState('')
  const canRage = change && sheet.heroClass?.id === 'barbarian'
  const canGrab = change && !sheet.gear.flyingHarpy && !shape && sheet.countPerk('bully') > 0
  const grabbed = sheet.gear.organicMaul
  const canTransmute = change && sheet.features.some(({ id }) => id === 'gold-sink')
  const companionAction = registerCompanion && sheet.countPerk(creaturePerks.companion) > 0
  const english = language === 'en'
  const ancestry = sheet.ancestry && displayName(language, sheet.ancestry)
  const heroClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const localize = (entry: Character['features'][number] | Character['perks'][number]['entry']) => ({
    name: displayName(language, entry), text: english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text,
  })
  const groupOrder = { class: 0, general: 1, ancestry: 2 }
  const perks = new Map<string, { name: string; text: string; group: keyof typeof groupOrder; origin?: string; level?: number;
    count: number; granted?: boolean; entry: Character['perks'][number]['entry']; visibility: PlayTalentVisibility;
    creatureUse?: typeof perkCreatureUse[keyof typeof perkCreatureUse] }>()
  for (const { entry, slot, decision } of sheet.perks) {
    const { group, level } = perkAcquisition(slot)
    const origin = group === 'ancestry' ? ancestry : group === 'class' ? heroClass : undefined
    const variant = decision?.variant
    const key = `${entry.id}:${variant ?? ''}:${group}`
    const previous = perks.get(key)
    if (previous) {
      previous.count++
      if (level && (!previous.level || level > previous.level)) previous.level = level
      continue
    }
    const localized = localize(entry)
    const chosenSpell = variant && entry.choice === 'spell' ? spellById.get(variant) : undefined
    const choice = !variant ? undefined : entry.choice === 'attribute' ? (english ? englishStats : stats)[variant as keyof typeof stats]
      : entry.choice === 'training' ? (english ? englishSkills[variant as Skill] : skills[variant as Skill]?.name)
        : chosenSpell ? displayName(language, chosenSpell) : entry.choice === 'being-type' ? t(beingTypes[variant as keyof typeof beingTypes], variant) : undefined
    const creatureUse = perkCreatureUse[entry.id as keyof typeof perkCreatureUse]
    perks.set(key, { ...localized, name: [localized.name, choice].filter(Boolean).join(' · '), group, origin, level, count: 1,
      granted: slot.startsWith('ancestry-'), entry, visibility: playTalentVisibility(entry.id, sheet, { variant }), creatureUse })
  }
  const entries = [
    ...sheet.traits.map((entry) => ({ id: `trait:${entry.id}`, name: displayName(language, entry),
      text: traitText(entry, sheet.draconicElement, english), source: ancestry, group: groupOrder.ancestry,
      indicator: <PerkPurposeIcons entry={entry} />,
      sortLevel: 0, visibility: playTalentVisibility(entry.id, sheet, { hasRestReminder }) })),
    ...sheet.features.map((entry) => ({ id: `feature:${entry.id}`, ...localize(entry), source: perkSourceText(language, heroClass, entry.level),
      indicator: <PerkPurposeIcons entry={entry} />,
      group: groupOrder.class, sortLevel: entry.level, visibility: playTalentVisibility(entry.id, sheet) })),
    ...[...perks].map(([id, perk]) => ({ id: `perk:${id}`, name: perk.count > 1 ? `${perk.name} ×${perk.count}` : perk.name,
      text: perk.text, source: perk.granted ? [t('Habilidade concedida', 'Granted perk'), perk.origin].filter(Boolean).join(' · ')
        : perkSourceText(language, perk.origin, perk.level),
      indicator: <PerkPurposeIcons entry={perk.entry} source />,
      group: groupOrder[perk.group],
      visibility: perk.visibility,
      related: perk.creatureUse && <p><a href={routePath(creatureReferencePages[perk.creatureUse])}>{t('Ver criaturas elegíveis', 'See eligible creatures')}</a></p>,
      sortLevel: perk.group === 'class' ? (perk.level ?? 1) : 0 })),
  ].sort((a, b) => a.group - b.group || a.sortLevel - b.sortLevel || a.name.localeCompare(b.name, language))
  const overrides = state.tracking?.perkVisibility
  const rows = entries.map((entry) => {
    const defaultHidden = entry.visibility !== 'Operational'
    return { ...entry, defaultHidden, hidden: overrides?.[entry.id] ?? defaultHidden }
  })
  const hiddenCount = rows.filter(({ hidden }) => hidden).length
  const manageLabel = t('Gerenciar habilidades', 'Manage perks')
  return entries.length > 0 && <Section id="habilidades-jogo" title={t('Habilidades', 'Perks')}
    lead={(canRage || canTransmute || change || hiddenCount > 0 || companionAction || action) && <span className="play-heading-actions">
      {canGrab && <button type="button" className="play-calculator-button play-grab-button" data-active={grabbed}
        disabled={incapacitated}
        title={grabbed ? undefined : t('Registre um Agarrão bem-sucedido contra um Ser do seu tamanho ou menor.',
          'Record a successful Grapple against a Being your Size or smaller.')}
        onClick={() => change({
          ...equipInHand(emptyHands, 'left'), tracking: { ...state.tracking, organicMaul: grabbed ? undefined : true },
        })}>
        <BicepsFlexed size={16} aria-hidden="true" />{grabbed ? t('Largar Inimigo', 'Release Enemy') : t('Agarrar Inimigo', 'Grab Enemy')}
      </button>}
      {canRage && <PlayRageButton state={state} sheet={sheet} change={change} disabled={incapacitated} />}
      {canTransmute && <button type="button" className="play-calculator-button" aria-haspopup="dialog" onClick={() => {
        setTransmuted('')
        setTransmuting(true)
      }}><Coins size={17} aria-hidden="true" />{t('Transmutar', 'Transmute')}</button>}
      {companionAction && <button className="play-calculator-button play-creature-heading-button" type="button" aria-haspopup="dialog"
        onClick={registerCompanion}><PawPrint size={16} aria-hidden="true" />{t('Companheiro Animal', 'Animal Companion')}</button>}
      {action}
      {change ? <button type="button" className="icon-action" aria-haspopup="dialog" aria-label={manageLabel} title={manageLabel}
        onClick={() => setManagePerks(true)}>{hiddenCount ? <><EyeOff size={18} aria-hidden="true" /> <small>{hiddenCount}</small></>
          : <Eye size={18} aria-hidden="true" />}</button>
        : hiddenCount > 0 && <button type="button" className="icon-action" aria-label={t('Mostrar habilidades ocultas', 'Show hidden perks')}
        aria-pressed={showHidden} onClick={() => setShowHidden(!showHidden)}>
        {showHidden ? <Eye size={18} aria-hidden="true" /> : <EyeOff size={18} aria-hidden="true" />}
      </button>}
    </span>}>
    {canTransmute && transmuted && <Toast severity="success">{t(`${transmuted} adicionado ao inventário.`, `${transmuted} added to inventory.`)}</Toast>}
    {shape && !change && <PlayBeastRules shape={shape} sheet={sheet} kind="abilities" />}
    <TextBlocks entries={showHidden ? rows.map((row) => ({ ...row, hidden: false })) : rows} />
    {change && <PlayVisibilityDialog title={manageLabel} open={managePerks} onClose={() => setManagePerks(false)}
      items={rows} onToggle={(id) => {
        const row = rows.find((entry) => entry.id === id)
        if (!row) return
        const next = { ...overrides }
        const hidden = !row.hidden
        if (hidden === row.defaultHidden) delete next[id]
        else next[id] = hidden
        setShowHidden(false)
        change({ tracking: { ...state.tracking, perkVisibility: Object.keys(next).length ? next : undefined } })
      }} footer={<>
        <Button onClick={() => { setShowHidden(!showHidden); setManagePerks(false) }}>
          {showHidden ? t('Voltar à seleção', 'Back to selection') : t('Consultar todas na ficha', 'View all on sheet')}
        </Button>
        {overrides && <Button onClick={() => {
          change({ tracking: { ...state.tracking, perkVisibility: undefined } })
          setShowHidden(false)
        }}>{t('Restaurar visibilidade padrão', 'Restore default visibility')}</Button>}
      </>} />}
    {canTransmute && transmuting && <MerchantTransmutation state={state} sheet={sheet} change={change}
      close={() => setTransmuting(false)} complete={(name) => {
        setTransmuted(name)
        setTransmuting(false)
      }} />}
  </Section>
}

export function PlayAttributes({ sheet, expanded }: { sheet: Character; expanded?: boolean }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const grip = usePlayPanelGrip('atributos-jogo')
  return <details open={expanded || undefined} id="atributos-jogo" className="sheet-section reference play-attributes">
    <summary><h2 {...grip}>{t('Atributos', 'Stats')}</h2></summary>
    <dl className="play-stats">{sheet.stats.map(({ id, name, value, base, bonuses }) =>
      <div key={id}><dt><AttributeHint stat={id} name={english ? englishStats[id] : name} detail={<>
        <p>{t('Base', 'Base')} · {base ?? '—'}</p>
        {bonuses.map(({ source, amount }, index) => <p key={index}>{english ? englishSource(source) : source} · +{amount}</p>)}
      </>} /></dt><dd>{value ?? '—'}</dd></div>)}</dl>
  </details>
}
