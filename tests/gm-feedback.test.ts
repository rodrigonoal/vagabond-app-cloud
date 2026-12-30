import { expect, it } from 'vitest'
import { gmCreatureActions, gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { projectImpact, type CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { actionTiming, lateContact, poseKey, recoilDuration, recoilPixels, takesHit } from '../apps/web/src/battlefield/contact'
import { gmActionField } from '../apps/web/src/sheet/gm-map-geometry'
import { confirmedRecipients, effectField, recipientCone, stageArea } from '../apps/web/src/sheet/gm-effect-field'
import { coneContact, coneFan, spellWave } from '../apps/web/src/sheet/gm-wave'
import { feedbackFixture } from './fixtures/gm-feedback'

const hit: CombatEffect = {attacker:1, targets:[2,3,4,6], damageType:'cold', result:'resist'}

it('separates grouped recipients using final loss and strips private recipients from playback', () => {
  const table = feedbackFixture()
  const session = table.sessions[0], board = session.encounters[0]
  const next = structuredClone(table)
  const enemies = next.sessions[0].encounters[0].enemies
  enemies[0].hp--
  enemies[2].hp = 0
  enemies[4].hp--
  const [event] = confirmedRecipients([hit], table, next, session.id, board)
  expect(event.hurt).toEqual([2,4,6])
  expect(hit.hurt).toBeUndefined()
  for (const id of [1,3]) expect(takesHit(event,id)).toBe(false)
  for (const id of [2,4]) expect(takesHit(event,id)).toBe(true)
  for (const result of ['miss','immune','contact','absorb'] as const)
    expect(takesHit({...event, result},2)).toBe(false)
  const scene = projectGmScene({encounter:board, heroes:table.heroes},initialGmPresentationSettings,'en')
  expect(projectImpact(event,scene)?.hurt).toEqual([2,4])
  expect(projectImpact({...event,result:'miss'},scene)).toBeUndefined()
})

it('preserves the release frame across refresh rates and never integrates a displacement', () => {
  expect(lateContact(453,260)).toBe(193)
  expect(lateContact(285,260)).toBe(0)
  expect(lateContact(1000,260)).toBe(0)
  for (const hz of [30,60,120,144]) {
    const step = 1000 / hz
    for (const heavy of [false,true]) {
      const {release,recovery} = actionTiming(hit,heavy)
      const first = Math.ceil(release / step) * step
      expect(poseKey(first,release,recovery,heavy)).toBe(.52)
      expect(poseKey(first-step,release,recovery,heavy)).toBeLessThan(.52)
      expect(release+recovery).toBe(heavy ? 720 : 500)
      expect(recoilPixels(first - release)).toBeGreaterThan(0)
      for (let t=step;t<recoilDuration;t+=step) {
        expect(recoilPixels(t, true)).toBeGreaterThanOrEqual(0)
        expect(recoilPixels(t, true)).toBeLessThanOrEqual(recoilPixels(t-step, true))
      }
      for (let t=0;t<recoilDuration;t+=step) expect(Math.abs(recoilPixels(t))).toBeLessThanOrEqual(3)
      expect(recoilPixels(recoilDuration)).toBe(0)
      expect(recoilPixels(4000)).toBe(0)
    }
  }
})

it('follows Draken and printed dragon cone geometry through edges, elevation, headings and large footprints', () => {
  const table = feedbackFixture()
  const board = table.sessions[0].encounters[0]
  const draken = table.heroes.find(h => h.id===4)!
  const hatchling = {...board.enemies[0], profileId:'dragon-hatchling',goblinRole:undefined}
  const dragon = gmCreatureActions(hatchling).find(a => a.range?.area==='cone')!
  const breath = gmHeroActions(draken,'touch').find(a => a.id==='draken-breath')!
  expect([breath.range?.size,dragon.range?.size]).toEqual([15,30])
  const scene = projectGmScene({encounter:board, heroes:table.heroes},initialGmPresentationSettings,'pt')
  for (const [action, width] of [[breath,1],[dragon,1],[dragon,2]] as const) {
    const range = action.range!
    const actor = {...board.tokens.find(t => t.id===9)!, x:5,y:4,width,height:width}
    for (let dx=-2;dx<=2;dx++) for (let dy=-2;dy<=2;dy++) {
      const aim = {x:actor.x+dx*2, y:actor.y+dy*2}
      if (!dx && !dy) continue
      const resolved = gmActionField(board,actor,range,aim)
      const cue = effectField(board,scene,actor,range,aim)
      if (!resolved.cells.length) { expect(cue).toBeUndefined(); continue }
      const {field} = cue!
      expect(field.cells).toEqual(resolved.cells)
      const fan = coneFan(field,actor)!
      expect(fan.points.length).toBeGreaterThan(0)
      const valid = new Set(resolved.cells.map(p => p.x+','+p.y))
      expect(fan.points.every(p => valid.has(Math.floor(p.x)+','+Math.floor(p.z)))).toBe(true)
      const origins = gmFootprintCells(actor)
      expect(fan.points.every(p => origins.some(o => Math.hypot(p.x-o.x-.5,p.z-o.y-.5) <= field.cone!.length*1.12+.71))).toBe(true)
      for (const pitch of [.58,1]) {
        const layout = spellWave(field,{pitch,shift: p => p.x===7 ? 1 : 0})
        expect(layout.axis).toBeCloseTo(Math.atan2(dy,dx))
      }
    }
  }
  expect(coneContact(.2)).toBeLessThan(coneContact(.8))
  expect(coneContact(1)).toBe(525)
  const hidden = recipientCone(board,scene,breath.range,{...hit,attacker:9,targets:[6]})
  expect(hidden?.field.cone).toBeDefined()
  expect(hidden?.audience).toBeUndefined()
  for (const damageType of ['fire','cold','shock'] as const) {
    const event = {...hit, attacker:9, targets:[2,3], damageType}
    const [wave, targets] = stageArea([event],recipientCone(board,scene,breath.range,event))
    expect(wave.field?.shape).toBe('cone')
    expect(wave.damageType).toBe(damageType)
    expect(targets.targets).toEqual([2,3])
    expect(projectImpact({...wave,field:wave.audience},scene)?.field?.cone).toEqual(wave.field?.cone)
  }
})
