import { winterArms, winterSequence } from './gm-winter'
import { gmBreath } from './gm-breath'
import { heldKey } from './weapon-magic'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmProfileActionsPt } from '@vagabond/rulebook/gm-reference-profile-pt'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { deliveries, spells } from '@vagabond/rulebook/magic'
import { weaponProperties } from '@vagabond/rulebook/gear'
import { weaponPropertiesEn } from '@vagabond/rulebook/gear-en'
import { englishSpells } from '@vagabond/rulebook/magic-en'
import { feetPerSquare } from './distance'
import { gmFootprintCells } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { rangeLimits } from './gear'
import { deliveryIncrement } from './spell-calculator'
import { gmDruidFeatures, gmDruidProfile } from './gm-druid'
import type { DeliveryId } from './spell-calculator'
import type { GmDruidForm, GmEnemy, GmHero, GmOverlay, GmToken } from './gm-table'

export type GmSave = 'fortitude' | 'reflex' | 'will'
type AreaTool = GmOverlay['tool']
export type GmActionRange = { feet: number | null; area?: AreaTool; size?: number; deliverySteps?: number; widthSteps?: number; centered?: 'actor' | 'chosen'; self?: boolean }
export type GmTacticalAction = { weapon?:string; id: string; names: [string, string]; range?: GmActionRange; kind: 'melee' | 'ranged' | 'cast' | 'combo' | 'other';
  detail?: [string, string]; notes?: [string, string][]; header?: string; procedure?: string; save?: GmSave; recharge?: string
  attackBonus?: number; alwaysHits?: boolean }
const gmManualAction: GmTacticalAction = { id: 'manual', names: ['Ação livre', 'Manual action'], kind: 'other' }
const spellById = new Map(spells.map((spell) => [spell.id, spell]))

function spellRange(delivery: DeliveryId): GmActionRange | undefined {
  if (delivery === 'touch') return { feet: rangeLimits.close, self: true }
  if (delivery === 'remote') return { feet: null, self: true }
  if (delivery === 'imbue') return undefined
  const size = deliveryIncrement[delivery]?.base
  if (delivery === 'cube' || delivery === 'sphere' || delivery === 'glyph') return { feet: null, area: delivery, size, centered: 'chosen' }
  return { feet: size ?? null, area: delivery, size, centered: 'actor' }
}

