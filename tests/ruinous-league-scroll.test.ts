import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin, type Decisions } from '@vagabond/domain/choices'
import { itemCatalog, leagueScrollId, purchasePrice } from '@vagabond/domain/gear'
import { planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import { readLeagueScroll, scrollTargets } from '../apps/web/src/ruinous-league/enchantment'
import { advanceLeagueBattle, beginLeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { acceptLeagueWeaponCheck, applyLeagueWeaponAttack, beginLeagueWeaponAttack, rollLeagueWeaponCheck } from '../apps/web/src/ruinous-league/hero-attack'
import { savedMimicBattle } from './fixtures/league-exploration'
import { advancedPlayClass } from './fixtures/class-play'

const reader = (): Decisions => ({ ...advancedPlayClass('vanguard', 1),
  weapons: [{ item: 'dagger', hand: 'left', copy: 2, grip: '1h' }],
  tracking: { inventory: [{ id: leagueScrollId, quantity: 1 }, { id: 'dagger', quantity: 2 }] } })

describe('Enchantment Scroll in the League', () => {
  it('only consumes one carried scroll and keeps both held daggers distinct', () => {
    const state = reader()
    state.weapons.push({ ...state.weapons[0], hand: 'right', copy: 1 })
    const next = readLeagueScroll(state, 'dagger-1')!
    expect(next.weapons).toEqual([{ item: 'dagger', hand: 'left', copy: 1, grip: '1h' },
      { item: 'league-enchanted-dagger', hand: 'right', copy: 1, grip: '1h' }])
    expect(deriveCharacter(next).gear.attacks.map(a => [a.id, a.mechanics.damage.bonus])).toEqual([
      ['dagger-1', 0], ['league-enchanted-dagger-1', 1],
    ])
    expect(scrollTargets(next)).toBeUndefined()
    expect(readLeagueScroll(next, 'dagger-1')).toBeUndefined()
    expect(state.tracking!.inventory).toEqual(reader().tracking!.inventory)
    expect(itemCatalog.find(item => item.id === next.weapons[1].item)).toBeUndefined()
    expect(purchasePrice({ id: leagueScrollId, quantity: 1 })).toBe(100 * coin.gold)
  })

  it('rejects stored scrolls, unheld targets, active effects and stacking', () => {
    const state = reader()
    expect(readLeagueScroll(state, 'dagger-1')).toBeUndefined()
    expect(readLeagueScroll({ ...state, stored: { [leagueScrollId]: 1 } }, 'dagger-2')).toBeUndefined()
    expect(readLeagueScroll({ ...state, tracking: { ...state.tracking,
      weaponOils: [{ item: 'dagger', copy: 2, oil: 'oil-flask' }] } }, 'dagger-2')).toBeUndefined()
    state.tracking!.inventory![0].quantity = 2
    const next = readLeagueScroll(state, 'dagger-2')!
    expect(scrollTargets(next)?.scroll.carried).toBe(1)
    expect(readLeagueScroll(next, 'league-enchanted-dagger-1')).toBeUndefined()
  })

  it('spends an Action and leaves a recoverable enhanced weapon after a throw', () => {
    const battle = savedMimicBattle().battle!
    const hero = { id: 1, choices: reader() }
    const start = beginLeagueBattle(battle.encounter, [hero], 13000)!
    const command = { kind: 'read-scroll', hero: 1, weapon: 'dagger-2' } as const
    const after = advanceLeagueBattle(start, command)!
    expect(after.encounter.acted?.heroIds).toContain(1)
    expect(advanceLeagueBattle(after, command)).toBeUndefined()
    const request = { weapon: 'league-enchanted-dagger-1', skill: 'melee', target: 8, source: 'pierce', thrown: true } as const
    const attack = beginLeagueWeaponAttack(start.encounter, after.heroes[0], request, 13000)!
    const applied = applyLeagueWeaponAttack(acceptLeagueWeaponCheck(rollLeagueWeaponCheck(attack, 'roll')!)!)!
    const item = applied.receipt!.thrown!.item
    expect(item.id).toBe('league-enchanted-dagger')
    const choices = applied.hero.choices
    const patch = planInventoryReceipt(choices, deriveCharacter(choices), item).patch
    expect(patch).toBeDefined()
    const recovered = deriveCharacter({ ...choices, ...patch, weapons: after.heroes[0].choices.weapons })
    expect(recovered.gear.attacks[1].mechanics.damage.bonus).toBe(1)
  })
})
