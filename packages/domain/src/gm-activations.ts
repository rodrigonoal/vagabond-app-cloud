import { ancestries, classes } from '@vagabond/rulebook/people'
import { perkById } from './abilities'
import { classFeaturesAt } from './character'
import type { CombatEffect, Flourish, SpellVisual } from './gm-combat-effect'
import { gmLimits, patchGmEncounter, type GmEncounter, type GmHero, type GmTable } from './gm-table'

type Target = 'self' | 'one' | 'many' | 'heal' | 'recover'
type Profile = [Target, Flourish['pattern'], SpellVisual]

const profiles:Record<string,Profile> = {
  catalyze:['self','craft','gas'], 'alchemist-mix':['many','craft','goop'], 'alchemist-prima-materia':['self','craft','forge'],
  'bard-audacity':['one','rally','color'], 'jester-mockery':['many','bind','confuse'], 'jester-perfect-goad':['one','bind','doom'],
  'dancer-evasive':['self','rush','gust'], 'dancer-captivator':['one','rally','charm'], 'dancer-double-time':['many','rush','tempo'],
  'druid-beast-mode':['self','guard','beast'], 'fighter-harrying':['one','strike','hand'],
  'shooting-irons':['one','aim','erupt'], 'gunslinger-high-noon':['one','aim','light'],
  'luminary-overheal':['heal','pulse','hymn'], 'luminary-ever-cure':['one','pulse','dispel'],
  enspell:['self','craft','enchant'], 'magus-magi-s-rite':['self','craft','enchant'], 'revelator-smite':['one','strike','bless'], 'magus-esoteric-flow':['one','strike','enchant'],
  'magus-sword-sorcery':['one','strike','zap'], 'gold-sink':['self','craft','junk'],
  'merchant-diamond-hands':['self','craft','freeze'], 'merchant-opportunist':['self','rush','junk'],
  'rope-a-dope':['one','strike','gust'], 'rogue-evasive':['self','rush','fade'], 'rogue-agile-maneuver':['self','rush','blink'],
  'rogue-lethal-weapon':['self','rush','shade'], 'sorcerer-overpowered':['self','pulse','frostburn'],
  'crowd-control':['one','strike','aqua'], stalwart:['self','guard','ward'],
  'vanguard-force-unrelenting':['one','strike','erupt'], 'witch-soul-link':['one','bind','leech'], 'wizard-extracurricular':['many','craft','portal'],
  'beat-rush':['one','rush','hand'], 'celestial-illuminator':['one','pulse','moon'], 'cross-counter':['one','strike','apoplex'],
  cryptozoologist:['one','aim','beast'], 'deft-hands':['self','rush','hand'], 'drunken-master':['one','strike','junk'],
  'esoteric-recall':['self','craft','guide'], 'fallaway-reverse':['one','guard','gust'], 'fluid-motion':['self','rush','aqua'],
  'heightened-cognition':['self','pulse','guide'], 'heightened-intellect':['self','pulse','knock'], 'heightened-magnetism':['self','pulse','charm'],
  'infesting-burst':['many','pulse','gas'], 'inspiring-presence':['many','rally','bless'], 'instant-weapon':['one','strike','forge'],
  'limit-break':['self','pulse','erupt'], medic:['heal','pulse','cure'], mesmer:['one','bind','charm'],
  'mounted-combatant':['one','guard','beast'], necromancer:['heal','pulse','raise'], 'peerless-athlete':['self','rush','sprout'],
  'perfect-parry':['one','guard','freeze'], poisoner:['self','craft','goop'], protector:['one','guard','bless'],
  provoker:['one','bind','fear'], 'quick-draw':['one','aim','missile'], rally:['many','rally','hymn'], resourceful:['self','craft','hand'],
  ricochet:['one','aim','zap'], ritualist:['self','craft','portal'], sage:['one','rally','guide'], 'second-wind':['recover','pulse','gust'],
  selfless:['one','guard','life'], sharpshooter:['self','aim','guide'], 'snareroot-trapper':['one','bind','sprout'],
  transvection:['one','rush','levitate'], vituperation:['one','bind','mute'], witchsight:['self','aim','shade'],
  'corpse-exploder':['many','pulse','doom'], 'covering-fire':['one','aim','burn'],
  counterspell:['one','guard','dispel'], innervate:['one','pulse','guide'], portalmancer:['one','craft','portal'],
  'reflective-barrier':['one','guard','ward'], 'rune-scribe':['self','craft','enchant'], 'vampiric-embrace':['one','pulse','leech'],
  athame:['self','craft','enchant'], conjurer:['self','pulse','portal'], salbenist:['self','craft','goop'],
  'breath-attack':['self','pulse','burn'], 'harpy-flight':['self','rush','levitate'], fearless:['self','guard','fear'],
  'filthy-bite':['one','strike','gas'],
}

