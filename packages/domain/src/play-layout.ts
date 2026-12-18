export const desktopPlayColumns = {
  compact: [
    ['resources', 'attacks', 'creatures', 'inventory'],
    ['speeds', 'saves', 'skills', 'hex', 'wild-shape', 'focus', 'spells', 'formulas', 'attributes', 'conditions', 'virtuoso', 'hunter-mark', 'traits'],
  ],
  wide: [
    ['resources', 'attacks', 'creatures', 'inventory'],
    ['speeds', 'saves', 'skills', 'attributes', 'conditions'],
    ['hex', 'wild-shape', 'focus', 'spells', 'formulas', 'virtuoso', 'hunter-mark', 'traits'],
  ],
} as const

export type PlayPanelId = typeof desktopPlayColumns.wide[number][number]
type DesktopPlaySize = keyof typeof desktopPlayColumns
export type PlayColumns = readonly (readonly PlayPanelId[])[]
export type PlayLayout = Partial<Record<DesktopPlaySize, PlayColumns>>

const panelIds = desktopPlayColumns.wide.flat()
const addedPanels = [['creatures', 'attacks', 1], ['hunter-mark', 'traits', 0]] as const

function readColumns(value: unknown, size: DesktopPlaySize): PlayColumns | undefined {
  if (!Array.isArray(value) || value.length !== desktopPlayColumns[size].length) return
  const seen = new Set<PlayPanelId>()
  const columns: PlayPanelId[][] = []
  for (const column of value) {
    if (!Array.isArray(column)) return
    const panels: PlayPanelId[] = []
    for (const key of column) {
      const panel = panelIds.find((id) => id === key)
      if (!panel || seen.has(panel)) return
      seen.add(panel)
      panels.push(panel)
    }
    columns.push(panels)
  }
  const missing = addedPanels.filter(([panel]) => !seen.has(panel))
  if (seen.size + missing.length !== panelIds.length) return
  for (const [panel, anchor, offset] of missing) {
    const column = columns.find((entries) => entries.includes(anchor))
    if (!column) return
    column.splice(column.indexOf(anchor) + offset, 0, panel)
  }
  return columns
}

export function readPlayLayout(value: unknown): PlayLayout | undefined {
  if (!value || typeof value !== 'object') return
  const compact = 'compact' in value ? readColumns(value.compact, 'compact') : undefined
  const wide = 'wide' in value ? readColumns(value.wide, 'wide') : undefined
  if (compact || wide) return { ...(compact && { compact }), ...(wide && { wide }) }
}
