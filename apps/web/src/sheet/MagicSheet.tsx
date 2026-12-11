import { perkTitles, titleCase, traitTitles } from '@vagabond/rulebook/editorial-names'
import { alchemyRules, castingLimitReference, castingRules, deliveries, trinketRules, trinketSuggestions } from '@vagabond/rulebook/magic'
import { englishAlchemyRules, englishCastingRules, englishDeliveries, englishTrinketRules, englishTrinketSuggestions } from '@vagabond/rulebook/magic-en'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import { money } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/domain/choices'
import { lowestDifficulty } from '@vagabond/domain/gear'
import { EditorSection, RandomSelectField, RollButton, SelectField } from './controls'
import { englishSource, skillOptions } from './PeopleSheet'
import type { SheetProps } from './PeopleSheet'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { assignedSpellIds, SpellDetails, SpellPicker } from './SpellPicker'
import { alchemyKindName, FormulaDetails, FormulaText, FormulaTitle, useFormulaCatalogChoices } from './FormulaText'
import { CatalogChooser } from './CatalogChooser'
import { nightRpgPreview } from './night-rpg-preview'
import { referencePages } from './reference-routes'

const overlapOptions = [
  { id: 'class-replacement', pt: `Preservar a ${traitTitles['naturally-attuned']} no feitiço obrigatório e substituir a concessão da classe.`, en: 'Keep Naturally Attuned on the mandatory spell and replace the class grant.' },
  { id: 'elf-replacement', pt: 'Preservar o feitiço obrigatório da classe e substituir a concessão élfica.', en: 'Keep the mandatory class spell and replace the elven grant.' },
]
const secretOverlapOption = { id: 'class-replacement', pt: `Preservar ${perkTitles['magical-secret']} no feitiço obrigatório e substituir a concessão da classe.`, en: 'Keep Magical Secret on the mandatory spell and replace the class grant.' }
const multipleOverlapOption = { id: 'class-and-elf-replacement', pt: `Preservar ${perkTitles['magical-secret']} e substituir as concessões da classe e do elfo.`, en: 'Keep Magical Secret and replace the class and elven grants.' }

