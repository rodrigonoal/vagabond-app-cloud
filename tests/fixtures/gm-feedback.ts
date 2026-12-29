import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'
import { castFixture } from './gm-cast'
import type { GmHero, GmToken } from '@vagabond/domain/gm-table'

export function feedbackFixture(extra = 0, active = true) {
  const { table, hero, ally, encounter: board } = castFixture()
  const show = { visible: true, showConditions: true, showEffects: true }
  board.columns = extra ? 22 : 14
  board.rows = extra ? 16 : 10
  board.lighting = { profile:'dungeon', level:'atmospheric', ambient:'dim', windows:'off',
    points:[{ x:5,y:1,light:{ id:'fixture',on:true,squares:6,color:'#ffb043',appearance:'orb' } }] }
  board.atmosphere = { ...clearAtmosphere, climate:'rain', intensity:25 }
  board.relief = [{x:7,y:6,material:'stone',level:1,rim:'climb',walkable:true}]
  hero.level = 10
  hero.mana = hero.maxMana = 100
  hero.combat!.sprite = { ancestry:'elf', right:'sword' }
  hero.combat!.spells.push('polymorph','cure','burn')
  ally.combat = { ...hero.combat!, classId:'witch', sprite:{ ancestry:'human' } }
  ally.heroClass = 'Bruxa'
  ally.conditions = []
  board.tokens[1].x = 2
  board.tokens[0].publication = board.tokens[1].publication = show
  const add = (id:number, name:string, heroClass:string, combat:GmHero['combat'], x:number, y:number) => {
    table.heroes.push({ ...hero, cloudHeroId:undefined,id,name,heroClass,combat,
      ancestry:id===4?'Draconato':'Orc', conditions:active && id===3 ? ['berserk'] : [] })
    board.heroIds.push(id)
    board.tokens.push({...board.tokens[0],id:id+5,heroId:id,x,y,name})
  }
  add(3,'Gora','Bárbara',{...hero.combat!,classId:'barbarian',sprite:{ancestry:'orc',right:'sword'}},3,2)
  add(4,'Tem','Guerreiro',{...hero.combat!,classId:'fighter',sprite:{ancestry:'draken'},breathPrepared:active,halfDamageType:'cold'},extra ? 12 : 5,7)
  if (active) board.hexes = [{heroId:2,enemyId:1,spells:[]}]
  for(const enemy of board.enemies) enemy.hp=enemy.maxHp=100
  for (let i=0;i<9+extra;i++) {
    const id=6+i
    const profileId=['bandit','wolf','goblin','skeleton','guard'][i%5]
    const [x,y]=i<9 ? [9+i%3,2+Math.floor(i/3)*2] : [1+(i-9)%18,10+Math.floor((i-9)/18)]
    board.enemies.push({...board.enemies[0], id, name:profileId,profileId})
    board.tokens.push({...board.tokens[2],id:10+i,enemyId:id,x,y,name:profileId,publication:show})
  }
  const prop: GmToken = {kind:'object',name:'',color:'ink',symbol:'box',publication:show,id:100,x:8,y:1}
  board.tokens.push({...prop,scenery:'fire',mapRole:'obstacle',terrain:'wall'},
    {...prop,id:101,scenery:'barrel',x:2,y:2},{...prop,id:102,scenery:'crate',x:8,y:7})
  return table
}
