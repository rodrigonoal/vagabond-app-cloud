import { describe, expect, it } from 'vitest'
import { gmSetHex, hexedTokens } from '@vagabond/domain/gm-visual-status'
import { gmSyncRage } from '@vagabond/domain/gm-equipment'
import { gmBackup, readGmBackup, removeGmEnemy, type GmCondition, type GmTable } from '@vagabond/domain/gm-table'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { initialDecisions, type Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { battleFixture } from './fixtures/gm-battle'

function change(table: GmTable, conditions: GmCondition[]) {
  return gmSyncRage(table, { ...table, heroes: table.heroes.map((h,i) => i ? h : {...h, conditions}) })
}

describe('GM class controls', () => {
  it.each([1,4,8])('applies Rage to a level %i dagger and restores the original damage', level => {
    const { hero, table } = battleFixture()
    hero.level = level
    const state: Decisions = { ...initialDecisions, heroClass:'barbarian', ancestry:'orc',
      purchases:[{ id:'dagger',quantity:1 }], weapons:[{ item:'dagger', copy:1, grip:'1h', hand:'left' }] }
    hero.combat = gmSharedSheetContext(deriveCharacter(state), undefined, state).combat
    const dagger = (t: GmTable) => t.heroes[0].combat!.attacks.find(a=>a.names[1]==='Dagger')!.damage
    expect(dagger(table)).toBe('d4')
    const on = change(table,['frightened','berserk'])
    expect(on.heroes[0].conditions).toEqual(['berserk'])
    expect(on.heroes[0].combat!.rageReduction).toBe(1)
    expect(dagger(on)).toBe(level===1 ? 'd6' : 'd6! + '+level/4)
    expect(on.heroes[0].combat!.attacks.find(a=>a.names[1]==='Unarmed')?.damage).toBe('1')
    const saved = readGmBackup(gmBackup(on))!
    const off = change(saved, ['incapacitated','berserk'])
    expect(off.heroes[0].conditions).toEqual(['incapacitated'])
    expect(off.heroes[0].combat!.rageReduction).toBeUndefined()
    expect(dagger(off)).toBe('d4')
  })

  it('restores legacy attacks with custom bonuses and leaves breath alone',()=>{
    const { hero, table } = battleFixture()
    hero.combat!.classId = 'barbarian'
    hero.combat!.attacks.push({ names:['Sopro','Breath Attack'], damage:'2d6!', cone:true,range:15 })
    const on = change(table,['berserk'])
    expect(on.heroes[0].combat!.attacks.map(a=>a.damage)).toEqual(['d10! + 2','2d6!'])
    expect(change(on,[]).heroes[0].combat!.attacks.map(a=>a.damage)).toEqual(['d8 + 1','2d6!'])
  })

  it('keeps the selected enemy id through duplicate names, transfers, saves and removal',()=>{
    const {table,hero,encounter} = battleFixture()
    hero.combat!.classId='witch'
    hero.combat!.hexTarget='Goblin'
    encounter.enemies[1].name='Goblin'
    const first = gmSetHex(encounter,hero,2,'burn')
    expect([...hexedTokens(first,[hero])]).toEqual([3])
    const next = gmSetHex(first,hero,1,'freeze')
    expect(next.hexes?.[0].spells).toEqual(['burn','freeze'])
    expect(gmSetHex(next,hero,1,'zap')).toBe(next)
    expect(gmSetHex(first,{...hero, level:2},1,'freeze').hexes?.[0].spells).toEqual(['freeze'])
    table.sessions[0].encounters[0]=next
    const restored = readGmBackup(gmBackup(table))!.sessions[0].encounters[0]
    expect([...hexedTokens(restored,[hero])]).toEqual([2])
    expect([...hexedTokens(removeGmEnemy(restored,1),[hero])]).toEqual([])
    expect([...hexedTokens(gmSetHex(restored,hero,null),[hero])]).toEqual([])
  })
})
