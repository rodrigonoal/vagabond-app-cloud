import { Children, Fragment, createContext, isValidElement, useContext, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import type { AriaAttributes, CSSProperties, ReactNode, Ref } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'
import { Check, ChevronDown } from 'lucide-react'
import { useT } from './language'
import './selection.css'

const FieldLabel = createContext<string | undefined>(undefined)

export function ChoiceField({ label, children, className = 'field', ref, style }: {
  label: ReactNode; children: ReactNode; className?: string; ref?: Ref<HTMLDivElement>; style?: CSSProperties
}) {
  const id = useId()
  return <div className={className} ref={ref} style={style}>
    <span id={id}>{label}</span>
    <FieldLabel.Provider value={id}>{children}</FieldLabel.Provider>
  </div>
}

type ChoiceOptionProps = {
  value?: string | number; children: ReactNode; label?: string; disabled?: boolean; hidden?: boolean; icon?: ReactNode
}
type ChoiceGroupProps = { label: string; children: ReactNode }

/** Declarative option and group descriptors consumed by Selection. */
export function ChoiceOption({ children }: ChoiceOptionProps) { return <>{children}</> }
export function ChoiceGroup({ children }: ChoiceGroupProps) { return <>{children}</> }

type Entry = { value: string; label: string; content: ReactNode; icon?: ReactNode; disabled?: boolean; hidden?: boolean; group?: string }
export type SelectionFocus = { focus: (options?: FocusOptions) => void }

function optionText(children: ReactNode): string {
  return Children.toArray(children).map((child) =>
    typeof child === 'string' || typeof child === 'number' ? String(child) : '').join('')
}

function collectOptions(children: ReactNode, group?: string): Entry[] {
  return Children.toArray(children).flatMap((child) => {
    if (isValidElement<ChoiceGroupProps>(child) && (child.type === ChoiceGroup || child.type === Fragment)) {
      return collectOptions(child.props.children, child.type === ChoiceGroup ? child.props.label : group)
    }
    if (!isValidElement<ChoiceOptionProps>(child) || child.type !== ChoiceOption) return []
    const { children: content, label = optionText(content), value = label, icon, disabled, hidden } = child.props
    return [{ value: String(value), label, content, icon, disabled, hidden, group }]
  })
}

function OptionBody({ entry, checked }: { entry: Entry; checked: boolean }) {
  return <>
    <span className="choice-option-content">{entry.icon}{entry.content}</span>
    {checked && <Check className="choice-check" size={16} aria-hidden="true" />}
  </>
}

export function Selection({ id, name, value, defaultValue, onChange, children, searchable = false, menuMaxHeight, disabled,
  required, className, style, ref, instantMenu, 'aria-label': ariaLabel, 'aria-describedby': describedBy }: Pick<AriaAttributes, 'aria-label' | 'aria-describedby'> & {
  id?: string; name?: string; value?: string | number; defaultValue?: string | number
  onChange?: (value: string, label: string) => void; children: ReactNode; disabled?: boolean; required?: boolean
  searchable?: boolean; menuMaxHeight?: string; className?: string; style?: CSSProperties; ref?: Ref<SelectionFocus>; instantMenu?: boolean
}) {
  const t = useT()
  const generatedId = useId()
  const inputId = id ?? generatedId
  const fieldLabel = useContext(FieldLabel)
  const labelId = ariaLabel ? undefined : fieldLabel
  const container = useRef<HTMLDivElement>(null)
  const [uncontrolled, setUncontrolled] = useState<string>()
  const [open, setOpen] = useState(false)
  const [viewportHeight, setViewportHeight] = useState<number>()
  const options = collectOptions(children)
  const initial = defaultValue === undefined ? options.find((option) => !option.disabled && !option.hidden)?.value ?? '' : String(defaultValue)
  const selected = value === undefined ? uncontrolled ?? initial : String(value)
  const current = options.find((option) => option.value === selected)
  const update = (entry: Entry) => {
    if (value === undefined) setUncontrolled(entry.value)
    if (entry.value !== selected) onChange?.(entry.value, entry.label)
  }

  useImperativeHandle(ref, () => ({
    focus: (options) => container.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus(options),
  }), [])

  useEffect(() => {
    const form = container.current?.closest('form')
    if (!form) return
    const reset = (event: Event) => queueMicrotask(() => {
      if (!event.defaultPrevented) {
        setUncontrolled(undefined)
        setOpen(false)
      }
    })
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [])

  useEffect(() => {
    const viewport = window.visualViewport
    if (!open || !viewport) return
    const measure = () => setViewportHeight(Math.floor(viewport.height))
    measure()
    viewport.addEventListener('resize', measure)
    return () => viewport.removeEventListener('resize', measure)
  }, [open])

  const menuStyle = {
    '--choice-limit': menuMaxHeight,
    '--choice-viewport': open && viewportHeight ? `${viewportHeight}px` : undefined,
  } as CSSProperties
  const available = options.filter((option) => !option.hidden)
  const accessibility = { 'aria-label': ariaLabel, 'aria-labelledby': labelId, 'aria-describedby': describedBy }
  const TriggerIcon = <ChevronDown size={16} aria-hidden="true" />
  const triggerLabel = current ? <>{current.icon}{current.label}</> : t('Selecione', 'Select')

  return <div ref={container} className={`choice-control${className ? ` ${className}` : ''}`} style={style}
    onMouseDownCapture={(event) => {
      // The MUI trigger focuses on mouse-down. Pre-focusing avoids scrolling cards or inspectors at the viewport edge.
      if (!searchable && !disabled && event.button === 0 && event.target instanceof Element) {
        event.target.closest<HTMLElement>('[role="combobox"]')?.focus({ preventScroll: true })
      }
    }}>
    {searchable ? <>
      {name && <input type="hidden" name={name} value={current?.value ?? ''} disabled={disabled} />}
      <Autocomplete<Entry, false, false, false>
        id={inputId} fullWidth open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)}
        disabled={disabled} options={available} value={current ?? null} popupIcon={TriggerIcon}
        getOptionLabel={(entry) => entry.label} getOptionKey={(entry) => entry.value}
        getOptionDisabled={(entry) => Boolean(entry.disabled)}
        isOptionEqualToValue={(entry, other) => entry.value === other.value}
        filterOptions={(entries, { inputValue }) => {
          const query = inputValue.normalize('NFD').replace(/\p{M}/gu, '').trim().toLocaleLowerCase()
          return entries.filter(({ label }) => label.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().includes(query))
        }}
        groupBy={options.some(({ group }) => group) ? ((entry) => entry.group ?? '') : undefined}
        renderGroup={({ key, group, children }) => <li key={key}>
          {group && <div className="choice-group">{group}</div>}<ul className="choice-group-options">{children}</ul>
        </li>}
        onChange={(_, entry) => { if (entry) update(entry) }}
        selectOnFocus
        openText={t('Abrir opções', 'Open options')} closeText={t('Fechar opções', 'Close options')}
        noOptionsText={t('Nenhuma opção nesta busca.', 'No matching options.')}
        slotProps={{ popper: { className: 'choice-popup choice-search-popup', style: menuStyle,
          modifiers: [{ name: 'preventOverflow', options: { padding: 8, altAxis: true } }, { name: 'flip', options: { padding: 8 } }] } }}
        renderOption={(props, entry, { selected: checked }) => {
          const { key, ...itemProps } = props
          return <li key={key} {...itemProps} data-option-id={entry.value} data-option-label={entry.label} data-unavailable={entry.disabled || undefined}>
            <OptionBody entry={entry} checked={checked} />
          </li>
        }}
        renderInput={(params) => <TextField {...params} size="small"
          placeholder={t('Buscar opções', 'Search options')}
          slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, ...accessibility,
            'aria-required': required, 'data-choice-value': current?.value ?? '' } }} />}
      />
    </> : <Select<string>
      // Controlled MUI selects otherwise read clientWidth on every closed
      // render, forcing layout between unrelated map and inspector updates.
      autoWidth={!open}
      id={inputId} labelId={labelId} fullWidth size="small" displayEmpty
      open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)}
      value={current?.value ?? ''} name={name} disabled={disabled} required={required}
      IconComponent={(props) => <ChevronDown {...props} size={16} aria-hidden="true" />}
      SelectDisplayProps={{ ...accessibility, ...{ 'data-choice-value': current?.value ?? '' } }}
      MenuProps={{ disableScrollLock: true, marginThreshold: 8, ...(instantMenu && { transitionDuration: 0 }),
        slotProps: { paper: { className: 'choice-popup', style: menuStyle } } }}
      onChange={(event) => {
        const entry = available.find((option) => option.value === event.target.value)
        if (entry) update(entry)
      }}
      renderValue={() => <span className="choice-trigger-label">{triggerLabel}</span>}>
      {current?.hidden && <MenuItem value={current.value} disabled sx={{ display: 'none' }}>{current.label}</MenuItem>}
      {available.map((entry) => <MenuItem key={entry.value} value={entry.value} data-option-id={entry.value} data-option-label={entry.label}
          disabled={entry.disabled} data-unavailable={entry.disabled || undefined}>
          <OptionBody entry={entry} checked={entry.value === selected} />
        </MenuItem>)}
    </Select>}
  </div>
}
