export type BurningSource = { source: string; element: 'fire' | 'acid' }

export function isBurningSource(value: unknown): value is BurningSource {
  if (!value || typeof value !== 'object') return false
  const { source, element } = value as Partial<BurningSource>
  return typeof source === 'string' && /^[a-z0-9:-]{1,140}$/i.test(source) && (element === 'fire' || element === 'acid')
}