export function Magic({ state, sheet, knownSheet, change }: SheetProps & { knownSheet: Character }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  if (!sheet.spellSlots.length && !knownSheet.spells.length) return null
  const selected = new Set(sheet.spells.map(({ entry }) => entry.id))
  const assigned = assignedSpellIds(state, sheet)
  const fixedSpells = knownSheet.spells.filter(({ choiceSlot, temporary }) => !choiceSlot && !temporary)
  const classSlots = sheet.spellSlots.filter(({ id }) => id.startsWith('class-'))
  const needsDamage = (id: string) => {
    if (!sheet.heroClass?.casting?.damageBase || !id.startsWith('class-')) return false
    const otherChoices = classSlots.filter((slot) => slot.id !== id).map((slot) => state.spells[slot.id])
    const otherDamage = otherChoices.some((choice) => selected.has(choice) && spellById.get(choice)?.damageBase)
    const replacesDamage = Boolean(spellById.get(state.spells[id])?.damageBase)
    return !otherDamage && (replacesDamage || otherChoices.every(Boolean))
  }
  const slotsLeft = sheet.issues.filter(({ field }) => field === 'ancestryCastSkill' || field === 'elfSkill' || field.startsWith('spell-') && field !== 'spell-overlap').length
  const damagePending = sheet.issues.some(({ field }) => field === 'damage-base')
  const replacements = sheet.overlapSource === 'elf'
    ? [...overlapOptions, ...(sheet.multipleOverlap ? [multipleOverlapOption] : [])] : [secretOverlapOption]
  const rules = english ? englishCastingRules : castingRules
  const classSkill = sheet.heroClass?.casting?.skill
  const bestDifficulty = lowestDifficulty(sheet.skillList)?.difficulty
  // An empty selection uses the class skill without saving a manual override.
  const castingSkillChoices = classSkill ? [''] : bestDifficulty == null ? []
    : sheet.skillList.filter(({ difficulty }) => difficulty === bestDifficulty).map(({ id }) => id)
  const randomizeSkill = t('Sortear perícia', 'Randomize skill')
  const useClassSkill = classSkill ? t('Usar perícia da classe', 'Use class skill') : undefined
  const setSpell = (slot: string, id: string) => {
    const spells = { ...state.spells }
    if (id) spells[slot] = id
    else delete spells[slot]
    change({ spells })
  }
  return <EditorSection id="magia" issues={knownSheet.issues} blocked={!sheet.ancestry || !sheet.heroClass}
    title={t('Feitiços', 'Spells')} lead={slotsLeft ? `${slotsLeft} ${t('escolhas restantes', 'choices remaining')}` : undefined}>
    {damagePending && <p id="damage-base" className="quiet spell-requirement"><MechanicalText text={t('Pelo menos um feitiço de classe precisa ter base de dano.', 'At least one class spell must have a damage base.')} /></p>}
    {state.ancestry === 'elf' && <RandomSelectField id="elfSkill" label={t('Perícia de Conjuração', 'Casting skill')}
      value={sheet.elfSkill ?? ''} options={skillOptions(english)} randomLabel={randomizeSkill} randomChoices={castingSkillChoices} allowRepeat
      blank={useClassSkill}
      onChange={(id) => change({ elfSkill: id as Skill | '' })} />}
    {sheet.ancestry?.innateCasting?.chooseSkill && <RandomSelectField id="ancestryCastSkill"
      label={t('Perícia de Conjuração ancestral', 'Ancestry casting skill')} value={sheet.ancestryCastSkill ?? ''}
      options={skillOptions(english)} randomLabel={randomizeSkill} randomChoices={castingSkillChoices} allowRepeat
      blank={useClassSkill}
      onChange={(id) => change({ ancestryCastSkill: id ? id as Skill : undefined })} />}
    <div className="choice-list">{sheet.spellSlots.map(({ id, label, allowed, source }) => {
      const requireDamage = needsDamage(id)
      return <SpellPicker key={id} id={`spell-${id}`}
        label={english ? ({ ancestry: 'Ancestry spell', elf: 'Naturally Attuned spell', 'elf-replacement': 'Elven replacement spell', 'class-replacement': 'Class replacement spell' }[id] ?? `Class spell ${id.split('-').at(-1)}`) : label}
        value={state.spells[id] ?? ''}
        summary={knownSheet.spells.find(({ choiceSlot }) => choiceSlot === id)}
        summarySource={english ? englishSource(source) : source}
        descriptionId={damagePending && id.startsWith('class-') ? 'damage-base' : undefined}
        available={(entry) => allowed ? allowed.includes(entry.id) : (!requireDamage || Boolean(entry.damageBase)) &&
          (!selected.has(entry.id) || id === 'elf' && sheet.heroClass?.casting?.requiredSpell === entry.id)}
        canRoll={(entry) => Boolean(allowed?.includes(entry.id)) || !assigned.has(entry.id)}
        onChange={(value) => setSpell(id, value)} />
    })}</div>
    {sheet.overlap && <SelectField id="spell-overlap" label={t('Substituição de feitiço · decisão da mesa', 'Redundant spell · GM ruling')}
      value={sheet.overlapRuling ?? ''} options={replacements.map((option) => ({ id: option.id, name: t(option.pt, option.en) }))}
      onChange={(id) => change({ rulings: { ...state.rulings, 'spell-overlap': id } })} />}
    {fixedSpells.length > 0 && <>
      <h3 className="known-spells-heading">{t('Feitiços Aprendidos', 'Known Spells')}</h3>
      <div className="text-blocks known-spells">
        {fixedSpells.map((spell) => <SpellDetails key={spell.entry.id} spell={spell}
          source={english ? englishSource(spell.source) : spell.source} />)}
      </div>
    </>}
    <details className="reference casting-guidance"><summary>{t('Conjuração, Concentração e Formas de Entrega', 'Casting, Focus And Deliveries')}</summary>
      <div className="casting-rules">
        <section>
          <h3>{t('Como Conjurar', 'Casting A Spell')}</h3>
          {rules.slice(0, 3).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
          {sheet.castMax !== null && <p><MechanicalText text={t(castingLimitReference.pt, castingLimitReference.en)} /></p>}
        </section>
        <section>
          <h3>{t('Concentração e Duração', 'Focus And Duration')}</h3>
          {rules.slice(3, 6).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
        </section>
        <section>
          <h3>{t('Formas de Entrega', 'Deliveries')}</h3>
          {rules.slice(6).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
          <dl className="delivery-grid">{(english ? englishDeliveries : deliveries).map((delivery) => <div key={delivery.id}>
            <dt>{titleCase(delivery.name)} · <strong className="mechanic-key">{delivery.cost} Mana</strong></dt>
            <dd><MechanicalText text={delivery.description} />{delivery.upcast && <> <MechanicalText text={delivery.upcast} /></>}</dd>
          </div>)}</dl>
        </section>
        <section>
          <h3>{t('Focos de Conjuração', 'Casting Trinkets')}</h3>
          {(english ? englishTrinketRules : trinketRules).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
        </section>
      </div>
      <details className="reference"><summary>{t('Exemplos de Focos', 'Trinket Examples')}</summary>
        <dl className="delivery-grid">{(english ? englishTrinketSuggestions : trinketSuggestions).map(({ name, options }, index) => <div key={trinketSuggestions[index].name}>
          <dt>{titleCase(name)}</dt><dd>
            <RollButton label={t(`Foco ${name.toLocaleLowerCase('pt-BR')}`, `${name} trinket`)} dice="d20" describe={(result) => options[result - 1]} />
            <p>{options.join(', ')}</p>
          </dd>
        </div>)}</dl>
      </details>
    </details>
  </EditorSection>
}

export function Alchemy({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  if (!sheet.maxFormulas) return null
  const count = sheet.maxFormulas - sheet.formulas.length
  const formatFormula = (entry: typeof sheet.formulas[number]) => ({
    id: entry.id,
    name: displayName(language, entry),
    hint: [entry.kind && alchemyKindName(entry.kind, english), money(entry.price, english)].filter(Boolean).join(' · '),
  })
  const options = sheet.eligible.map(formatFormula).sort((a, b) => a.name.localeCompare(b.name, english ? 'en' : 'pt-BR'))
  const chosen = new Set(state.formulas)
  const formulaChoices = useFormulaCatalogChoices()
  const select = (index: number, id: string) => change({ formulas: Array.from({ length: Math.max(state.formulas.length, index + 1) },
    (_, slot) => slot === index ? id : state.formulas[slot] ?? '') })
  // In the chooser each chosen formula already shows as its own row; the list keeps only formulas from other sources.
  const knownFormulas = nightRpgPreview ? sheet.formulas.filter(({ id }) => !chosen.has(id)) : sheet.formulas
  return <EditorSection id="alquimia" issues={sheet.issues} title={t('Fórmulas alquímicas', 'Alchemical formulas')}
    lead={count ? `${count} ${t('escolhas restantes', 'choices remaining')}` : undefined}>
    <p id="formula-limit" className="quiet">{t('Valor máximo por fórmula', 'Maximum value per formula')} · {money(sheet.maxPrice, english)} · <a href={`#${referencePages.alchemy}`}>{t('Consultar alquimia', 'Browse alchemy')}</a></p>
    {sheet.craftLimit !== null && <p className="quiet">{t('Valor que Ofício permite fabricar por Jornada', 'Value Craft can make per Shift')} · {money(sheet.craftLimit, english)}</p>}
    <div className="choice-list formula-picker" id="formulas">{Array.from({ length: sheet.maxFormulas }, (_, index) => {
      const value = state.formulas[index] ?? ''
      const available = options.filter(({ id }) => id === value || !chosen.has(id))
      const current = sheet.formulas.find(({ id }) => id === value)
      if (current && !available.some(({ id }) => id === value)) available.unshift(formatFormula(current))
      return <div className="formula-picker" id={`formula-${index}`} key={index} data-selected-id={value}>
        {nightRpgPreview ? <CatalogChooser id={`formula-${index}-input`} label={`${t('Fórmula', 'Formula')} ${index + 1}`} kind="alchemy"
          value={value} randomLabel={t('Sortear fórmula', 'Randomize formula')} emptyText={t('Nenhuma fórmula elegível', 'No eligible formulas')}
          choices={formulaChoices([...sheet.eligible, ...(current && !sheet.eligible.includes(current) ? [current] : [])]
            .filter(({ id }) => available.some((option) => option.id === id)))}
          selected={current && <FormulaDetails key={current.id} entry={current} />}
          onChange={(id) => select(index, id)} />
        : <RandomSelectField id={`formula-${index}-input`} label={`${t('Fórmula', 'Formula')} ${index + 1}`}
          value={value} options={available} descriptionId="formula-limit" randomLabel={t('Sortear fórmula', 'Randomize formula')}
          blank={available.length ? undefined : t('Nenhuma fórmula elegível', 'No eligible formulas')}
          onChange={(id) => select(index, id)} />}
      </div>
    })}</div>
    {knownFormulas.length > 0 && <>
      <h3 className="known-spells-heading">{t('Fórmulas Conhecidas', 'Known Formulas')}</h3>
      <div className="text-blocks">
        {knownFormulas.map((entry) => <details key={entry.id}>
          <summary><FormulaTitle entry={entry} /><small>{money(entry.price, english)}</small></summary>
          <FormulaText entry={entry} />
        </details>)}
      </div>
    </>}
    <details className="reference"><summary>{t('Preparar e Usar Itens Alquímicos', 'Crafting And Using Alchemical Items')}</summary>
      {(english ? englishAlchemyRules : alchemyRules).map((rule) => <p key={rule}><MechanicalText text={rule} /></p>)}
    </details>
  </EditorSection>
}
