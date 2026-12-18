import {test, expect} from 'vitest'
import {gmBackup,readGmBackup,changeEnemyHp, type GmEnemy} from '@vagabond/domain/gm-table'
import {gmCreatureActions,gmHeroActions} from '@vagabond/domain/gm-action-range'
import {newGmResolution,gmResolutionPreview,gmResolutionRecipients,gmRecipientImmune,winterTargetAllowed} from '@vagabond/domain/gm-resolution'
import {severArm,winterArms,winterProtection,winterSequence} from '@vagabond/domain/gm-winter'
import {winterDarkness} from '@vagabond/domain/gm-winter-light'
import {startStrike,reviewStrike,planStrike, type StrikePart} from '@vagabond/domain/gm-offense'
import {battleFixture} from './fixtures/gm-battle'

function winter(key:string){
  const fixture=battleFixture()
  const {encounter,hero,creature,table}=fixture
  creature.profileId='titio-'+key
  delete creature.goblinRole
  creature.hp=creature.maxHp=13
  creature.armor=1
  const victim=gmResolutionRecipients(encounter,table.heroes,creature.id)[0]
  const recipient=gmResolutionRecipients(encounter,table.heroes,-1).find(r=>r.type==='creature'&&r.id===creature.id)!
  const defense=(name:string,roll=3)=>{
    const action=gmCreatureActions(creature).find(a=>a.names[1]===name)!
    return gmResolutionPreview({...newGmResolution(action,'check'),roll,difficulty:10,rawDamage:6},action,creature,victim)
  }
  const action=gmHeroActions(hero,'remote').find(a=>a.id==='weapon-0')!
  const attack=startStrike({type:'hero',id:hero.id},action,'remote',hero)
  attack.targets=[{type:'creature',id:creature.id,name:creature.name}]
  attack.outcome='pass'
  const strike=(type:StrikePart['type']='slash')=>{
    attack.parts=[{type,raw:20,weak:2}]
    return reviewStrike(encounter,table.heroes,attack)!.results[0]
  }
  return {...fixture,victim,recipient,defense,attack,strike}
}

