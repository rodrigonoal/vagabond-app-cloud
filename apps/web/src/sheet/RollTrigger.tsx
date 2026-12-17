import type { ReactNode } from 'react'

/**
 * Turns part of an attack row into a button that prefills the dice roller without rolling.
 * The title is the keyboard stop; the damage and check repeat it for pointer users only.
 */
export function RollTrigger({ roll, onRoll, children, disabled, secondary = false }: {
  roll?: string | false; onRoll: () => void; children: ReactNode; disabled?: boolean; secondary?: boolean
}) {
  if (!roll) return children
  return <button type="button" className="play-attack-roll" title={disabled ? undefined : roll} disabled={disabled} onClick={onRoll}
    tabIndex={secondary ? -1 : undefined} aria-hidden={secondary || undefined}>{children}</button>
}
