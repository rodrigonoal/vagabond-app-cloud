// The dealt amount is before capping at the target's remaining HP.
// Keep the original result, including per-target dice and actual mitigation.
export type DamageSummary = { rolled: number; scaled?: number; precision?: number; armor: number; dealt: number; fixed?: true; blocked?: true }

export function damageSummary(rolled: number, armor: number, dealt: number, blocked = false): DamageSummary {
  return { rolled, armor: Math.min(Math.max(0, rolled), armor), dealt, ...(blocked && { blocked: true }) }
}
