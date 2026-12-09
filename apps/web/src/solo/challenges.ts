import { skills } from '@vagabond/rulebook/character-rules'
import type { Skill } from '@vagabond/rulebook/character-rules'
import { englishSkills } from '@vagabond/rulebook/locale'
import type { Character } from '@vagabond/domain/character'
import { castingOptions, estimateSpell } from '@vagabond/domain/spell-calculator'
import type { CastingResources } from '@vagabond/domain/spell-calculator'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { deliveries } from '@vagabond/rulebook/magic'
import type { Text } from './catalog'
import { castSkills, tacticalSpells } from './spell-cast'
import { polymorphForms } from './polymorph'
import type { ChallengeCast } from './checks'
import { spellCheckHinder } from './spell-effects'

type CheckMode = 'favor' | 'hinder' | 'normal'
type Approach = { skill: Skill; mode?: CheckMode; requires?: 'climb' | 'swim' | 'treadsLightly'; sight?: true; water?: true }
type SpellApproach = { spell: string; hint: Text; mode?: CheckMode; delivery?: 'cube' | 'sphere'; legacy?: true }

const approaches = {
  crossing: [{ skill: 'survival' }, { skill: 'finesse', mode: 'hinder' }, { skill: 'detect', sight: true },
    { skill: 'craft' }, { skill: 'leadership', mode: 'favor', requires: 'climb' }],
  traces: [{ skill: 'survival', mode: 'favor' }, { skill: 'detect', sight: true }, { skill: 'craft', mode: 'hinder' },
    { skill: 'sneak', mode: 'favor', requires: 'treadsLightly' }],
  lantern: [{ skill: 'finesse' }, { skill: 'craft' }, { skill: 'detect', mode: 'hinder', sight: true },
    { skill: 'survival' }, { skill: 'leadership', mode: 'favor', requires: 'climb' }],
  sluice: [{ skill: 'detect', sight: true }, { skill: 'craft', mode: 'favor' }, { skill: 'survival' },
    { skill: 'finesse', mode: 'hinder', water: true }, { skill: 'leadership', mode: 'favor', requires: 'swim' }],
  courier: [{ skill: 'influence' }, { skill: 'leadership', mode: 'favor' }, { skill: 'survival' },
    { skill: 'detect', mode: 'hinder' }, { skill: 'craft' }],
  waymark: [{ skill: 'detect', sight: true }, { skill: 'craft' }, { skill: 'survival' }, { skill: 'mysticism', mode: 'hinder' }],
  watch: [{ skill: 'influence' }, { skill: 'detect' }, { skill: 'survival' }, { skill: 'leadership', mode: 'hinder' }],
  cargo: [{ skill: 'influence', mode: 'favor' }, { skill: 'leadership' }, { skill: 'detect' }, { skill: 'craft' }],
  message: [{ skill: 'influence' }, { skill: 'leadership' }, { skill: 'detect', mode: 'hinder' }, { skill: 'survival' }],
  crevice: [{ skill: 'detect', sight: true }, { skill: 'finesse', mode: 'hinder' }, { skill: 'craft' },
    { skill: 'mysticism', mode: 'hinder' }, { skill: 'survival' }],
} satisfies Record<string, Approach[]>

export type ChallengeId = keyof typeof approaches

