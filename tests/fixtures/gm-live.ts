import { battleFixture } from './gm-battle'

export function liveFixture() {
  const fixture = battleFixture()
  const { table, encounter, hero, ally, creature } = fixture
  Object.assign(encounter, {
    columns: 18, rows: 13, surface: 'grass',
    lighting: { profile:'forest', level:'atmospheric', ambient:'lit' },
    relief: [{x: 8, y: 8, level:1, material:'earth', rim:'stairs', walkable:true}],
  })
  encounter.tokens[1].x = 1
  hero.combat!.spells.push('raise', 'gas', 'ward', 'portal')
  for (let id=3; id<=5; id++) {
    table.heroes.push({...ally, id, name:'Aliado '+id, conditions:[]})
    encounter.heroIds.push(id)
    encounter.tokens.push({...encounter.tokens[0], id:20+id, heroId:id, x:id, y:10})
  }
  for (let id=6; id<=16; id++) {
    const name = id === 16 ? 'Sentinela oculta' : 'Batedor '+id
    encounter.enemies.push({...creature, id, name, ...(id === 15 && {hp:0, remains:'natural' as const})})
    encounter.tokens.push({...encounter.tokens[2], id:30+id, enemyId:id, name,
      x:10+(id-6)%6, y:id===14 ? 6 : 6+Math.floor((id-6)/6), publication:{visible:id!==16}})
  }
  const prop = {kind:'object', color:'ink', symbol:'box', name:'', width:1, height:1} as const
  encounter.tokens.push(
    {...prop,id:50,x:1,y:6,scenery:'oak'},
    {...prop,id:51,x:6,y:9,scenery:'table',width:2},
    {...prop,id:52,x:11,y:3,scenery:'cottage',width:3,height:2},
    {...prop,id:53,x:9,y:9,symbol:'door',door:'closed',terrain:'wall'},
    {...prop,id:54,x:10,y:9,symbol:'wall',terrain:'wall',width:3},
    {...prop,id:55,x:14,y:10,surface:'water',terrain:'water',width:2},
  )
  return fixture
}
