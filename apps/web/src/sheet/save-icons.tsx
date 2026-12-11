import { Brain, Feather, Mountain } from 'lucide-react'
import type { ReactNode } from 'react'

/** Canonical Resistance identities shared by Play, the Edit summary and the GM Desk. */
export const saveIcons = { endure: Mountain, reflex: Feather, will: Brain }
export type SaveId = keyof typeof saveIcons

export function SaveLabel({ save, children }: { save: SaveId; children: ReactNode }) {
  const Icon = saveIcons[save]
  return <span className="save-label" data-save={save}><Icon className="save-icon" size={14} aria-hidden="true" />{children}</span>
}