export function gmHeroActions(hero: GmHero | undefined, delivery: DeliveryId, form?: GmDruidForm): GmTacticalAction[] {
  const shape = gmDruidProfile(form)
  const formActions = hero && shape ? gmDruidActions(hero, shape.profile.id) : []
  const breath = hero?.combat?.breathPrepared && !hero.conditions.includes('incapacitated') && gmBreath(hero)
  const attacks = hero?.combat?.attacks ?? []
  return [
    ...formActions,
    ...(breath ? [{
      id: 'draken-breath', kind: 'other', names: breath.names,
      range: { feet: 15, area: 'cone', size: 15, centered: 'actor' },
    } satisfies GmTacticalAction] : []),
    ...attacks.flatMap(({ names, range, damage, thrown, cone, ranged, notes, weapon }, index): GmTacticalAction[] => {
      if (cone) return []
      const left=weapon && heldKey(hero?.combat?.loadout?.left)===weapon
      const label=weapon&&attacks.filter(a=>a.names[1]===names[1]).length>1 ? left?[' · Esq.',' · Left']:[' · Dir.',' · Right']:['','']
      const base: GmTacticalAction = { weapon, id: `weapon-${index}`, kind: (ranged ?? range === null) ? 'ranged' : 'melee', names,
        range: { feet: range },
        detail: [damage, damage], notes }
      return thrown ? [base, { ...base, id: `throw-${index}`, kind: 'ranged',
        names: [`${names[0]} (Arremesso)${label[0]}`, `${names[1]} (Throw)${label[1]}`], range: { feet: null },
        notes: [[weaponProperties.thrown.description, weaponPropertiesEn.thrown.description], ...notes ?? []] }] : [base]
    }),
    ...(hero?.combat?.spells ?? []).flatMap((id): GmTacticalAction[] => {
      const spell = spellById.get(id)
      const casting = hero?.combat?.spellCasting?.find((entry) => entry.id === id)
      const notes: [string, string][] = casting?.checks.map(({ names, difficulty, discount }) => [
        `Conjurar: ${names[0]} · ${difficulty ?? 'dificuldade em aberto'}${discount ? ` · −${discount} Mana` : ''}`,
        `Cast: ${names[1]} · ${difficulty ?? 'difficulty unknown'}${discount ? ` · −${discount} Mana` : ''}`,
      ]) ?? []
      if (casting && !casting.checks.length) notes.push([
        'Perícia de Conjuração não definida na ficha.', 'Casting Skill not set on the sheet.',
      ])
      if (casting?.deliveryDiscount) notes.push([
        `Desconto ancestral na entrega: −${casting.deliveryDiscount} Mana.`,
        `Ancestral delivery discount: −${casting.deliveryDiscount} Mana.`,
      ])
      if (casting?.temporary) notes.push(['Feitiço temporário na ficha copiada.', 'Temporary spell on the copied sheet.'])
      return spell ? [{ id: `spell-${id}`, kind: 'cast', names: [spell.name, spell.original], range: spellRange(delivery),
        notes: [...notes, [spell.description, englishSpells[id]?.description ?? spell.description]] }] : []
    }),
  ]
}

function gmDruidActions(hero: GmHero, profileId: string): GmTacticalAction[] {
  const { savagery } = gmDruidFeatures(hero)
  const check = hero.combat?.castCheck
  return gmProfileActions(profileId).map((action) => {
    const attack = action.kind === 'melee' || action.kind === 'ranged' || action.kind === 'combo' || /\bAttack\b/i.test(action.header ?? '')
    const notes: [string, string][] = [check
      ? [`Teste da forma: ${check.names[0]} · ${check.difficulty}.`, `Form check: ${check.names[1]} · ${check.difficulty}.`]
      : ['Use a perícia de Conjuração do druida nos testes da forma.', 'Use the Druid’s casting Skill for the form’s Checks.']]
    if (attack && savagery) notes.push([
      `Selvageria: +${savagery} de dano por ataque da fera. O ataque conta como de Relíquia.`,
      `Savagery: +${savagery} damage per Beast attack. The attack counts as a Relic attack.`,
    ])
    return { ...action, id: `beast-${profileId}-${action.id}`, notes, attackBonus: attack ? savagery : undefined }
  })
}

export const gmSpellDeliveries = deliveries

const namedRange = (value: string) => /\bFar\b/i.test(value) ? { feet: null }
  : /\bNear\b/i.test(value) ? { feet: rangeLimits.near }
    : /\bClose\b/i.test(value) ? { feet: rangeLimits.close } : undefined
const areas = { aura: 'aura', cone: 'cone', line: 'line', bolt: 'line', cube: 'cube', sphere: 'sphere', glyph: 'glyph' } as const