test('Titio somente resiste à morte com neve caindo sobre o marcador, sem regenerar',()=>{
  const {encounter,creature,strike}=winter('doce')
  encounter.surface='snow'
  expect(winterProtection(encounter,creature)).toBe(false)
  encounter.weather={snow:true}
  expect(strike().next).toBe(1)
  expect(changeEnemyHp(encounter,creature.id,-40).enemies[0].hp).toBe(1)
  expect(strike('cold').next).toBe(13)
  expect(strike('shock').next).toBe(13)
  encounter.weather.sheltered=[{x:4,y:3}]
  expect(strike().next).toBe(0)
  encounter.weather.sheltered=[]
  creature.winter={covered:true}
  expect(strike().next).toBe(0)
  creature.hp=0
  creature.winter={}
  expect(winterProtection(encounter,creature)).toBe(false)
})
test('Braços independentes e ataques disponíveis após a amputação',()=>{
  for(const [key,n,threshold,penalty] of [['embrulhadora',8,6,3],['boneco',4,2,1]] as const){
    const {creature,attack,encounter,table,session}=winter(key)
    const other:GmEnemy={...creature,id:99}
    expect(winterArms(creature)).toHaveLength(n)
    attack.targets[0].arm=n
    attack.parts=[{type:'slash',raw:threshold+1}]
    attack.bonus=0
    attack.roll=11
    delete attack.outcome
    const review=()=>reviewStrike(encounter,table.heroes,attack)!.results[0]
    expect(review().armPenalty).toBe(penalty)
    expect(review().outcome).toBe('fail')
    attack.roll+=penalty
    const after=planStrike(table,session.id,encounter,attack)!.next
    const saved=readGmBackup(gmBackup(after))!.sessions[0].encounters[0].enemies[0]
    expect(saved.winter?.arms).toEqual([n])
    expect(winterArms(other)).toHaveLength(n)
    const limbless=winterArms(saved).reduce(severArm,saved)
    expect(winterSequence(limbless)).toEqual(key==='boneco'?['creature-1']:[])
    expect(gmCreatureActions(limbless).some(a=>a.names[1]==='Braço')).toBe(false)
  }
})
test('Rodolpho só morde o alvo que segura, derruba Grandes e não contém Enormes',()=>{
  const {encounter,creature,victim,defense}=winter('rodolpho')
  expect(winterSequence(creature)).toEqual(['creature-1','creature-2'])
  expect(defense('Mordida').condition).toBe('restrained')
  const bite=gmCreatureActions(creature)[1]
  encounter.tokens[1].grapple={by:2}
  expect(winterTargetAllowed(encounter,creature,bite,victim)).toBe(false)
  victim.token!.size='large'
  expect(defense('Pancada').condition).toBe('prone')
  victim.token!.size='huge'
  expect(defense('Mordida').condition).toBeUndefined()
})
test('Quebra-Nozes exige Contido e sobrevive exceto a crítico, fraqueza ou sol',()=>{
  const {encounter,creature,victim,attack,strike,defense}=winter('quebra-nozes')
  expect(defense('Agarrar').condition).toBe('restrained')
  expect(winterTargetAllowed(encounter,creature,gmCreatureActions(creature)[0],victim)).toBe(false)
  expect(strike().next).toBe(1)
  expect(strike('fire').next).toBe(0)
  attack.metal='silver'
  expect(strike().next).toBe(0)
  attack.metal=undefined
  attack.outcome='critical'
  expect(strike().next).toBe(0)
  attack.outcome='pass'
  creature.winter={sunlight:true}
  expect(strike().next).toBe(0)
})
test('Choque usa Fortitude e a margem de falha informada, sem rolar a resistência',()=>{
  const {defense}=winter('bengala')
  expect(defense('Choque',6).condition).toBeUndefined()
  expect(defense('Choque',5)).toMatchObject({condition:'paralyzed',damageType:'shock',rules:{duration:4}})
})
test('Manto extingue fontes no alcance e mantém as distantes acesas',()=>{
  const {encounter,table,creature}=winter('saco')
  encounter.lighting={level:'atmospheric',profile:'dungeon',points:[3,13].map(x=>({x,y:3,light:{id:'torch-basic',on:true}}))}
  const next=winterDarkness(encounter,table.heroes,creature)
  expect(next.lighting!.points!.map(p=>p.light.on)).toEqual([false,true])
  expect(next.enemies[0].winter?.darkness).toBe(true)
})
test('Duende, Homem de Ferro e Geleia respeitam suas defesas e fraquezas',()=>{
  const elf=winter('duende')
  expect(elf.strike('shock').details[0].weak).toBe(true)
  expect(elf.strike('cold').next).toBe(13)
  expect(winterSequence(elf.creature)).toEqual(['creature-1','creature-1'])
  expect(gmRecipientImmune(elf.recipient,'paralyzed')).toBe(true)
  const iron=winter('homem-de-ferro')
  expect(iron.strike('blunt').details[0].weak).toBe(true)
  expect(iron.strike('poison').next).toBe(13)
  expect(iron.strike('fire').next).toBe(13)
  expect(gmRecipientImmune(iron.recipient,'fatigued')).toBe(true)
  const jelly=winter('geleia')
  expect(jelly.strike('acid').next).toBe(13)
  for(const type of ['fire','cold'] as const)expect(jelly.strike(type).details[0].weak).toBe(true)
  expect(jelly.defense('Consumir')).toMatchObject({condition:'burning',rules:{duration:8}})
})
test('Proteção mágica aplica o d4 informado ao teste de conjuração',()=>{
  const {hero,attack,table,encounter}=winter('homem-de-ferro')
  const action=gmHeroActions(hero,'remote').find(a=>a.id==='spell-zap')!
  const cast=startStrike(attack.actor,action,'remote',hero)
  cast.mode='effect'
  cast.targets=attack.targets
  cast.roll=11
  const result=()=>reviewStrike(encounter,table.heroes,cast)!
  expect(result().ready).toBe(false)
  cast.targets[0].wardPenalty=2
  expect(result().results[0].outcome).toBe('fail')
  cast.targets[0].wardPenalty=1
  expect(result().results[0].outcome).toBe('pass')
})
