import { BookOpen, Droplet, Flame, Hammer, Skull, Snowflake, Sparkles, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { ancestryAppearances } from '@vagabond/domain/ancestry-appearance'
import type { Ancestry } from '@vagabond/rulebook/people'
import { englishDamageBases } from '@vagabond/rulebook/locale'
import type { DamageBase } from '@vagabond/rulebook/magic'
import { HelperText } from './HelperText'
import { markerIcons } from './gm-marker-icons'
import { nightRpgPreview } from './night-rpg-preview'
import { displayName } from './language'
import type { Language } from './language'

export const damageTypes = {
  Ácido: { name: englishDamageBases.Ácido, icon: Droplet, tone: 'acid' },
  Choque: { name: englishDamageBases.Choque, icon: Zap, tone: 'shock' },
  Contusão: { name: englishDamageBases.Contusão, icon: Hammer, tone: 'blunt' },
  Fogo: { name: englishDamageBases.Fogo, icon: Flame, tone: 'fire' },
  Frio: { name: englishDamageBases.Frio, icon: Snowflake, tone: 'cold' },
  Magia: { name: englishDamageBases.Magia, icon: Sparkles, tone: 'magic' },
  Veneno: { name: englishDamageBases.Veneno, icon: Skull, tone: 'poison' },
} satisfies Record<DamageBase, { name: string; icon: LucideIcon; tone: string }>

/** `lead` marks the entry's primary identity icon, which the Night preview places before the name. */
export type RuleMarker = { icon: LucideIcon; tone: string; label: string; amount?: string; iconOnly?: true; color?: string; lead?: true }
export const spellbookPreviewMarker: RuleMarker = { icon: BookOpen, tone: 'magic', label: 'Spellbook Preview', iconOnly: true }

export function ancestryMarker(entry: Ancestry, language: Language): RuleMarker | undefined {
  const appearance = ancestryAppearances.get(entry.id)
  if (!appearance) return
  const trait = entry.features.find(({ id }) => id === appearance.feature)
  return { icon: markerIcons[appearance.symbol], tone: 'ancestry', color: appearance.color,
    label: displayName(language, trait ?? entry), lead: true }
}

/**
 * In the Night preview, lists and cards show only the entry's leading identity icon; the other markers stay in the
 * opened details. `full` keeps every marker (details, filters, attack-type icons).
 */
export function RuleMarkers({ markers: all, id, tooltips = true, full = false }: { markers: RuleMarker[]; id?: string; tooltips?: boolean; full?: boolean }) {
  const markers = nightRpgPreview && !full ? all.filter(({ lead }) => lead) : all
  if (!markers.length) return null
  return <span className="rule-markers" id={id}>
    {markers.map(({ icon: Icon, tone, label, amount, iconOnly, color, lead }) => {
      const icon = <span key={label} className={`reference-marker reference-marker-${tone}`} role="img" aria-label={label}
        style={color ? { '--marker-identity': color } as CSSProperties : undefined}>
        <Icon size={16} aria-hidden="true" />{amount && <span aria-hidden="true">{amount}</span>}
      </span>
      const marker = iconOnly || !tooltips ? icon : <HelperText key={label} text={label}>{icon}</HelperText>
      return lead ? <span key={label} className="rule-marker-lead">{marker}</span> : marker
    })}
  </span>
}
