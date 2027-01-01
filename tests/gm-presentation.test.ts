import { describe, expect, it } from 'vitest'
import {
  gmPresentationHash, gmPresentationId, initialGmPresentationSettings, isPresentationMessage,
  applyPresentationUpdate, samePublicDrawing, presentationUpdate, projectGmScene, restoreGmPresentationSettings, sameGmScene,
} from '@vagabond/domain/gm-presentation'
import type { PresentationFrame } from '@vagabond/domain/gm-presentation'
import { party } from './fixtures/gm-expedition'
import { tavernEncounter } from './fixtures/legacy-tavern'
import { dioramaBackdrop } from '../apps/web/src/sheet/gm-diorama-backdrop'
import { presentationFixture } from './fixtures/gm-presentation'
import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'

describe('projeção pública da Mesa', () => {
  it('shares mobile darkness by name without exposing the caster or a private condition', () => {
    const heroes = party()
    const encounter = tavernEncounter(1,heroes,false)
    const token = encounter.tokens.find(t => t.heroId === 3)!
    token.publication = { visible: true, showEffects: true, showConditions: false }
    heroes[2].conditions = ['blinded']
    heroes[2].effects = [
      { id: 1, name: 'glow-focus:shade:436', timing: 'round', remaining: 1 },
      { id: 2, name: 'shade-contact', condition: 'blinded', timing: 'round', remaining: 1 },
    ]
    encounter.spellZones = [{ id: 1, caster: 436, kind: 'shade', duration: 'round', cells: [{ x: token.x, y: token.y }] }]
    const project = () => projectGmScene({ encounter, heroes }, { ...initialGmPresentationSettings, conditions: true, background: true, overlays: true }, 'en')
    expect(project().spellZones).toEqual([])
    encounter.spellZones[0].caster = 3
    const privateScene = project()
    expect(privateScene.tokens.find(t => t.id === token.id)?.effects).toEqual([{ id: 1, name: 'Shade' }])
    expect(privateScene.spellZones).toEqual([])
    token.publication.showConditions = true
    const scene = project()
    expect(scene.spellZones?.[0]).toEqual({ kind: 'shade', cells: [{ x: token.x, y: token.y }] })
    expect(isPresentationMessage({ type: 'scene', revision: 1, scene })).toBe(true)
    expect(scene.tokens.find(t => t.id === token.id)?.effects?.map(e => e.name)).toEqual(['Shade', 'Blinded'])
  })

  it('separates cosmetic snow from game weather and withholds private shelter', () => {
    const heroes = party()
    const encounter = tavernEncounter(1,heroes,false)
    encounter.atmosphere = { ...clearAtmosphere, climate:'sugarfall', accumulate:true }
    encounter.weather = { sheltered:[{x:2,y:3}] }
    const project = (background = true) => projectGmScene({encounter,heroes},{...initialGmPresentationSettings,background},'pt')
    const scene = project()
    expect(scene.atmosphere).toEqual(encounter.atmosphere)
    expect(scene.weather).toBeUndefined()
    expect(project(false).atmosphere).toBeUndefined()
    expect(encounter.weather.snow).toBeUndefined()
    expect(isPresentationMessage({type:'scene', revision:1, scene})).toBe(true)
    for (const patch of [{ wind:101 },{ seconds:Infinity },{ intensity:-1 },{ accumulate:1 },{ notes:'secret' },{ climate:'invalid' }])
      expect(isPresentationMessage({type:'scene',revision:1,scene:{...scene,atmosphere:{...scene.atmosphere,...patch}}})).toBe(false)
    Object.assign(encounter.atmosphere,{notes:'private'})
    expect(project().atmosphere).toBeUndefined()
  })
  it('projects visible art and only the permitted appearance and health properties', () => {
    const heroes = party()
    const encounter = tavernEncounter(1,heroes,false)
    const hero = encounter.tokens.find(t=>t.heroId===3)!
    const actor = encounter.tokens.find(t=>t.enemyId)!
    const portrait = heroes[2].combat!.sprite!
    Object.assign(portrait,{right:'staff',armor:'medium',privateField:'GM_SECRET'})
    Object.assign(portrait.appearance!,{privateField:'GM_SECRET'})
    const cabinet = encounter.tokens.find(t=>t.scenery==='cabinet')!
    cabinet.publication={visible:false,showTerrain:true}
    const flag = {...cabinet,id:200,scenery:undefined,publication:undefined,name:'GM_SECRET',notes:'GM_SECRET'}
    encounter.tokens.push(flag)
    encounter.discoveries=[{id:1,title:'GM_SECRET',x:3,y:6,width:1,height:1,kind:'trap',state:'hidden',rule:1}]
    const source={encounter,heroes,view:{diorama:true,east:new Set([actor.id,cabinet.id])}}
    const project=()=>projectGmScene(source,initialGmPresentationSettings,'pt')
    const scene=project()
    expect(scene.diorama).toBe(true)
    source.view.diorama = false
    expect(project()).toEqual(scene)
    expect(projectGmScene({encounter,heroes},initialGmPresentationSettings,'pt').diorama).toBe(true)
    expect(scene.tokens.some(t=>t.id===flag.id||t.id===cabinet.id)).toBe(false)
    expect(scene.tokens.find(t=>t.id===hero.id)?.sprite).toMatchObject({portrait:{ancestry:'centaur',right:'staff',armor:'medium'}})
    expect(scene.tokens.find(t=>t.symbol==='door')).toBeDefined()
    expect(scene.tokens.find(t=>t.scenery==='fireplace')).toBeDefined()
    const enemy=scene.tokens.find(t=>t.id===actor.id)!
    expect(enemy.sprite).toMatchObject({id:'bandit'})
    expect(enemy.health).toEqual({fraction:1})
    expect(JSON.stringify(scene)).not.toContain('GM_SECRET')
    expect(isPresentationMessage({type:'scene',revision:1,scene})).toBe(true)
    expect(isPresentationMessage({type:'scene',revision:2,scene:{...scene,tokens:[{...enemy,health:{points:{current:1,max:4}}}]}})).toBe(false)
    actor.publication={visible:false}
    expect(project().tokens.some(t=>t.id===actor.id)).toBe(false)
    expect(project().tokens.some(t=>t.sprite && 'id' in t.sprite && t.sprite.id==='bandit')).toBe(false)
  })

  it('projects Harpy flight independently for heroes and creatures without storing it on their portraits', () => {
    const heroes = party()
    const encounter = tavernEncounter(1, heroes, false)
    const hero = encounter.tokens.find(t => t.heroId === 3)!
    const actor = encounter.tokens.find(t => t.enemyId)!
    const portrait = { ancestry: 'harpy', right: 'axe', left: 'shield' } as const
    heroes[2].combat!.sprite = portrait
    encounter.enemies.find(t => t.id === actor.enemyId)!.profileId = 'harpy'
    for (const movement of [undefined, 'fly', 'glide', 'walk'] as const) {
      hero.movementMode = actor.movementMode = movement
      const flying = movement === 'fly' || movement === 'glide'
      // The neutral projection omits movement metadata but still shows the current pose.
      const scene = projectGmScene({ encounter, heroes }, { ...initialGmPresentationSettings, background: false }, 'pt')
      const player = scene.tokens.find(t => t.id === hero.id)!
      const monster = scene.tokens.find(t => t.id === actor.id)!
      expect(player.movementMode).toBeUndefined()
      expect(player.sprite).toMatchObject({ portrait: flying ? { ancestry: 'harpy', airborne: true } : portrait })
      if (flying && player.sprite && 'portrait' in player.sprite) {
        expect(player.sprite.portrait.left).toBeUndefined()
        expect(player.sprite.portrait.right).toBeUndefined()
      }
      expect(monster.sprite).toMatchObject({ id: 'harpy' })
      expect(player.sprite && 'portrait' in player.sprite && player.sprite.portrait.airborne).toBe(flying || undefined)
      expect(monster.sprite && 'id' in monster.sprite && monster.sprite.airborne).toBe(flying || undefined)
      expect(isPresentationMessage({ type: 'scene', revision: 1, scene })).toBe(true)
      expect(portrait).not.toHaveProperty('airborne')
    }
  })

  it('uses only disclosed scenery for the player backdrop and respects the neutral preference', () => {
    const heroes = party()
    const encounter = tavernEncounter(1, heroes, false)
    const hidden = encounter.tokens.find(t => t.scenery === 'cabinet')!
    hidden.scenery = 'mainmast'
    hidden.publication = { visible: false }
    const view = { diorama: false, east: new Set<number>(), neutral: true }
    const scene = projectGmScene({ encounter, heroes, view }, initialGmPresentationSettings, 'pt')
    expect(scene.neutral).toBe(true)
    expect(dioramaBackdrop(encounter.surface, encounter.lighting, encounter.tokens)).toBe('sea')
    expect(dioramaBackdrop(scene.surface, scene.lighting, scene.tokens)).toBeUndefined()
    expect(isPresentationMessage({ type:'scene', revision:1, scene })).toBe(true)
    expect(isPresentationMessage({ type:'scene', revision:1, scene:{ ...scene, neutral:'yes' } })).toBe(false)
  })

  it('envia só os marcadores e informações divulgadas pelo mestre', () => {
    const { encounter, table } = presentationFixture()
    const scene = projectGmScene({ encounter, heroes: table.heroes, clocks: table.clocks }, initialGmPresentationSettings, 'pt')
    expect(scene.tokens.map(({ id, name }) => [id, name])).toEqual([[1, 'Vera'], [2, 'Homem de sobretudo'], [5, undefined]])
    expect(scene.tokens[1]).toMatchObject({ kind: 'marker', color: 'ink', symbol: 'initials', conditions: ['burning'] })
    expect(scene.tokens[1].health).toEqual({ fraction: 5 / 37 })
    expect(scene.tokens[0].health).toEqual({ fraction: .5, points: { current: 4, max: 8 } })
    expect(scene.background).toBeDefined()
    expect(scene.overlays).toEqual([{ id: 1, tool: 'aura', origin: { x: 4, y: 2 }, end: undefined, steps: 1,
      widthSteps: 0, heightSteps: 0, color: 'amber', opacity: .4 }])
    expect(scene.clocks).toEqual([{ id: '0-1', name: 'Portão', segments: 4, filled: 1 }])
    const serialized = JSON.stringify(scene)
    for (const secret of ['Vampiro ancestral', 'Emboscador secreto', 'Armadilha oculta', 'Chave secreta', 'Túmulo secreto',
      'Altar secreto', 'Alarme secreto', 'Dreno arcano', 'A área esconde uma armadilha', 'Escolha secreta da protagonista',
      'Surge uma criatura secreta', 'O mecanismo tem uma falha', '"morale"', '"armor"', '"enemyId"', '"notes"']) {
      expect(serialized).not.toContain(secret)
    }
  })

  it('controla nomes, estados, barras e PV numéricos conforme as preferências', () => {
    const { encounter, table } = presentationFixture()
    encounter.tokens[1].publication!.showHealth = true
    const scene = projectGmScene({ encounter, heroes: table.heroes }, {
      ...initialGmPresentationSettings, names: false, conditions: false, heroHealth: true, grid: false,
    }, 'en')
    expect(scene.grid.visible).toBe(false)
    expect(scene.tokens[0].health).toEqual({ fraction: .5, points: { current: 4, max: 8 } })
    expect(scene.tokens[1].health).toEqual({ fraction: 5 / 37 })
    expect(scene.tokens.every((token) => !token.label && !Object.hasOwn(token, 'name') && !Object.hasOwn(token, 'conditions'))).toBe(true)
    const withoutBars = projectGmScene({ encounter, heroes: table.heroes }, {
      ...initialGmPresentationSettings, heroHealth: true, healthBars: false,
    }, 'pt')
    expect(withoutBars.tokens[0].health).toEqual({ points: { current: 4, max: 8 } })
    expect(withoutBars.tokens[1]).not.toHaveProperty('health')
  })

  it('localizes ground effects and hides private conditions in either language', () => {
    const { encounter, table, creature } = presentationFixture()
    const marker = encounter.tokens[1]
    marker.publication = undefined
    creature.conditions = ['burning', 'restrained']
    creature.effects = creature.conditions.map((condition, i) => ({
      id: i + 1, name: 'goop', timing: 'manual', condition, fieldContact: { zone: 3, caster: 2 },
    }))
    const names = (language: 'en' | 'pt') => projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, language)
      .tokens.find(({ id }) => id === marker.id)?.effects?.map(e => e.name)
    expect(names('pt')).toEqual(['Em Chamas', 'Contido'])
    expect(names('en')).toEqual(['Burning', 'Restrained'])
    marker.publication = { showConditions: false, showEffects: true }
    expect(names('pt')).toEqual(['Gosma'])
    expect(names('en')).toEqual(['Goop'])
  })

  it('shows both conditions from the same gas cloud once and respects private conditions', () => {
    const { encounter, table, creature } = presentationFixture()
    const marker = encounter.tokens[1]
    marker.publication = undefined
    creature.conditions = ['sickened', 'vulnerable']
    creature.effects = creature.conditions.map((condition, i) => ({
      id: i + 1, name: 'Gás Tóxico', timing: 'manual', condition, gasCloud: true,
    }))
    const project = () => projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, 'en')
      .tokens.find(({ id }) => id === marker.id)
    expect(project()?.conditions).toEqual(['sickened', 'vulnerable'])
    expect(project()?.effects?.map(e => e.name)).toEqual(['Sickened', 'Vulnerable'])
    marker.publication = { showConditions: false, showEffects: true }
    expect(project()?.conditions).toBeUndefined()
    expect(project()?.effects?.map(e => e.name)).toEqual(['Gas'])
  })

  it('mostra PV, estados e efeitos por padrão nos inimigos visíveis e respeita as escolhas do marcador', () => {
    const { encounter, table, creature } = presentationFixture()
    const marker = encounter.tokens[1]
    marker.publication = undefined
    creature.effects = [
      { id: 1, name: 'Chama alquímica', timing: 'round', remaining: 2 },
      { id: 2, name: '', condition: 'burning', timing: 'turn-end', die: 6, endsCondition: true, lastRoll: 4 },
    ]
    const project = () => projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, 'pt')
      .tokens.find(({ id }) => id === marker.id)
    expect(project()).toMatchObject({ conditions: ['burning'], health: { fraction: 5 / 37 } })
    expect(project()?.effects).toEqual([
      { id: 1, name: 'Chama alquímica', remaining: 2, die: undefined },
      { id: 2, name: 'Em Chamas', die: 6, remaining: undefined },
    ])
    marker.publication = { showHealth: false, showConditions: false, showEffects: false }
    expect(project()).not.toHaveProperty('health')
    expect(project()).not.toHaveProperty('conditions')
    expect(project()).not.toHaveProperty('effects')
    marker.publication = { visible: false }
    expect(project()).toBeUndefined()
  })

  it('publica somente as células compartilhadas quando a exibição de áreas está ativa', () => {
    const { encounter, table } = presentationFixture()
    const source = { encounter, heroes: table.heroes, actionArea: [{ x: 1, y: 1, targetId: 12 }] }
    const scene = projectGmScene(source, initialGmPresentationSettings, 'pt')
    expect(scene.actionArea).toEqual([{ x: 1, y: 1 }])
    expect(projectGmScene(source, { ...initialGmPresentationSettings, overlays: false }, 'pt')).not.toHaveProperty('actionArea')
    expect(isPresentationMessage({ type: 'scene', revision: 1, scene })).toBe(true)
    expect(isPresentationMessage({ type: 'scene', revision: 1, scene: { ...scene, actionArea: [{ x: -1, y: 1 }] } })).toBe(false)
  })

  it('projeta a marcação atual do mapa usando somente sua geometria', () => {
    const { encounter, table } = presentationFixture()
    const previewArea = { ...encounter.overlays![1], tool: 'sphere' as const }
    const source = { encounter, heroes: table.heroes, previewArea }
    const scene = projectGmScene(source, initialGmPresentationSettings, 'pt')
    expect(scene.previewArea).toEqual({ tool: 'sphere', origin: { x: 4, y: 2 }, end: undefined, steps: 1, widthSteps: 0, heightSteps: 0 })
    expect(projectGmScene(source, { ...initialGmPresentationSettings, overlays: false }, 'pt')).not.toHaveProperty('previewArea')
    expect(isPresentationMessage({ type: 'scene', revision: 1, scene })).toBe(true)
  })

  it('usa a identidade das criaturas visíveis e respeita nomes ocultos e pseudônimos', () => {
    const { encounter, table } = presentationFixture()
    const creature = encounter.tokens[1]
    creature.publication = { visible: true }
    const show = () => projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, 'pt')
      .tokens.find(({ id }) => id === creature.id)
    expect(show()).toHaveProperty('name', 'Vampiro ancestral')
    creature.publication.name = 'Homem de sobretudo'
    expect(show()).toHaveProperty('name', 'Homem de sobretudo')
    creature.publication.showName = false
    expect(show()).not.toHaveProperty('name')
    creature.publication.visible = false
    expect(show()).toBeUndefined()
  })

  it('mantém a câmera independente por padrão e distingue edição privada de uma mudança pública', () => {
    const { encounter, table } = presentationFixture()
    const camera = { zoom: 1.5, centerX: .25, centerY: .8 }
    const source = { encounter, heroes: table.heroes, camera }
    const independent = projectGmScene(source, initialGmPresentationSettings, 'pt')
    expect(independent).not.toHaveProperty('camera')
    expect(projectGmScene(source, { ...initialGmPresentationSettings, followCamera: true }, 'pt').camera).toEqual(camera)
    encounter.enemies[0].notes = 'O vampiro escapa'
    expect(sameGmScene(independent, projectGmScene(source, initialGmPresentationSettings, 'pt'))).toBe(true)
    encounter.enemies[0].hp = 3
    expect(sameGmScene(independent, projectGmScene(source, initialGmPresentationSettings, 'pt'))).toBe(false)
  })

  it('valida o destino e os tipos das preferências locais', () => {
    const id = 'a4'.repeat(12)
    expect(gmPresentationId(gmPresentationHash(id))).toBe(id)
    expect(gmPresentationId('gm-apresentacao/../mesa')).toBeUndefined()
    expect(restoreGmPresentationSettings('{"names":false,"healthBars":"sim","grid":true}')).toEqual({
      ...initialGmPresentationSettings, names: false,
    })
    expect(isPresentationMessage({ type: 'scene', revision: 1, scene: null })).toBe(false)
    expect(isPresentationMessage({ type: 'alive', revision: -1 })).toBe(false)
  })

  it('aplica só as mudanças públicas e exige a revisão correta para reaproveitar a cena', () => {
    const { encounter, table } = presentationFixture()
    const frame = (revision: number): PresentationFrame => ({ type: 'scene', revision,
      scene: projectGmScene({ encounter, heroes: table.heroes }, { ...initialGmPresentationSettings, background: false }, 'pt') })
    const before = frame(3)
    encounter.enemies[0].hp = 3
    encounter.enemies[0].notes = 'PRIVATE'
    const after = frame(4)
    const update = structuredClone(presentationUpdate(before, after))
    expect(isPresentationMessage(update)).toBe(true)
    expect(update.type).toBe('patch')
    const scoped = { ...before, scene: { ...before.scene, sceneId: 'a'.repeat(24) } }
    const movedScoped = { ...after, scene: { ...after.scene, sceneId: scoped.scene.sceneId } }
    const replaced = { ...after, scene: { ...after.scene, sceneId: 'b'.repeat(24) } }
    const delta = presentationUpdate(scoped, movedScoped)
    expect(isPresentationMessage(delta)).toBe(true)
    expect(applyPresentationUpdate(replaced.scene, scoped.revision, delta)).toBeUndefined()
    expect(presentationUpdate(scoped, replaced)).toBe(replaced)
    expect(isPresentationMessage({ ...delta, scene: { ...delta.scene, sceneId: 'private:123' } })).toBe(false)
    expect(isPresentationMessage({ ...update, baseRevision: 4 })).toBe(false)
    expect(isPresentationMessage({ ...update, scene: { ...update.scene, camera: { zoom: Infinity } } })).toBe(false)
    expect(isPresentationMessage({ ...update, scene: { tokens: [{}] } })).toBe(false)
    expect(isPresentationMessage({ ...update, scene: { tokens: [
      { ...update.scene.tokens[0], health: { points: { current: 3, max: 5 } } },
    ] } })).toBe(false)
    expect(update.scene.tokens).toHaveLength(1)
    expect(JSON.stringify(update)).not.toContain('PRIVATE')
    expect(applyPresentationUpdate(before.scene, 2, update)).toBeUndefined()
    const result = applyPresentationUpdate(before.scene, 3, update)!
    expect(result).toEqual(after.scene)
    expect(samePublicDrawing(before.scene.tokens, result.tokens)).toBe(true)
    const moved = frame(5)
    moved.scene.tokens[0].x++
    expect(samePublicDrawing(result.tokens, moved.scene.tokens)).toBe(false)
    const hidden = frame(6)
    hidden.scene.tokens.pop()
    expect(presentationUpdate(moved, hidden)).toBe(hidden)
    const camera = { ...hidden, revision: 7, scene: { ...hidden.scene, camera: { zoom: 2, centerX: .5, centerY: .5 } } }
    const pan = presentationUpdate(hidden, camera)
    expect(pan.scene.tokens).toHaveLength(0)
    expect(applyPresentationUpdate(hidden.scene, 6, pan)?.tokens).toBe(hidden.scene.tokens)
  })

  it('reaproveita a imagem inalterada em atualizações e envia a nova calibração inteira', () => {
    const { encounter, table } = presentationFixture()
    const source = { encounter, heroes: table.heroes }
    const settings = { ...initialGmPresentationSettings, background: true }
    const previous: PresentationFrame = { type: 'scene', revision: 1, scene: projectGmScene(source, settings, 'pt') }
    encounter.tokens[0].x += 1
    const moved: PresentationFrame = { type: 'scene', revision: 2, scene: projectGmScene(source, settings, 'pt') }
    const frame = presentationUpdate(previous, moved)
    expect(frame.baseRevision).toBe(1)
    expect(frame.scene).not.toHaveProperty('background')
    encounter.underlay!.x += 1
    const calibrated: PresentationFrame = { type: 'scene', revision: 3, scene: projectGmScene(source, settings, 'pt') }
    expect(presentationUpdate(moved, calibrated)).toBe(calibrated)
  })
})


it('shares only explicitly announced, eligible turns while tracking is active', () => {
  const { table, encounter, hero } = presentationFixture()
  const project = (turn?:number, combatEffects = true) => projectGmScene({ turn, heroes:table.heroes, encounter },
    { ...initialGmPresentationSettings, combatEffects }, 'pt')
  expect(project(1).turn).toBeUndefined()
  encounter.trackTurns = true
  expect(project().turn).toBeUndefined()
  expect(project(1).turn).toBe(1)
  expect(project(2).turn).toBe(2)
  expect(project(3)).toEqual(project())
  expect(project(4)).toEqual(project())
  expect(project(1,false).turn).toBeUndefined()
  hero.conditions = ['invisible']
  expect(project(1)).toEqual(project())
  encounter.tokens[1].publication!.showEffects = false
  expect(project(2)).toEqual(project())
})
