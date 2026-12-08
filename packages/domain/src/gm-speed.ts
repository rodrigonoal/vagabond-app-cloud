export const gmMovementModes = ['walk', 'fly', 'climb', 'cling', 'swim', 'glide', 'phase'] as const
export type GmMovementMode = typeof gmMovementModes[number]

export function gmCreatureSpeeds(printed: string, variant = 0): Partial<Record<GmMovementMode, number>> {
  const [base] = printed.split('(')
  const values = base?.match(/\d+/g)
  if (!values?.length) return {}
  const walk = Number(values[variant] ?? values[0])
  const speeds: Partial<Record<GmMovementMode, number>> = { walk }
  for (const mode of gmMovementModes) {
    if (mode === 'walk') continue
    const after = new RegExp(`\\b${mode}\\b\\s*(\\d+)?`, 'i').exec(printed)
    if (!after) continue
    const before = mode === 'glide' && /(\d+)[’']? with Glide/i.exec(printed)
    const speed = Number(after[1] ?? (before ? before[1] : walk || (mode === 'phase' ? speeds.fly : 0)))
    if (speed > 0) speeds[mode] = speed
  }
  if (walk === 0 && Object.values(speeds).some((speed) => speed > 0)) delete speeds.walk
  return speeds
}
