import { Axe, BicepsFlexed, BrickWall, Cat, Cloud, Clover, Compass, createLucideIcon, DoorOpen, Drama, Droplet, Eye,
  Feather, Flag, Flame, Gem, Grid2X2, Leaf, Lightbulb, Moon, Mountain, Package, PawPrint, Pickaxe, Rabbit, Shield, Skull,
  Snowflake, Sparkles, Star, Sun, Swords, UserRound, Waves, Wind, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { GmHero } from '@vagabond/domain/gm-table'
import './gm-marker-palette.css'

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(([first]) => first).join('').toLocaleUpperCase()

const Horseshoe = createLucideIcon('Horseshoe', [
  ['path', { d: 'M4 10V6h5v5a3 3 0 0 0 6 0V6h5v4a8 8 0 0 1-16 0Z', key: 'outline' }],
  ['path', { d: 'M6.5 9h.01M17.5 9h.01M7.7 14.5h.01M16.3 14.5h.01', key: 'nail-holes' }],
])

export const markerIcons = { initials: null, shield: Shield, sword: Swords, skull: Skull, star: Star, person: UserRound,
  box: Package, flag: Flag, gem: Gem, wall: Grid2X2, door: DoorOpen, compass: Compass, pickaxe: Pickaxe, leaf: Leaf,
  clover: Clover, flame: Flame, moon: Moon, axe: Axe, feather: Feather, mountain: Mountain, paw: PawPrint, sparkles: Sparkles, sun: Sun,
  lightbulb: Lightbulb, wind: Wind, eye: Eye, biceps: BicepsFlexed, waves: Waves, snowflake: Snowflake, zap: Zap,
  droplet: Droplet, cloud: Cloud, rabbit: Rabbit, cat: Cat, 'brick-wall': BrickWall, masks: Drama, horseshoe: Horseshoe,
} satisfies Record<GmHero['symbol'], LucideIcon | null>
