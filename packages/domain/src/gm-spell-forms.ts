import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { eligibleCreature } from '@vagabond/rulebook/creature-profiles'
import { gmDruidProfile } from './gm-druid'
import { gmCenterAnchor } from './gm-path'
import { gmCreatureFootprint, gmProfileSize, gmSetDruidForm } from './gm-size'
import type { GmDruidMarker, GmEncounter, GmEnemy, GmHero, GmToken } from './gm-table'
import { gmInitialMovement, gmMarkerIsPublic } from './gm-table'
import type { Strike } from './gm-offense'

const shape = ({width,height,footprint,size,shape,facing,movementMode}:GmDruidMarker) =>
  ({width,height,footprint,size,shape,facing,movementMode})

function replace(board:GmEncounter, enemy:GmEnemy, marker?:GmDruidMarker):GmEncounter | undefined {
  const token = board.tokens.find(t=>t.enemyId===enemy.id)
  const footprint = board.grid?.mode==='hex' ? undefined : gmCreatureFootprint(enemy)
  const next = shape(marker ?? {...footprint, movementMode:gmInitialMovement(enemy),size:gmProfileSize(enemy)})
  const width = next.width ?? 1, height = next.height ?? 1
  if (token && (width>board.columns || height>board.rows)) return
  const moved:GmToken|undefined = token && { ...token,...next,...(token.shrunk && { shrunk: undefined }),kind:enemy.kind ?? 'enemy',
    ...gmCenterAnchor({x:token.x+((token.width??1)-1)/2,y:token.y+((token.height??1)-1)/2},{width,height},board),
    ...(enemy.raisedBy && { side:'party' as const, color:'green' as const, symbol:'person' as const,
      publication:{...token.publication, visible:gmMarkerIsPublic(token)} }) }
  return {...board, enemies:board.enemies.map(e=>e.id===enemy.id?enemy:e),
    tokens:board.tokens.map(t=>t===token && moved ? moved : t)}
}

// The bestiary druid shifts itself regardless of the caster's own HD.
export function feralShift(board:GmEncounter,id:number,profileId:string) {
  const enemy = board.enemies.find(e=>e.id===id)
  const beast = gmDruidProfile({profileId,variant:0})?.profile
  if (enemy?.profileId!=='druid' || enemy.pendingResolution || !enemy.hp || !beast || beast.hd>2) return
  const marker = board.tokens.find(t=>t.enemyId===id)
  const {variant,armor,goblinRole,split,attacks}=enemy
  const morphed = {profileId:enemy.profileId,variant,armor,goblinRole,split,attacks,marker:marker&&shape(marker.shrunk ?? marker)}
  return replace(board,{...enemy,morphed,profileId,variant:0,armor:beast.armor,
    goblinRole:undefined,split:undefined,attacks:''})
}

// The caster owns the HD and delivery checks. Both play surfaces use the same
// creature replacement and retain the original marker for dismissal.
export function gmPolymorphEnemy(board: GmEncounter, enemy: GmEnemy, beast: string, choice: number) {
  const shapeProfile = gmDruidProfile({ profileId: beast, variant: choice })
  if (!shapeProfile) return
  const marker = board.tokens.find(t => t.enemyId === enemy.id)
  const { profileId, variant, armor, goblinRole, split, attacks } = enemy
  const morphed = enemy.morphed ?? { profileId, variant, armor, goblinRole, split, attacks, marker: marker && shape(marker.shrunk ?? marker) }
  return replace(board, { ...enemy, morphed, profileId: beast, variant: choice, armor: shapeProfile.profile.armor,
    goblinRole: undefined, split: undefined, attacks: '' })
}

export function endEnemyForm(board:GmEncounter,id:number) {
  const enemy = board.enemies.find(e=>e.id===id)
  if (!enemy?.morphed || enemy.pendingResolution) return board
  const {profileId,variant,armor,goblinRole,split,attacks,marker}=enemy.morphed
  return replace(board,{...enemy,profileId,variant,armor,goblinRole,split,attacks,morphed:undefined},marker) ?? board
}

export function raiseProfile(enemy: GmEnemy) {
  const profile = gmCreatureById.get(enemy.profileId ?? '')
  if (enemy.hp === 0 && !enemy.undead && profile && eligibleCreature(profile, 'raise', Infinity)) return profile
}

export function spellBodies(board:GmEncounter, heroes:readonly GmHero[], caster:GmHero, strike:Strike) {
  const raise = strike.action.id==='spell-raise'
  const limit = (caster.level ?? 1)+(strike.effectSteps ?? 0)
  const beast = gmDruidProfile({profileId:strike.beast ?? '',variant:0})
  if (!raise && (!beast || beast.profile.hd>limit)) return
  if (raise && strike.explosive && !caster.combat?.perks.includes('infesting-burst')) return
  let sum = 0
  let next:GmEncounter|undefined = board
  for (const target of strike.targets) {
    if (target.type==='hero') {
      const hero = heroes.find(h=>h.id===target.id)
      if (!hero || raise || (hero.level??1)>limit || !beast) return
      const changed = gmSetDruidForm(next,hero,{profileId:beast.profile.id,variant:0},limit)
      if (changed===next) return
      next=changed
      continue
    }
    const enemy:GmEnemy|undefined = next.enemies.find(e=>e.id===target.id)
    const body = gmCreatureById.get(enemy?.profileId ?? '')
    if (!enemy || !body || body.hd>limit) return
    if (raise) {
      sum += body.hd
      if (sum>limit || enemy.hp!==0 || enemy.undead || !eligibleCreature(body,'raise',limit)) return
      const revived = { ...enemy, kind:'npc' as const, color:'green' as const, symbol:'person' as const,
        raisedBy:caster.id, undead:true as const, hp:enemy.maxHp, remains:undefined, conditions:[], effects:undefined,
        pendingResolution:undefined, morphed:undefined }
      next = replace(next,strike.explosive ? {...revived, profileId:'zombie-boomer',variant:0,goblinRole:undefined,split:undefined,
        hp:13,maxHp:13,armor:0,morale:12, attacks:'',name:'Zumbi explosivo · '+enemy.id } : revived)
    } else if (beast) {
      next = gmPolymorphEnemy(next, enemy, beast.profile.id, 0)
    }
    if (!next) return
  }
  return next
}
