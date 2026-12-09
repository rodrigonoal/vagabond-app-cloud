import { BookOpen, Droplet, Flame, Hammer, Skull, Snowflake, Sparkles, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { englishDamageBases } from '@vagabond/rulebook/locale'
import type { DamageBase } from '@vagabond/rulebook/magic'
import { HelperText } from './HelperText'

export const damageTypes = {
  Ácido: { name: englishDamageBases.Ácido, icon: Droplet, tone: 'acid' },
  Choque: { name: englishDamageBases.Choque, icon: Zap, tone: 'shock' },
  Contusão: { name: englishDamageBases.Contusão, icon: Hammer, tone: 'blunt' },
  Fogo: { name: englishDamageBases.Fogo, icon: Flame, tone: 'fire' },
  Frio: { name: englishDamageBases.Frio, icon: Snowflake, tone: 'cold' },
  Magia: { name: englishDamageBases.Magia, icon: Sparkles, tone: 'magic' },
  Veneno: { name: englishDamageBases.Veneno, icon: Skull, tone: 'poison' },
} satisfies Record<DamageBase, { name: string; icon: LucideIcon; tone: string }>

export type RuleMarker = { icon: LucideIcon; tone: string; label: string; amount?: string; iconOnly?: true; color?: string }
export const spellbookPreviewMarker: RuleMarker = { icon: BookOpen, tone: 'magic', label: 'Spellbook Preview', iconOnly: true }

export function RuleMarkers({ markers, id }: { markers: RuleMarker[]; id?: string }) {
  if (!markers.length) return null
  return <span className="rule-markers" id={id}>
    {markers.map(({ icon: Icon, tone, label, amount, iconOnly, color }) => {
      const icon = <span key={label} className={`reference-marker reference-marker-${tone}`} role="img" aria-label={label} style={color ? { color } : undefined}>
        <Icon size={16} aria-hidden="true" />{amount && <span aria-hidden="true">{amount}</span>}
      </span>
      return iconOnly ? icon : <HelperText key={label} text={label}>{icon}</HelperText>
    })}
  </span>
}
