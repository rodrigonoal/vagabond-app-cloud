import {
  Angry, ArrowDown, Ban, Brain, Eye, EyeOff, Flame, Ghost, HeartHandshake,
  Link2, LockKeyhole, Moon, ShieldOff, Skull, Weight, Wind, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { GmCondition } from '@vagabond/domain/gm-table'

// Each condition keeps its own icon; its identity color comes from the matching `--cond*` palette token.
export const conditionVisuals = {
  berserk: Angry, blinded: EyeOff, burning: Flame, charmed: HeartHandshake, confused: Brain, dazed: Zap,
  fatigued: Weight, frightened: Ghost, incapacitated: Ban, invisible: Eye, paralyzed: LockKeyhole, prone: ArrowDown,
  restrained: Link2, sickened: Skull, suffocating: Wind, unconscious: Moon, vulnerable: ShieldOff,
} satisfies Record<GmCondition, LucideIcon>
