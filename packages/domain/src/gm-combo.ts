import type { GmTacticalAction } from './gm-action-range'
import type { GmEnemy } from './gm-table'
import { winterSequence } from './gm-winter'

// References are action IDs, never translated labels or array positions.
export type GmCombo = {
  source: string
  steps: string[]
  index: number
  hits?: number
  victim?: string
}

export type ComboOption = {
  steps: GmTacticalAction[]
  // No persistent counter tracks severed heads or tentacles.
  count?: 'heads' | 'limbs'
}

const normalize = (label:string) => label.toLowerCase().replace(/^\(\+\d+\)\s*/, '').trim().replace(/s$/, '')
const countByProfile: Record<string, number> = {
  hydra:8, 'false-hydra':1, hydrangean:3, kraken:8, roper:6, carcolh:6, 'octopus-giant':4,
}

export function gmComboOptions(enemy:GmEnemy, combo:GmTacticalAction, actions:readonly GmTacticalAction[]):ComboOption[] {
  if (combo.kind !== 'combo') return []
  const parts = actions.filter(a=>a.kind !== 'combo' && a.id !== 'manual')
  const profile = enemy.profileId ?? ''
  const winter = winterSequence(enemy)
  const lookup = (name:string) => parts.find(a=>a.id===name || normalize(a.names[1])===normalize(name))
  const option = (names:string[]):ComboOption[] => {
    const steps = names.map(lookup)
    return steps.length && steps.every((a):a is GmTacticalAction=>!!a) ? [{steps}] : []
  }
  if (winter.length) return option(winter)
  const count = countByProfile[profile]
  if (count) {
    const heads = profile.includes('hydra')
    const hit = heads ? 'Bite' : profile==='roper' ? 'Tendril' : 'Tentacle'
    const tail = profile==='roper' || profile==='carcolh' ? ['Bite'] : []
    return option([...Array(count).fill(hit), ...tail]).map(o=>({...o,count:heads?'heads':'limbs'}))
  }
  // Alternatives with a shared prefix, an implicit count or a statblock alias.
  switch (profile) {
    case 'mantis-giant': return option(['Claw','Claw'])
    case 'chimera': return ['Breath',"Dragon's Bite"].flatMap(end=>option(['Claw','Claw','Horn',"Lion's Bite",end]))
    case 'dragon-turtle': return ['Steam Breath','Bite'].flatMap(end=>option(['Claw','Claw',end]))
    case 'skeleton-giant': return ['Colossal Sword','Weapon'].flatMap(hit=>option([hit,hit]))
    case 'questing-beast': return option(['Claw','Claw','Bite'])
    case 'wererat': return option(['Weapon','Bite'])
    case 'pit-fiend': return option(['Mace','Bite','Tail'])
    case 'archmage':
    case 'sphinx':
    case 'sphinx-archon': {
      const casts = parts.filter(a=>a.kind==='cast' || a.names[1]==='Roar')
      return profile==='archmage'
        ? casts.flatMap(first=>casts.map(second=>({steps:[first,second]})))
        : casts.flatMap(last=>option(['Claw','Claw',last.id]))
    }
    // Feral Shift needs an actual form decision before its new actions exist.
    case 'druid': return []
  }
  const text = combo.procedure?.split('.')[0] ?? ''
  return text.split(/\s+or\s+/i).flatMap(branch=>{
    const names:string[] = []
    for (const piece of branch.replace(/[,;]\s*$/, '').split(/,\s*(?:and\s+)?|\s+and\s+/i)) {
      const match = /^(\d+)(?:\s*\(d\d+\))?\s*[×x]\s*(.+)$/i.exec(piece.trim())
      if (!match || +match[1] > 32) return []
      for(let i=0;i<+match[1];i++) names.push(match[2])
    }
    return option(names)
  })
}

export function comboSteps(option: ComboOption, count: number) {
  if (!option.count) return option.steps
  const first = option.steps[0]
  return [...Array<GmTacticalAction>(Math.min(32, Math.max(1, Math.trunc(count)))).fill(first),
    ...option.steps.filter(a=>a!==first)]
}

export function comboAvailable(enemy:GmEnemy, steps:readonly GmTacticalAction[]) {
  const used = new Map(enemy.dailyUses?.map(row=>[row.action,row.spent]))
  for (const step of steps) {
    if (enemy.recharges?.some(row=>row.action===step.id)) return false
    const limit = /(\d+)\/Day/i.exec(step.header ?? '')
    const n = (used.get(step.id) ?? 0) + 1
    if (limit && n > +limit[1]) return false
    used.set(step.id,n)
  }
  return true
}

// Resolve the bestiary's numbered effect tables once at declaration. The chosen
// IDs live in the draft so reloading or undoing cannot roll different effects.
export function declareCombo(steps:readonly GmTacticalAction[], actions:readonly GmTacticalAction[], random=Math.random) {
  return steps.map(step=>{
    const die = /^Roll d(4|8)\b/i.exec(step.procedure ?? '')
    if (!die) return step
    const index = actions.indexOf(step)
    const effects = actions.slice(index+1,index+1+Number(die[1]))
    if (index<0 || effects.length!==Number(die[1]) || effects.some((a,i)=>parseInt(a.header ?? '')!==i+1)) return step
    return effects[Math.floor(random()*effects.length)]
  })
}
