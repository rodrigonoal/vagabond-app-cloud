import type { GmEncounterState, GmEnemy, GmTimedEffect } from './gm-table'

export function winterProtection(board:Pick<GmEncounterState,'weather'|'tokens'>, enemy?:GmEnemy) {
  if (enemy?.profileId !== 'titio-doce' || !board.weather?.snow || enemy.winter?.covered || !enemy.hp) return false
  const token = board.tokens.find(t=>t.enemyId===enemy.id)
  return !!token && !board.weather.sheltered?.some(p=>p.x===token.x && p.y===token.y)
}

export function winterArms(enemy:GmEnemy) {
  const count = enemy.profileId==='titio-embrulhadora' ? 8 : enemy.profileId==='titio-boneco' ? 4 : 0
  return Array.from({length:count},(_,i)=>i+1).filter(id=>!enemy.winter?.arms?.includes(id))
}

export function severArm(enemy:GmEnemy, arm:number) {
  if (!winterArms(enemy).includes(arm)) return enemy
  return {...enemy,winter:{...enemy.winter, arms:[...enemy.winter?.arms ?? [],arm]}}
}

export function winterSequence(enemy:GmEnemy) {
  switch(enemy.profileId) {
    case 'titio-rodolpho': return ['creature-1','creature-2']
    case 'titio-duende': return ['creature-1','creature-1']
    case 'titio-embrulhadora': return winterArms(enemy).map(()=>'creature-2')
    case 'titio-boneco': return [...winterArms(enemy).slice(0,2).map(()=>'creature-2'),'creature-1']
    default: return []
  }
}

export function winterCountdown(enemy:GmEnemy, name:string,timing:GmTimedEffect['timing']) {
  const effects = enemy.effects ?? []
  if (effects.length >= 24 || effects.some(e=>e.name===name)) return enemy
  return {...enemy, effects:[...effects,{id:Math.max(0,...effects.map(e=>e.id))+1,name,timing,die:4 as const}]}
}
