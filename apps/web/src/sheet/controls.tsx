import { navigateTo, routePath } from '../navigation'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  Activity, Backpack, Check, Dices, FlaskConical, Footprints, Gauge, IdCard, Minus, NotebookPen, Plus,
  ShieldHalf, Sparkles, Star, Swords, TrendingUp, Users, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Paper from '@mui/material/Paper'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import type { ComponentProps, ReactNode } from 'react'
import type { Area, Issue } from '@vagabond/domain/choices'
import { rollDice } from '@vagabond/rulebook/roll-dice'
import type { DiceExpression } from '@vagabond/rulebook/roll-dice'
import { useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { HelperText } from './HelperText'
import { usePlayPanelGrip } from './PlayDesktopGrid'
import { ChoiceField, ChoiceOption, Selection } from './Selection'

export type Option = { id: string; name: string; hint?: string; indicators?: ReactNode; titleIndicators?: ReactNode; disabled?: boolean }
export const integerOptions = (min: number, max: number): Option[] => Array.from({ length: max - min + 1 }, (_, index) => {
  const value = String(min + index)
  return { id: value, name: value }
})
type CreationDie = DiceExpression
type OptionRoll = { dice: CreationDie; iconOnly?: boolean; onSelect?: (value: string) => void; option: (result: number) => string | undefined; draw?: () => number }
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
export const contains = (text: string, search: string) => fold(text).includes(fold(search.trim()))

function useValueFlash(value: string) {
  const target = useRef<HTMLElement>(null)
  const previous = useRef(value)
  useEffect(() => {
    if (previous.current === value) return
    previous.current = value
    if (!value || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const flash = target.current?.animate?.([{ backgroundColor: 'var(--warm)' }, { backgroundColor: 'transparent' }], 520)
    return () => flash?.cancel()
  }, [value])
  return useCallback((element: HTMLElement | null) => { target.current = element }, [])
}

export function RollButton({ label, dice, onRoll, describe, disabled, draw, iconOnly }: {
  label: string; dice: CreationDie; onRoll?: (result: number) => void; describe?: (result: number) => string | undefined; disabled?: boolean; draw?: () => number; iconOnly?: boolean
}) {
  const t = useT()
  const [result, setResult] = useState<number>()
  const description = result === undefined ? undefined : describe?.(result)
  return <div className="dice-control">
    <button className="dice-button" type="button" disabled={disabled} data-icon-only={iconOnly || undefined}
      aria-label={t(`Rolar ${dice} · ${label}`, `Roll ${dice} · ${label}`)} onClick={() => {
        const value = draw ? draw() : rollDice(dice).value
        if (describe) setResult(value)
        onRoll?.(value)
      }}><Dices aria-hidden="true" size={17} />{!iconOnly && dice}</button>
    {describe && <small className="rolled-suggestion" role="status">{description}</small>}
  </div>
}

export function SelectField({ id, label, labelContent, value, options, onChange, blank, disabled = false, descriptionId, roll,
  catalog = false, hideUnavailableOption = false, menuMaxHeight, searchable }: {
  id: string; label: string; labelContent?: ReactNode; value: string; options: Option[]; onChange: (value: string) => void; blank?: string;
  disabled?: boolean; descriptionId?: string; roll?: OptionRoll; catalog?: boolean; hideUnavailableOption?: boolean; menuMaxHeight?: string
  searchable?: boolean
}) {
  const invalidValue = value && !options.some((option) => option.id === value)
  const t = useT()
  const flash = useValueFlash(value)
  const choices: Option[] = [{ id: '', name: blank ?? t('Selecione', 'Select') }, ...options]
  if (invalidValue) choices.splice(1, 0, { id: value, name: t('Escolha anterior indisponível', 'Previous choice unavailable') })
  const optionTitle = (option: Option) => option.titleIndicators
    ? <span className="marked-title"><span>{option.name}</span>{option.titleIndicators}</span> : option.name
  const semantic = catalog || options.some(({ indicators, titleIndicators, hint }) => indicators || titleIndicators || hint)
  const field = <ChoiceField label={labelContent ?? label} ref={flash}>
    <Selection id={id} className={semantic ? 'select-with-indicators' : undefined} value={value} onChange={onChange}
      disabled={disabled} aria-describedby={descriptionId} menuMaxHeight={menuMaxHeight} searchable={searchable}>
      {choices.map((option) => <ChoiceOption key={option.id} value={option.id} label={option.name} disabled={option.disabled}
        hidden={hideUnavailableOption && Boolean(invalidValue) && option.id === value}>
        {semantic ? <span className="catalog-option"><strong>{optionTitle(option)}</strong>{option.indicators}
          {option.hint && <small>{option.hint}</small>}</span> : option.name}
      </ChoiceOption>)}
    </Selection>
  </ChoiceField>
  return roll ? <div className="rollable-field">
    {field}
    <RollButton label={label} dice={roll.dice} draw={roll.draw} iconOnly={roll.iconOnly} disabled={disabled} onRoll={(result) => {
      const option = roll.option(result)
      if (option !== undefined && !options.some(({ id, disabled }) => id === option && disabled)) (roll.onSelect ?? onChange)(option)
    }} />
  </div> : field
}

export function RandomSelectField({ randomLabel, randomChoices, allowRepeat = false, iconOnly, ...field }: ComponentProps<typeof SelectField> & {
  randomLabel: string; randomChoices?: readonly string[]; allowRepeat?: boolean; iconOnly?: boolean
}) {
  const t = useT()
  const disabledIds = new Set(field.options.filter(({ disabled }) => disabled).map(({ id }) => id))
  const choices = (randomChoices ?? field.options.map(({ id }) => id)).filter((id) => !disabledIds.has(id) && (allowRepeat || id !== field.value))
  return <div className="rollable-field">
    <SelectField {...field} />
    <HelperText text={!choices.length ? t('Nenhuma outra opção disponível.', 'No other options available.') : undefined}><span>
    <button type="button" className="dice-button" aria-label={randomLabel} title={iconOnly ? randomLabel : undefined} data-icon-only={iconOnly || undefined} disabled={field.disabled || !choices.length} onClick={() => {
      const choice = choices[Math.floor(Math.random() * choices.length)]
      field.onChange(choice)
    }}><Dices aria-hidden="true" size={17} />{!iconOnly && <span className="dice-label">{randomLabel}</span>}</button>
    </span></HelperText>
  </div>
}

export function QuantityField({ id, label, value, min, max, step = 1, onChange, onStep }: {
  id?: string; label: string; value: string | number; min: number; max?: number; step?: number; onChange: (value: string) => void
  onStep?: (value: number) => void
}) {
  const t = useT()
  const generatedId = useId()
  const inputId = id ?? generatedId
  const stepper = useRef<HTMLDivElement>(null)
  const amount = Number(value)
  const hasAmount = value !== '' && Number.isSafeInteger(amount)
  const steps = (amount - min) / step
  const next = !hasAmount || amount < min ? min : step === 1 ? amount + 1 : min + (Math.floor(steps) + 1) * step
  const previous = step === 1 ? amount - 1 : min + (Math.ceil(steps) - 1) * step
  const maximum = max ?? Number.MAX_SAFE_INTEGER
  const adjust = (value: number, button: HTMLButtonElement, atLimit: boolean) => {
    // Keep keyboard focus inside the modal when the focused button becomes disabled.
    if (atLimit && button === document.activeElement) stepper.current?.focus()
    if (onStep) onStep(value)
    else onChange(String(value))
  }
  return <div className="field quantity-field">
    <label htmlFor={inputId}>{label}</label>
    <div className="quantity-stepper" ref={stepper} tabIndex={-1}>
      <button type="button" aria-label={`${t('Diminuir', 'Decrease')} · ${label}`} disabled={!hasAmount || amount <= min}
        onClick={(event) => adjust(previous, event.currentTarget, previous <= min)}><Minus size={17} aria-hidden="true" /></button>
      <input id={inputId} type="number" inputMode="numeric" min={min} max={max} step={step} value={value}
        onChange={(event) => onChange(event.target.value)} />
      <button type="button" aria-label={`${t('Aumentar', 'Increase')} · ${label}`} disabled={next > maximum}
        onClick={(event) => adjust(next, event.currentTarget, next + step > maximum)}><Plus size={17} aria-hidden="true" /></button>
    </div>
  </div>
}

// Neutral identity icons for permanent sections; contextual sections pass their own semantic icon.
const sectionIcons: Record<string, LucideIcon> = {
  'recursos-jogo': Gauge, 'estados-jogo': Activity, combate: Swords, 'inventario-jogo': Backpack,
  'velocidades-jogo': Footprints, velocidades: Footprints, 'resistencias-jogo': ShieldHalf, recursos: ShieldHalf,
  'pericias-jogo': Star, 'habilidades-jogo': Zap, habilidades: Zap, 'magia-jogo': Sparkles, magia: Sparkles,
  'alquimia-jogo': FlaskConical, alquimia: FlaskConical, 'criaturas-jogo': Users, 'notas-heroi': NotebookPen,
  identidade: IdCard, atributos: Dices, treinos: Star, equipamento: Backpack, progressao: TrendingUp,
}

export function Section({ id, title, icon, lead, children, complete, active }: {
  id: string; title: string; icon?: ReactNode; lead?: ReactNode; children: ReactNode; complete?: boolean
  /** Reflects an already-tracked effect (for example, an active form) so the section can be styled as active. */
  active?: boolean
}) {
  const t = useT()
  const grip = usePlayPanelGrip(id)
  const completionId = complete ? `${id}-complete` : undefined
  const DefaultIcon = sectionIcons[id]
  const headingIcon = icon ?? (DefaultIcon && <DefaultIcon className="section-icon" size={19} aria-hidden="true" />)
  return <Paper component="section" elevation={0} className="sheet-section" id={id} aria-labelledby={`${id}-heading`}
    data-active-effect={active || undefined} data-complete={complete}>
    <div className="section-heading">
      <h2 id={`${id}-heading`} aria-describedby={completionId} {...grip}>
        {headingIcon}{titleCase(title)}{complete && <Check size={17} className="section-complete" aria-hidden="true" />}
      </h2>
      {lead && <span className="quiet">{lead}</span>}
      {completionId && <span className="sr-only" id={completionId}>{t('Seção concluída', 'Section complete')}</span>}
    </div>
    {children}
  </Paper>
}

export function EditorSection({ issues, blocked, ...props }: Omit<ComponentProps<typeof Section>, 'id' | 'complete'> & {
  id: Area; issues: readonly Issue[]; blocked?: boolean
}) {
  return <Section {...props} complete={!blocked && !issues.some(({ area }) => area === props.id)} />
}

export function jumpToSection(id: string, updateLocation = false) {
  const section = document.getElementById(id)
  if (!id || !section) return
  if (section instanceof HTMLDetailsElement) section.open = true
  const skills = section.querySelector<HTMLDetailsElement>('.play-skill-toggle')
  if (skills) skills.open = true
  const target = section.querySelector<HTMLElement>('h2, :scope > summary') ?? section
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1
  if (updateLocation) navigateTo(routePath(id))
  requestAnimationFrame(() => {
    target.focus({ preventScroll: true })
    section.scrollIntoView()
  })
}

export function SectionJump({ label, links, updateLocation = true, renderLink, placeholder }: {
  label: string; links: readonly (readonly string[])[]; placeholder?: ReactNode; updateLocation?: boolean; renderLink?: (id: string, label: string) => ReactNode
}) {
  return <ChoiceField className="field section-jump" label={<span className="sr-only">{label}</span>}>
    <Selection value="" instantMenu={!updateLocation} onChange={(id) => {
      jumpToSection(id, updateLocation)
    }}>
      <ChoiceOption value="" disabled>{placeholder ?? label + '…'}</ChoiceOption>
      {links.map(([id, name]) => <ChoiceOption key={id} value={id} label={name}>{renderLink?.(id, name) ?? name}</ChoiceOption>)}
    </Selection>
  </ChoiceField>
}

const isReasonTrainingField = ({ field, area }: Pick<Issue, 'field' | 'area'>) => area === 'treinos' && /^(class-)?train-\d+$/.test(field)
const isAncestryTrainingField = ({ field, area }: Pick<Issue, 'field' | 'area'>) => area === 'treinos' && field === 'ancestryTraining'

export function FieldIssues({ issues, freeAncestryTraining }: { issues: Issue[]; freeAncestryTraining: boolean }) {
  const t = useT()
  if (!issues.length) return null
  return <ul className="field-issues">{issues.map(({ area, field, text, severity }, index) =>
    <li key={`${field}-${index}`} className={severity}>
      <a href={`#${(severity === 'pending' && isReasonTrainingField({ field, area })) || (freeAncestryTraining && isAncestryTrainingField({ field, area }))
        ? 'skill-training-table' : field}`} onClick={(event) => {
        if (focusIssue({ field, area })) event.preventDefault()
      }}>{severity === 'error' && <strong>{t('Erro', 'Error')} · </strong>}{text}</a>
    </li>)}</ul>
}

export function focusIssue({ field, area }: Pick<Issue, 'field' | 'area'>) {
  const destination = document.getElementById(field === 'damage-base' ? 'spell-class-1' : field)
    ?? (isReasonTrainingField({ field, area }) || isAncestryTrainingField({ field, area }) ? document.getElementById('skill-training-table') : null)
    ?? (area === 'equipamento' ? document.getElementById('compras') : null)
    ?? document.getElementById(`${area}-heading`)
  if (!destination) return false
  const target = destination.matches('.perk-picker, .spell-picker, .formula-picker, .starting-pack') ? destination.querySelector<HTMLElement>('[role="combobox"], .catalog-chooser-trigger') ?? destination
    : destination.matches('details') ? destination.querySelector<HTMLElement>(':scope > summary') ?? destination
    : destination.id === 'skill-training-table' ? destination.querySelector<HTMLElement>('input:not(:disabled):not(:checked)') ?? destination
    : destination.matches('label, #wielding') ? destination.querySelector<HTMLElement>('[role="combobox"], input, button') ?? destination
      : destination
  for (let ancestor = target.parentElement; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor instanceof HTMLDetailsElement && !ancestor.querySelector(':scope > summary')?.contains(target)) ancestor.open = true
  }
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'center' })
  return true
}

export function TextBlocks({ entries, defaultOpen = false }: { entries: {
  id?: string; name: string; text: string; source?: string; related?: ReactNode; indicator?: ReactNode; hidden?: boolean
}[]; defaultOpen?: boolean }) {
  if (entries.every((entry) => entry.hidden)) return null
  return <div className="text-blocks">{entries.map((entry, index) => entry.hidden ? null :
    <details key={`${entry.id ?? entry.name}-${index}`} open={defaultOpen || undefined}>
      <summary><strong className={entry.indicator ? 'marked-title' : undefined}>
        {entry.indicator ? <><span>{titleCase(entry.name)}</span>{entry.indicator}</> : titleCase(entry.name)}
      </strong>{entry.source && <small>{entry.source}</small>}</summary>
      <div className="ability-copy"><MechanicalParagraphs text={entry.text} /></div>
      {entry.related}
    </details>)}</div>
}
