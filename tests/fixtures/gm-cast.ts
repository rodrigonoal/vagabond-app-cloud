import {battleFixture} from './gm-battle'

export function castFixture(){
  const fixture=battleFixture()
  const {hero,encounter}=fixture
  Object.assign(hero,{name:'Riven Sorg',level:2,heroClass:'Druida',mana:4,maxMana:4})
  Object.assign(hero.combat!,{classId:'druid',castMax:2,spells:['fear','zap','raise'],
    spellCasting:[{id:'zap',checks:[{names:['Sobrevivência','Survival'],difficulty:8}],deliveryDiscount:1}]})
  encounter.gridStyle={visible:false}
  const [actor,ally,sample]=encounter.tokens
  Object.assign(actor,{x:4,y:4,facing:'west'})
  Object.assign(ally,{x:8,y:4})
  encounter.tokens=[actor,ally]
  for (const [i,e] of encounter.enemies.entries()){
    delete e.goblinRole
    Object.assign(e,{name:'Bat '+(i+1),profileId:'bat',hp:1,maxHp:1,armor:0})
    encounter.tokens.push({...sample,id:i+2,enemyId:e.id,name:e.name,x:[6,6,6,3,7][i],y:[3,4,5,4,3][i],
      ...(i===4 && {publication:{visible:false}})})
  }
  return fixture
}