type Rule = {id:string; name:string; original:string; text:string}
const sources = [
  ...classes.flatMap(owner=>classFeaturesAt(owner,10).map(rule=>({rule,group:'class',owner:owner.id}))),
  ...[...perkById.values()].map(rule=>({rule,group:'perk',owner:''})),
  ...ancestries.flatMap(owner=>owner.features.map(rule=>({rule,group:'trait',owner:owner.id}))),
]
const externalEffects = new Set([
  'alchemist-mix','luminary-overheal','luminary-ever-cure','magus-magi-s-rite','magus-sword-sorcery',
  'sorcerer-overpowered','witch-soul-link','wizard-extracurricular','celestial-illuminator',
  'infesting-burst','necromancer','ricochet','snareroot-trapper','corpse-exploder','conjurer',
])
export const activations = new Map(Object.entries(profiles).map(([id,[target,pattern,tone]])=>{
  const source=sources.find(entry=>entry.rule.id===id)
  if (!source) throw Error(`Missing activation: ${id}`)
  const rule:Rule=source.rule
  const flourish:Flourish={pattern,tone,...(!externalEffects.has(id) && {sprite:true as const})}
  return [id,{...source,rule,target,flourish}] as const
}))

export function heroActivations(hero:GmHero) {
  const combat=hero.combat
  const grants=new Set(combat?.perks)
  for (const rule of [...combat?.features??[],...combat?.traits??[]]) {
    const key=rule.id ?? sources.find(entry=>entry.rule.original===rule.names[1] || entry.rule.name===rule.names[0])?.rule.id
    if (key) grants.add(key)
  }
  if (combat?.classId && !combat.features?.length) {
    const owner=classes.find(entry=>entry.id===combat.classId)
    if (owner) for (const rule of classFeaturesAt(owner,hero.level??1)) grants.add(rule.id)
  }
  return [...activations.values()].filter(item=>grants.has(item.rule.id))
}

export type ActivationReport = {heroId:number; activation:string; targets:number[]; english:boolean; override?:boolean; healing?:number}

export function planActivation(table:GmTable,board:GmEncounter,report:ActivationReport) {
  const session=table.sessions.find(item=>item.encounters.includes(board))
  const hero=table.heroes.find(item=>item.id===report.heroId && !item.archived)
  const source=board.tokens.find(token=>token.heroId===report.heroId)
  const action=activations.get(report.activation)
  if (!session || !hero || !source || !action || !board.heroIds.includes(hero.id) ||
      (!report.override && !heroActivations(hero).includes(action))) return
  const {rule,target,flourish}=action
  const self=target==='self' || target==='recover'
  const targets=self ? [source.id] : [...new Set(report.targets)]
  if (!targets.length || target!=='many' && targets.length!==1 ||
    targets.some(id=>!board.tokens.some(token=>token.id===id && token.kind!=='object'))) return
  const recipient=board.tokens.find(token=>token.id===targets[0])!
  const heals=target==='heal' || target==='recover'
  const amount=report.healing??0
  if (heals && (!Number.isSafeInteger(amount) || amount<=0 || amount>gmLimits.number)) return
  let recovered=0
  const restore=<T extends {hp?:number|null;maxHp?:number|null}>(item:T)=>{
    if (!heals || item.hp==null || item.maxHp==null || item.hp<=0 || item.hp>=item.maxHp) return item
    recovered=Math.min(item.maxHp-item.hp,amount)
    return {...item,hp:item.hp+recovered}
  }
  const heroes=heals ? table.heroes.map(item=>item.id===recipient.heroId ? restore(item) : item) : table.heroes
  const next=patchGmEncounter({...table,heroes},session.id,board.id,current=>({
    ...current,
    enemies:heals ? current.enemies.map(item=>item.id===recipient.enemyId ? restore(item) : item) : current.enemies,
    tokens:current.tokens.map(token=>token===source ? {...token,lastActivation:{id:rule.id,round:board.time.round,targets}} : token),
  }))
  if (heals && !recovered) return
  const effect:CombatEffect={attacker:source.id,targets,damageType:'magic',result:'contact',flourish,
    ...(recovered && {recovered,cues:['heal'] as const})}
  return {next,effects:[effect],name:report.english?rule.original:rule.name}
}