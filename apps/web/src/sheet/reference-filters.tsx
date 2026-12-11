import type { ComponentProps } from 'react'
import { SelectField } from './controls'
import type { Option } from './controls'

export function availableFilters<Entry, Filters>(
  candidates: readonly Entry[], filters: Filters, matches: (entry: Entry, filters: Filters) => boolean,
) {
  return (key: keyof Filters, options: Option[]) => options.filter(({ id }) =>
    candidates.some((entry) => matches(entry, { ...filters, [key]: id })))
}

export function ReferenceFilter(props: ComponentProps<typeof SelectField>) {
  return props.options.length > 0 ? <SelectField {...props} hideUnavailableOption /> : null
}
