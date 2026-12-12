import { Anchor, Anvil, Axe, Backpack, Binoculars, BookHeart, Castle, Cog, Coins, Compass, CookingPot, createLucideIcon,
  Crosshair, Crown, Drama, EyeOff, Flame, FlaskConical, Flower, Footprints, HandCoins, HandFist, HeartPulse, Mountain,
  Music, Orbit, Pickaxe, Route, ScrollText, Search, Shield, Shirt, Skull, Swords, Telescope, Tent, VenetianMask,
  WandSparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { StartingPack } from '@vagabond/rulebook/gear'
import type { Character } from '@vagabond/domain/character'
import { isCardDeck, itemById, lowestDifficulty } from '@vagabond/domain/gear'
import { archetypeIcons } from './ClassIndicators'
import { Dagger } from './identity-icons'
import { useT } from './language'
import type { RuleMarker } from './RuleMarker'

const packIdentityIcons: Partial<Record<string, LucideIcon>> = {
  basic: Backpack, alchemist: FlaskConical, assassin: Dagger, astronomer: Telescope, blacksmith: Anvil,
  'bounty-hunter': Crosshair, brawler: HandFist, charlatan: VenetianMask, conman: HandCoins, cook: CookingPot,
  courtesan: Flower, devout: BookHeart, entertainer: Drama, envoy: ScrollText, 'fortune-teller': Orbit, gladiator: Swords,
  hermit: Tent, highwayman: Route, investigator: Search, knight: Castle, mage: WandSparkles, miner: Pickaxe, monk: Mountain,
  musician: Music, noble: Crown, nomad: Compass, occultist: Skull, physician: HeartPulse, scout: Binoculars, seaman: Anchor,
  sellsword: Coins, sentinel: Shield, spy: EyeOff, trapper: Footprints, tinker: Cog, warrior: Axe, watchman: Flame,
}

export function packIdentityMarker(id: string, label: string): RuleMarker {
  return { icon: packIdentityIcons[id] ?? Backpack, tone: 'pack-identity', label, lead: true }
}

export const CardDeck = createLucideIcon('CardDeck', [
  ['path', { d: 'M5 18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10', key: 'back' }],
  ['rect', { x: 8, y: 5, width: 12, height: 16, rx: 2, key: 'front' }],
  ['path', { d: 'm14 9 2.5 4-2.5 4-2.5-4Z', key: 'diamond' }],
])

const shields = new Set(['shield', 'greatshield', 'spiked-shield'])
const craftSupplies = new Set(['materials', 'ingredients', 'quill', 'writing-ink', 'parchment'])
const weaponSkillPriority: Record<string, number> = { brawl: 3, finesse: 2, melee: 1, ranged: 0 }

/** Canonical weapon classification shared by starting packs and attack rows: any ranged weapon is Ranged. */
export function weaponArchetype<T extends { id: string; difficulty: number | null }>(skills: readonly T[]) {
  const id = skills.some((skill) => skill.id === 'ranged') ? 'ranged'
    : lowestDifficulty(skills, (skill) => weaponSkillPriority[skill.id] ?? 0)?.id
  return id === 'brawl' || id === 'finesse' || id === 'melee' || id === 'ranged' ? id : undefined
}

export function usePackMarkers(skillList: Character['skillList']) {
  const t = useT()
  const difficulties = new Map(skillList.map(({ id, difficulty }) => [id, difficulty]))
  const markers: RuleMarker[] = [
    { icon: archetypeIcons.melee, tone: 'melee', label: t('Armas Brancas', 'Melee weapons') },
    { icon: archetypeIcons.finesse, tone: 'finesse', label: t('Armas de Acuidade', 'Finesse weapons') },
    { icon: archetypeIcons.ranged, tone: 'ranged', label: t('Armas de Pontaria', 'Ranged weapons') },
    { icon: archetypeIcons.brawl, tone: 'brawl', label: t('Armas de Briga', 'Brawl weapons') },
    { icon: Shield, tone: 'shield', label: t('Escudo', 'Shield') },
    { icon: archetypeIcons.magic, tone: 'magic', label: t('Foco de Conjuração', 'Casting trinket') },
    { icon: Shirt, tone: 'light-armor', label: t('Armadura leve', 'Light armor') },
    { icon: Shirt, tone: 'medium-armor', label: t('Armadura média', 'Medium armor') },
    { icon: Shirt, tone: 'heavy-armor', label: t('Armadura pesada', 'Heavy armor') },
    { icon: archetypeIcons.craft, tone: 'craft', label: t('Ferramentas ou materiais de Ofício', 'Craft tools or materials') },
    { icon: Drama, tone: 'makeup-kit', label: t('Kit de maquiagem', 'Makeup kit') },
    { icon: CardDeck, tone: 'card-deck', label: t('Baralho', 'Card deck') },
  ]
  return (pack: StartingPack) => {
    const categories = new Set<string>()
    for (const { id } of pack.items) {
      const item = itemById.get(id)
      if (shields.has(id)) categories.add('shield')
      else if (item?.weapon) {
        const skill = weaponArchetype(item.weapon.skills.map((id) => ({ id, difficulty: difficulties.get(id) ?? null })))
        if (skill) categories.add(skill)
      }
      if (item?.armor) categories.add(item.id)
      if (id === 'trinket' || id === 'spellbook') categories.add('magic')
      if (id.endsWith('-tools') || craftSupplies.has(id)) categories.add('craft')
      if (id === 'makeup-kit') categories.add(id)
      if (isCardDeck(id)) categories.add('card-deck')
    }
    return markers.filter(({ tone }) => categories.has(tone))
  }
}