const spellApproaches: Record<ChallengeId, SpellApproach[]> = {
  crossing: [
    { spell: 'polymorph', mode: 'favor', hint: ['Assuma uma forma pequena que voe e passe para o outro lado.', 'Take a Small flying form and cross to the other side.'] },
    { spell: 'gust', hint: ['Use Pluma para amortecer a queda de quem atravessa.', 'Use Feather to slow the crossing character’s fall.'] },
    { spell: 'portal', delivery: 'sphere', mode: 'favor', hint: ['Abra uma passagem ampla para que um integrante atravesse a rampa.', 'Open a wide passage for one member to cross the ramp.'] },
  ],
  traces: [
    { spell: 'light', mode: 'favor', hint: ['Ilumine de lado para destacar o relevo dos vestígios.', 'Light the traces from the side to reveal their outline.'] },
    { spell: 'speak', mode: 'hinder', hint: ['Procure um animal por perto que possa contar o que viu.', 'Look for a nearby animal that can tell you what it saw.'] },
  ],
  lantern: [
    { spell: 'polymorph', hint: ['Voe até o gancho em uma forma capaz de soltar a lanterna.', 'Fly to the hook in a form that can free the lantern.'] },
    { spell: 'forge', mode: 'favor', hint: ['Crie um gancho leve para alcançar a lanterna sem tocar no vidro.', 'Create a light hook to reach the lantern without touching the glass.'] },
  ],
  sluice: [
    { spell: 'light', mode: 'favor', hint: ['Ilumine os riscos de perto para comparar suas alturas.', 'Light the marks up close to compare their heights.'] },
    { spell: 'aqua', delivery: 'cube', mode: 'favor', hint: ['Esvazie a água doce junto à parede para ler a marca mais baixa.', 'Drain the fresh water against the wall to read the lowest mark.'] },
    { spell: 'gust', legacy: true, mode: 'hinder', hint: ['Tente remover a água e o lodo solto do risco mais baixo.', 'Try to blow water and loose silt off the lowest mark.'] },
  ],
  courier: [
    { spell: 'mirage', hint: ['Mostre a rota segura ao mensageiro antes da travessia.', 'Show the courier the safe route before crossing.'] },
    { spell: 'polymorph', mode: 'favor', hint: ['Com a permissão do mensageiro, dê a ele uma forma que atravesse o trecho instável.', 'With the courier’s permission, give them a form that can cross the unstable stretch.'] },
  ],
  waymark: [
    { spell: 'gust', hint: ['Empurre um detrito solto de até 1 espaço para ler o marco.', 'Push a loose piece of debris of up to 1 Slot aside to read the waymark.'] },
    { spell: 'light', mode: 'favor', hint: ['Ilumine a face exposta de lado para ler a inscrição.', 'Cast light across the exposed face to read the inscription.'] },
    { spell: 'terraform', delivery: 'cube', mode: 'favor', hint: ['Retire a terra solta que cobre a inscrição e conserve a base do marco.', 'Clear the loose earth covering the inscription and leave the waymark’s footing intact.'] },
  ],
  watch: [
    { spell: 'mirage', hint: ['Reproduza as luzes avistadas para a guarda identificar.', 'Recreate the lights for the watch to identify.'] },
    { spell: 'truth', mode: 'hinder', hint: ['Peça a uma testemunha que confirme seu relato sob o feitiço.', 'Ask a witness to confirm their account under the spell.'] },
  ],
  cargo: [
    { spell: 'light', hint: ['Ilumine os rótulos e selos da caixa para conferir o destino.', 'Light the crate’s labels and seals to check its destination.'] },
    { spell: 'truth', mode: 'hinder', hint: ['Peça a um carregador que confirme o que lhe disseram sobre a entrega.', 'Ask a porter to confirm what they were told about the delivery.'] },
  ],
  message: [
    { spell: 'amplify', mode: 'hinder', hint: ['Chame por alguém que ainda esteja ao alcance da voz ampliada.', 'Call to someone who is still within reach of the amplified voice.'] },
    { spell: 'speak', hint: ['Pergunte a um animal do lugar por onde o destinatário passou.', 'Ask a local animal which way the recipient went.'] },
  ],
  crevice: [
    { spell: 'light', mode: 'favor', hint: ['Envie luz para observar o interior da fenda.', 'Send light into the crevice to see inside.'] },
    { spell: 'shrink', hint: ['Encolha para examinar a abertura de perto.', 'Shrink to examine the opening up close.'] },
  ],
}

export type ChallengeHero = {
  id: string; name: string; hp: number | null; conditionIds?: readonly string[]; ancestry?: string
  skills?: Character['skillList']; climb?: boolean; swim?: boolean; treadsLightly?: boolean; waterWalk?: boolean; restrained?: boolean
  casting?: { sheet: Character; resources: CastingResources }
}

type ChallengeOption = {
  id: string; mode?: CheckMode; spell?: string; hint?: Text
  actors: { id: string; name: string; skill: Skill; difficulty: number; hindered?: boolean; challengeCast?: ChallengeCast; favorSource?: Text }[]
}

export function challengeApproach(id: ChallengeId, skill: Skill, spell?: string) {
  return spell ? spellApproaches[id].find(option => option.spell === spell) : approaches[id].find(option => option.skill === skill)
}

