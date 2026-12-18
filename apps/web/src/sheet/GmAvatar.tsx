import type { GmHero } from '@vagabond/domain/gm-table'
import { initials, markerIcons } from './gm-marker-icons'

export function GmAvatar({ name, color, symbol }: Pick<GmHero, 'name' | 'color' | 'symbol'>) {
  const Icon = markerIcons[symbol]
  return <span className="gm-avatar" data-color={color} aria-hidden="true">{Icon ? <Icon size={13} /> : initials(name)}</span>
}