function printedRange(text: string, kind: GmTacticalAction['kind']): GmActionRange | undefined {
  const area = /\b(aura|cone|line|bolt|cube|sphere|glyph)\b/i.exec(text)?.[0].toLowerCase() as keyof typeof areas | undefined
  const range = namedRange(text)
  const numeric = /\b(\d+)(?:\s*['’′]|[-\s]+(?:foot|feet)\b)/i.exec(text)
  if (area) {
    const tool = areas[area]
    const size = numeric ? Number(numeric[1]) : range ? range.feet ?? undefined : tool !== 'glyph' ? deliveryIncrement[tool]?.base : undefined
    const centered = tool === 'cube' || tool === 'sphere' || tool === 'glyph' ? 'chosen' : 'actor'
    return { feet: centered === 'chosen' ? range ? range.feet : null : size ?? null, area: tool, size, centered }
  }
  if (numeric) return { feet: Number(numeric[1]) }
  if (range) return range
  if (kind === 'melee' && /\b(?:Reach|Long)\b/i.test(text)) return { feet: rangeLimits.close * 2 }
  if (kind === 'melee' || /\bTouch\b/i.test(text)) return { feet: rangeLimits.close }
  if (kind === 'ranged' || /\b(Remote|hear|hears|senses|see|sees|sight)\b/i.test(text)) return { feet: null }
}

function profileRows(id: string) {
  const profile = gmReferenceProfileById.get(id)
  if (!profile) return []
  const rows: string[] = []
  for (const line of profile.actions) {
    if (/^(ABILITIES|VARIANTS)$/.test(line)) break
    if (line === 'ACTIONS') continue
    if (!rows.length || /^[^:[\]]+(?:\[|:)/.test(line) && !/^(?:Cd\d|which\s)/i.test(line)) rows.push(line)
    else rows[rows.length - 1] += ' ' + line
  }
  return rows
}

const goblinActions = {
  warrior: ["Dagger [Melee Attack]: 2 (d4)", "Dagger Throw [Ranged Attack, Near]: 2 (d4)"],
  mage: ['Apoplex [Cast, Remote | Will] (3/Day): Berserk (Cd4)', "Flare [Cast, 10' Sphere | Reflex] (3/Day): 7 (2d6)",
    'Staff [Melee Attack]: 2 (d4)'],
}
const goblinActionsPt: Record<string, string> = {
  Dagger: 'Adaga [Ataque corpo a corpo]: 2 (d4)',
  'Dagger Throw': 'Arremessar adaga [Ataque à distância, Próximo]: 2 (d4)',
  Apoplex: 'Apoplexia [Conjuração, Remota | Vontade] (3/dia): Enfurecido (Cd4)',
  Flare: 'Clarão [Conjuração, Esfera de 3 m | Reflexo] (3/dia): 7 (2d6)',
  Staff: 'Cajado [Ataque corpo a corpo]: 2 (d4)',
}

function gmProfileActions(id: string, goblinRole?: GmEnemy['goblinRole']): GmTacticalAction[] {
  const profile = gmReferenceProfileById.get(id)
  const canTranslate = profile?.beast?.actions ?? creatureActions[id]?.actions?.map(({ pt, en }) => ({
    pt: `${pt.name}: ${pt.text}`, en: `${en.name}: ${en.text}`,
  }))
  const goblin = id === 'goblin' && goblinRole ? goblinActions[goblinRole] : undefined
  const printed = goblin ?? profile?.beast?.actions.map(({ en }) => en) ?? profileRows(id)
  const inevitable = profile?.actions.some((line) => /^Inevitable: Its attacks always hit/i.test(line))
  return printed.map((row, index): GmTacticalAction => {
    const separator = row.search(/:(?![^[]*\])/)
    const header = separator < 0 ? row : row.slice(0, separator)
    const procedure = separator < 0 ? undefined : row.slice(separator + 1).trim()
    const name = header.replace(/^\d+\s+/, '').split(/\s*\[/)[0].trim()
    const tags = header.slice(name.length)
    const translated = canTranslate?.find(({ en }) => en.toLowerCase().startsWith(`${name.toLowerCase()}:`) ||
      en.toLowerCase().startsWith(`${name.toLowerCase()} [`))?.pt
    const pt = profile?.adventure?.actions[index] ?? (goblin && goblinActionsPt[name]) ?? translated ?? gmProfileActionsPt[id]?.[name]
      ?? (profile && profile.translation.length === printed.length ? profile.translation[index] : undefined)
    const localizedName = pt?.split(/\s*\[|:/)[0].trim()
    const kind = name === 'Ataque múltiplo' || /^Combo(?::|\s|$)/i.test(name) ? 'combo'
      : /\[Melee\b/i.test(tags) ? 'melee' : /\[Ranged\b/i.test(tags) ? 'ranged' : /\bCast\b/i.test(tags) ? 'cast' : 'other'
    const explicit = /[\[|]\s*(Endure|Reflex|Will)\b/i.exec(header)?.[1]?.toLowerCase()
    const save = explicit === 'endure' ? 'fortitude' : explicit === 'will' ? 'will' : explicit === 'reflex'
      || kind === 'melee' || kind === 'ranged' || /\bAttack\b/i.test(header) ? 'reflex' : undefined
    const recharge = /\bRecharge\s+([^)]*)/i.exec(header)?.[1]?.trim()
    const alwaysHits = !!inevitable && (kind === 'melee' || kind === 'ranged' || /\bAttack\b/i.test(header))
    return { id: `creature-${index}`, names: [localizedName || name, name], kind, range: printedRange(tags, kind),
      detail: [pt ?? row, profile?.adventure?.actions[index] ?? row], save: alwaysHits ? undefined : save, header, procedure, recharge, alwaysHits }
  })
}

export function gmCreatureActions(enemy: GmEnemy | undefined): GmTacticalAction[] {
  if (!enemy) return []
  const actions = gmProfileActions(enemy.profileId ?? '', enemy.goblinRole)
  // Numbered results inherit delivery from the action that rolled them.
  if (enemy.profileId==='ogler' || enemy.profileId==='sphinx-archon') {
    const parent = actions.find(a=>/^Roll d[48]\b/i.test(a.procedure ?? ''))
    for (const effect of actions) {
      if (/^\d+\s/.test(effect.header ?? '')) effect.range ??= parent?.range
    }
  }
  const winter = enemy.profileId==='titio-embrulhadora' || enemy.profileId==='titio-boneco'
  return [...actions.filter(a=>!winter || (a.kind==='combo' ? winterSequence(enemy).length>0 : a.id!=='creature-2'||winterArms(enemy).length>0)), { ...gmManualAction, detail: enemy.attacks.trim() ? [enemy.attacks, enemy.attacks] : undefined }]
}

type Heights=import('./gm-relief').ReliefIndex
export const gmVerticalSeparation = (actor: GmToken, target: GmToken) =>
  Math.floor((actor.levitating ?? 0) / feetPerSquare) - Math.floor((target.levitating ?? 0) / feetPerSquare)

export function gmActionDistance(actor: GmToken, target: GmToken, at?:Heights) {
  const origins = gmFootprintCells(actor)
  const rise = gmVerticalSeparation(actor, target)
  return Math.min(...gmFootprintCells(target).map(cell => gmActionCellDistance(origins, cell, at, rise)))
}

export function gmActionCellDistance(origins: readonly GmPoint[], cell: GmPoint, at?:Heights, rise = 0) {
  let minimum = Infinity
  for (const origin of origins) {
    const dx = Math.abs(origin.x - cell.x)
    const dy = Math.abs(origin.y - cell.y)
    // Close reach includes every adjacent square in Vagabond, including diagonals.
    const dz = Math.abs(rise + (at?.(origin.x,origin.y)?.level ?? 0) - (at?.(cell.x,cell.y)?.level ?? 0))
    const distance = dx <= 1 && dy <= 1 && dz<=1 ? Math.max(dx, dy,dz) : dz?Math.hypot(dx,dy,dz):Math.hypot(dx,dy)
    minimum = Math.min(minimum, distance)
  }
  return minimum * feetPerSquare
}

export function gmInGeometricRange(actor: GmToken, target: GmToken, range: GmActionRange,at?:Heights) {
  if (actor.id === target.id) return !!range.self
  return range.feet === null || gmActionDistance(actor, target,at) <= range.feet
}