const flyingForms = (level: number, druid: boolean) => polymorphForms(level, druid)
  .filter(profile => (profile.size === 'Small' || profile.size === 'Tiny') && (gmCreatureSpeeds(profile.stats.Speed ?? '').fly ?? 0) > 0)
  .sort((a, b) => a.hd - b.hd)

export function validChallengeCast(id: ChallengeId, spell: string, cast?: ChallengeCast) {
  const approach = spellApproaches[id].find(option => option.spell === spell)
  if (!approach) return false
  if (!cast) return !approach.delivery
  const cost = (deliveries.find(delivery => delivery.id === approach.delivery)?.cost ?? 0) + Number(spell === 'portal')
  if (approach.legacy || cast.mana < Math.max(0, cost - 1) || cast.mana > cost) return false
  return spell === 'polymorph' ? flyingForms(10, true).some(profile => profile.id === cast.form) : cast.form === undefined
}

function quoteChallengeSpell(option: SpellApproach, hero: ChallengeHero) {
  if (!hero.casting || option.delivery && hero.conditionIds?.includes('blinded')) return
  const { sheet, resources } = hero.casting
  const form = option.spell === 'polymorph' ? flyingForms(sheet.level, sheet.heroClass?.id === 'druid')[0] : undefined
  if (option.spell === 'polymorph' && !form) return
  const delivery = option.delivery ?? 'remote'
  const { spell, elven } = castingOptions(sheet, option.spell, delivery, 'effect')
  const discount = !!option.delivery && elven
  const quote = estimateSpell(sheet, { spellId: option.spell, delivery, mode: 'effect', elvenDiscount: discount }, resources)
  if (!quote?.handsReady || quote.prohibitingConditions.length || quote.cast.exceedsLimit || quote.cast.exceedsPool) return
  const mana = quote.cast.mana + Number(option.spell === 'portal')
  if (mana > quote.currentMana || mana > quote.maximumMana) return
  const skill = castSkills(sheet, option.spell).filter(skill => !discount || spell?.casts.some(source => source.id === skill.id && source.discount))
    .sort((a, b) => a.difficulty - b.difficulty)[0]
  if (skill) return { id: hero.id, name: hero.name, skill: skill.id, difficulty: skill.difficulty,
    hindered: spellCheckHinder(resources.conditionIds) > 0, challengeCast: { mana, ...(form && { form: form.id }) } }
}

export function challengeOptions(id: ChallengeId, heroes: readonly ChallengeHero[]): ChallengeOption[] {
  const living = heroes.filter(hero => (hero.hp ?? 0) > 0
    && !hero.conditionIds?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition)))
  const skillOptions = (approaches[id] as Approach[]).flatMap(option => {
    const actors = living.flatMap(hero => {
      if (option.requires && !hero[option.requires] || option.sight && hero.conditionIds?.includes('blinded')) return []
      const difficulty = hero.skills?.find(skill => skill.id === option.skill)?.difficulty
      const favorSource: Text | undefined = option.sight && hero.ancestry === 'elf' ? ['Olhos élficos', 'Elven Eyes']
        : option.water && hero.waterWalk && !hero.restrained ? ['Passos sobre a água', 'Water Walker'] : undefined
      return difficulty == null ? [] : [{ id: hero.id, name: hero.name, difficulty, skill: option.skill, favorSource }]
    })
    return actors.length ? [{ id: option.skill, mode: option.mode, actors }] : []
  })
  const spells = spellApproaches[id].filter(option => !option.legacy).flatMap(option => {
    const actors = living.flatMap(hero => quoteChallengeSpell(option, hero) ?? [])
    return actors.length ? [{ ...option, id: 'spell-' + option.spell, actors }] : []
  })
  return [...skillOptions, ...spells]
}

export function challengeSkillName(skill: Skill, english: boolean) {
  return english ? englishSkills[skill] : skills[skill].name
}

export function challengeSpellName(id: string, english: boolean) {
  const spell = tacticalSpells.get(id)
  return spell ? english ? spell.original : spell.name : id
}

export function challengeFormName(id: string, english: boolean) {
  const form = gmCreatureById.get(id)
  return form ? english ? form.original : form.name : id
}
