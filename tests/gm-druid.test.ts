import { describe, expect, it } from 'vitest'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { creatureProfiles, eligibleCreature } from '@vagabond/rulebook/creature-profiles'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { gmDruidBeasts, gmDruidDamageDefense, gmDruidFeatures, gmDruidForms, gmDruidProfile, gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { projectGmScene, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { gmActionConsequences, gmApplyResolution, gmMatchingRecipient, gmResolutionRecipients, gmResolutionPreview, newGmResolution } from '@vagabond/domain/gm-resolution'
import { gmApplyDruidForm, gmCreatureFootprint, gmPlaceSizedParticipant, gmTokenSize } from '@vagabond/domain/gm-size'
import { initialGmTable, gmSizes, newEncounter } from '@vagabond/domain/gm-table'
import type { GmDruidForm, GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'

const hero: GmHero = {
  id: 1, name: 'Lua', ancestry: 'Anã', heroClass: 'Druida', level: 10, hp: 29, maxHp: 52, mana: 11, maxMana: 20,
  armor: 9, speed: 8, travelSpeed: 10, color: 'green', symbol: 'leaf', conditions: ['sickened'], archived: false, notes: '',
  saves: { fortitude: 11, reflex: 12, will: 13 },
  combat: { classId: 'druid', castCheck: { names: ['Sobrevivência', 'Survival'], difficulty: 12 }, attacks: [
    { names: ['Espada longa', 'Longsword'], damage: 'd8', range: 5 },
  ], spells: ['polymorph'], perks: ['shapechanger'], modes: ['climb'], luck: 3, fatigue: 0, modifiers: [] },
}
const token: GmToken = { id: 1, heroId: 1, name: '', kind: 'hero', color: 'green', symbol: 'leaf', size: 'medium',
  shape: 'diamond', x: 16, y: 16, facing: 'east' }
const action = { id: 'flame', names: ['Chama', 'Flame'] as [string, string], kind: 'cast' as const, save: 'reflex' as const, procedure: '7 (2d6) Fire' }
const enemy: GmEnemy = { id: 2, hp: 3, maxHp: 3, name: 'Mago', armor: 0, morale: 6, attacks: '', conditions: [] }

function fixture(placed = true) {
  const table = initialGmTable()
  table.heroes = [hero]
  const session = table.sessions[0]
  const encounter = session.encounters[0]
  Object.assign(encounter, { columns: 30, rows: 30, heroIds: [hero.id], enemies: [enemy], tokens: placed ? [token] : [] })
  session.encounters.push({ ...newEncounter(2), heroIds: [hero.id] })
  session.nextEncounterId = 3
  return { table, session, encounter }
}

const forms = gmDruidBeasts.flatMap((profile) => creatureVariants(profile).map((variant, index) => ({
  label: `${profile.original} · ${variant.size}`, profile, variant, form: { profileId: profile.id, variant: index },
})))

describe('Metamorfose do druida no encontro', () => {
  it('cobre cada forma elegível do catálogo e aplica Selvageria nos níveis corretos', () => {
    const limits = [1, 2, 3, 5, 6, 7, 8, 10, 11, 12]
    limits.forEach((limit, index) => {
      const current = { ...hero, level: index + 1 }
      const profiles = creatureProfiles.filter((item) => eligibleCreature(item, 'druid', limit))
      expect(gmDruidForms(current).map(({ id }) => id)).toEqual(profiles.map(({ id }) => id))
      expect(gmDruidFeatures(current).savagery).toBe(limit - index - 1)
    })
    expect(gmDruidForms({ ...hero, heroClass: 'Guerreira', combat: undefined })).toEqual([])
    expect(forms).toHaveLength(76)
    expect(gmDruidForms(hero).some(({ id }) => id === 'mastodon')).toBe(false)
    expect(gmDruidForms(hero, 1).some(({ id }) => id === 'mastodon')).toBe(true)
    const { table } = fixture(false)
    const choice = { profileId: 'mastodon', variant: 0 }
    expect(gmApplyDruidForm(table, 1, 1, 1, choice)).toBe(table)
    const amplified = gmApplyDruidForm(table, 1, 1, 1, { ...choice, upcast: 1 })
    expect(gmHeroForm(amplified.sessions[0].encounters[0], 1)?.profileId).toBe('mastodon')
  })

  it('seleciona voo na colocação e restaura o movimento anterior ao deixar uma forma alada', () => {
    const { table, encounter } = fixture()
    encounter.tokens = [{ ...token, movementMode: 'climb' }]
    encounter.enemies = [{ ...enemy, profileId: 'bee-giant' }]
    const placed = gmPlaceSizedParticipant(encounter, { type: 'creature', id: enemy.id }, { x: 2, y: 2 })
    expect(placed.tokens.find(t => t.enemyId === enemy.id)?.movementMode).toBe('fly')
    const bat = gmApplyDruidForm(table, 1, 1, 1, { profileId: 'bat-giant', variant: 0 })
    expect(bat.sessions[0].encounters[0].tokens[0].movementMode).toBe('fly')
    const frog = gmApplyDruidForm(bat, 1, 1, 1, { profileId: 'frog-toad', variant: 0 })
    expect(frog.sessions[0].encounters[0].tokens[0].movementMode).toBeUndefined()
    for (const active of [bat, frog]) {
      const restored = gmApplyDruidForm(active, 1, 1, 1)
      expect(restored.sessions[0].encounters[0].tokens[0].movementMode).toBe('climb')
    }
  })

  it.each(forms)('$label usa a ficha da fera, preserva o druida e restaura seu marcador', ({ profile, variant, form }) => {
    const { table, session, encounter } = fixture()
    const changed = gmApplyDruidForm(table, session.id, encounter.id, hero.id, form)
    const board = changed.sessions[0].encounters[0]
    const active = gmHeroForm(board, hero.id)!
    const shape = gmDruidProfile(active)!
    expect(shape.profile).toBe(profile)
    expect(shape.variant).toEqual(variant)
    expect(changed.heroes[0]).toBe(hero)
    expect(changed.sessions[0].encounters[1].druidForms).toBeUndefined()
    const marker = board.tokens[0]
    const expected = gmCreatureFootprint(form)!
    expect(marker).toMatchObject({ width: expected.width, height: expected.height, footprint: expected.footprint, heroId: 1 })
    expect(gmSizes[gmTokenSize(marker, [], [hero])]).toBe(variant.size.toLowerCase())
    const movement = gmParticipantMovement(marker, hero, undefined, active)
    expect(movement.speeds).toEqual(shape.speeds)
    expect(movement.effective).toBeGreaterThan(0)
    if (profile.stats.Speed?.startsWith("0'")) expect(movement.modes).not.toContain('walk')
    const { participant } = gmResolutionRecipients(board, [hero], enemy.id)[0]
    expect(participant).toMatchObject({ armor: Number.parseInt(profile.stats.Armor!, 10), hp: hero.hp, maxHp: hero.maxHp, mana: hero.mana, saves: hero.saves })
    expect(gmFormConditions(hero.conditions, active)).toEqual(profile.id === 'badger' ? [] : ['sickened'])

    const combined = gmHeroActions(hero, 'remote', active)
    expect(combined.map(({id}) => id)).toEqual(expect.arrayContaining(['weapon-0','spell-polymorph']))
    expect(marker.movementMode).toBe(shape.speeds.fly ? 'fly' : undefined)
    const actions = combined.filter(entry => entry.id.startsWith('beast-'))
    if (profile.beast) expect(actions).toHaveLength(profile.beast.actions.length)
    expect(actions.length).toBeGreaterThan(0)
    expect(actions.every((entry) => entry.id.startsWith(`beast-${profile.id}-`) && entry.detail?.every(Boolean))).toBe(true)
    expect(new Set(actions.map(({ id }) => id)).size).toBe(actions.length)
    for (const entry of actions) {
      expect(entry.notes?.[0][0]).toContain('Sobrevivência · 12')
      if (entry.attackBonus !== undefined) expect(entry.attackBonus).toBe(2)
      const literal = /^([0-9]+)\s+\([0-9]*d[0-9]+!?\)/i.exec(entry.procedure ?? '')
      const rules = gmActionConsequences(entry)
      if (literal && rules.dealsHp) expect(rules.average).toBe(Number(literal[1]) + (entry.attackBonus ?? 0))
    }

    const publicMap = projectGmScene({ encounter: board, heroes: [hero] }, initialGmPresentationSettings, 'pt')
    expect(publicMap.tokens[0]).toMatchObject({ name: `Lua · ${profile.name}`, symbol: 'paw',
      width: expected.width, height: expected.height, health: { points: { current: 29, max: 52 } } })
    const reloaded = restoreCloudDesk(JSON.parse(JSON.stringify(splitCloudDesk(changed))))!
    expect(reloaded.sessions[0].encounters[0].druidForms?.[0].profileId).toBe(profile.id)
    const reverted = gmApplyDruidForm(reloaded, session.id, encounter.id, hero.id)
    expect(reverted.sessions[0].encounters[0].druidForms).toBeUndefined()
    expect(JSON.parse(JSON.stringify(reverted.sessions[0].encounters[0].tokens[0]))).toEqual(token)
  })

  it('usa velocidades de natação, voo, escalada, planar, fase e variantes sem importar ajustes humanoides', () => {
    const expected = {
      'whale-killer': { swim: 80 }, 'bat-giant': { walk: 10, fly: 60 },
      'frog-toad': { walk: 20, climb: 20, cling: 20, swim: 20 }, 'lizard-giant-draco': { walk: 40, glide: 70 },
      'blink-dog': { walk: 40, phase: 40 }, 'scorpion-giant': { walk: 30, climb: 10 },
    }
    for (const [profileId, speeds] of Object.entries(expected)) {
      expect(gmParticipantMovement({ ...token, speeds: { walk: 90 } }, hero, undefined, { heroId: 1, profileId, variant: 0 }).speeds).toEqual(speeds)
    }
    expect(gmDruidProfile({ profileId: 'dog', variant: 0 })?.speeds).toEqual({ walk: 30 })
    expect(gmDruidProfile({ profileId: 'dog', variant: 1 })?.speeds).toEqual({ walk: 40 })
    expect(gmDruidProfile({ profileId: 'dog', variant: 2 })).toBeUndefined()
  })

  it('coloca a forma escolhida fora do mapa e mantém as Ações originais quando autorizadas', () => {
    const { table } = fixture(false)
    const form = { profileId: 'whale-killer', variant: 0, ownActions: true, continual: true }
    const changed = gmApplyDruidForm(table, 1, 1, 1, form)
    const board = gmPlaceSizedParticipant(changed.sessions[0].encounters[0], { type: 'hero', id: 1 }, { x: 29, y: 29 })
    expect(board.tokens[0]).toMatchObject({ heroId: 1, width: 7, height: 3, footprint: expect.any(Object) })
    expect(board.tokens[0].x + board.tokens[0].width!).toBeLessThanOrEqual(board.columns)
    const current = gmHeroForm(board, 1)!
    expect(current.continual).toBe(true)
    expect(gmHeroActions(hero, 'remote', current).map(({ id }) => id)).toEqual(expect.arrayContaining(['weapon-0', 'spell-polymorph']))
    expect(gmApplyDruidForm(table, 1, 1, 1, { profileId: 'goblin', variant: 0 })).toBe(table)
  })

  it('volta à forma original na posição onde a fera parou', () => {
    const { table } = fixture()
    const changed = gmApplyDruidForm(table, 1, 1, 1, { profileId: 'bear', variant: 0 })
    const board = changed.sessions[0].encounters[0]
    board.tokens[0] = { ...board.tokens[0], x: board.tokens[0].x + 2, y: board.tokens[0].y - 3 }
    const ended = gmApplyDruidForm(changed, 1, 1, 1)
    expect(ended.sessions[0].encounters[0].tokens[0]).toMatchObject({ x: token.x + 2, y: token.y - 3, shape: token.shape })
  })

  it('aplica Armadura, Tempestade interior, imunidade e fraqueza sem gravar atributos da fera na ficha', () => {
    const { table } = fixture()
    const review = (profileId: string, extra: Partial<ReturnType<typeof newGmResolution>> = {}) => {
      const changed = gmApplyDruidForm(table, 1, 1, 1, { profileId, variant: 0 })
      const encounter = changed.sessions[0].encounters[0]
      const draft = { ...newGmResolution(action, 'test'), target: { type: 'hero' as const, id: 1, name: hero.name },
        outcome: 'fail' as const, rawDamage: 12, ...extra }
      const recipient = gmMatchingRecipient(gmResolutionRecipients(encounter, [hero], enemy.id), draft.target)!
      const attacker = { ...enemy, pendingResolution: draft }
      encounter.enemies = [attacker]
      return { result: gmResolutionPreview(draft, action, attacker, recipient), confirmed: gmApplyResolution(changed, 1, 1, enemy.id, draft, action) }
    }
    expect(review('bat').result.damage).toBe(9)
    expect(review('flail-snail').result.damage).toBe(0)
    expect(review('wolf-winter').result.damage).toBeUndefined()
    const wolf = review('wolf-winter', { weakRoll: 4 })
    expect(wolf.result.damage).toBe(13)
    expect(wolf.confirmed.heroes[0]).toMatchObject({ hp: 16, armor: 9, combat: hero.combat })
    const form: GmDruidForm = { heroId: 1, profileId: 'slug-giant', variant: 0 }
    expect(gmDruidDamageDefense(hero, form, 'blunt', false).immune).toBe(true)
    expect(gmDruidDamageDefense(hero, form, 'blunt', true).immune).toBe(false)
  })

  it('aplica Força da natureza somente a zero PV e uma vez na jornada', () => {
    const { table } = fixture()
    const choice = { profileId: 'bear', variant: 0 }
    expect(gmApplyDruidForm(table, 1, 1, 1, choice, true)).toBe(table)
    table.heroes = [{ ...hero, hp: 0 }]
    expect(gmApplyDruidForm(table, 1, 1, 1, choice)).toBe(table)
    const changed = gmApplyDruidForm(table, 1, 1, 1, choice, true)
    expect(changed.heroes[0]).toMatchObject({ hp: gmDruidProfile(choice)?.variant.hp, forceOfNature: { sessionId: 1, shift: 0 } })
    changed.heroes[0] = { ...changed.heroes[0], hp: 0 }
    expect(gmApplyDruidForm(changed, 1, 2, 1, choice, true)).toBe(changed)
    changed.sessions[0].time!.shift++
    expect(gmApplyDruidForm(changed, 1, 2, 1, choice, true).heroes[0].hp).toBeGreaterThan(0)
  })
})
