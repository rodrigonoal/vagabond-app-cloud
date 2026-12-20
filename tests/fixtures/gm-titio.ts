// Offline GM Desk collection. Coordinates are zero-based, with north at the top.
import { party } from './gm-expedition'
import { initialGmTable, newEncounter, newSession, placeParticipant } from '../../packages/domain/src/gm-table'
import type { GmEncounter, GmSurface, GmToken } from '../../packages/domain/src/gm-table'
import { addProfileEnemies } from '../../packages/domain/src/gm-enemy-factory'
import { planEnvironment, composeEnvironment } from '../../packages/domain/src/gm-environment-builder'
import { winterById } from '../../packages/rulebook/src/gm-titio'
import { gmCreatureSpeeds } from '../../packages/domain/src/gm-speed'
import { environmentRecipes, recipeFor, towerShell } from '../../packages/domain/src/gm-environment-recipes'
import type { GmSceneryId } from '../../packages/domain/src/gm-scenery'
import { furnishTavern } from '../../packages/domain/src/gm-tavern-layout'
import { finishWinterMaps } from './gm-titio-details'

const cast = {
  stag:'rodolpho', elf:'duende', iron:'homem-de-ferro', wrapper:'embrulhadora', snow:'boneco',
  bag:'saco', shock:'bengala', nut:'quebra-nozes', host:'doce',
} as const
type Point = [number,number]
type Plan = ReturnType<typeof planEnvironment>
type Scene = Plan & { foes:(actor:keyof typeof cast,...spots:Point[])=>void }
const south = (x:number,y:number):Point[]=>[[x-1,y],[x,y-1],[x+1,y]]
const west = (x:number,y:number):Point[]=>[[x,y-2],[x+1,y],[x,y+2]]

// Keep the low wall in the foreground. Doorways are editable on both views.
function hall(p:Plan, exits:{ north?:number; south?:number; west?:number[]; east?:number[] }) {
  const {columns:w,rows:h}=p
  function run(length:number,doors:number[],section:(start:number,n:number,opening:boolean)=>boolean) {
    let start=0
    for (const end of [...doors,length]) {
      if(end>start && !section(start,end-start,false)) throw Error('Wall overlap')
      if(end<length && !section(end,2,true)) throw Error('Door overlap')
      start=end+2
    }
  }
  for(const [y,x] of [[0,exits.north],[h-1,exits.south]] as const) {
    run(w,x===undefined?[]:[x],(start,n,door)=>door?p.door(start,y,n):p.wall(start,y,n))
  }
  for(const [x,doors] of [[0,exits.west],[w-1,exits.east]] as const) {
    run(h-2,doors?.map(y=>y-1)??[],(start,n,door)=>door?p.door(x,start+1,1,n):p.wall(x,start+1,1,n))
  }
}
// A continuous underlay spans the occupied squares too, e.g. water under a raised bunk.
function patch(p:Plan,surface:GmSurface,x:number,y:number,width:number,height:number,terrain?:'water') {
  const floor=planEnvironment(p.columns,p.rows,32,39,3)
  if(!floor.ground(surface,x,y,width,height,terrain)) throw Error('Invalid floor patch')
  p.tokens.push({...floor.tokens[0],id:p.tokens.length+1})
}
// Keep dry boards out of the water footprints. A separate floor plan lets the
// shallow water run under furniture without making the raised walkway difficult.
function workshops(plan:Plan,walkways:number[][]) {
  const floor=planEnvironment(plan.columns,plan.rows,32,39,3)
  for(const [x,y,width,height] of walkways) {
    if(!floor.ground('planks',x,y,width,height)) throw Error('Invalid walkway')
  }
  floor.region(()=>true,'water','water')
  for(const tile of floor.tokens) plan.tokens.push({...tile,id:plan.tokens.length+1})
}
function exposedPool(x:number,y:number) {
  const cabin=x>=21&&x<29&&y>=12&&y<=16&&(x<=26||y>=13&&y<=15)
  return y>=(x<19?8:10)&&!cabin
}
function shipWater({region,columns:w,rows:h}:Plan,beam:number) {
  const center=Math.floor(w/2)
  region((x,y)=>{
    const radius=Math.min(beam,Math.ceil(y*.72),beam-Math.max(0,y-h+4))
    const breach=y>=3&&y<=5?2:0
    return y<1||y>=h-1||x<center-radius+breach||x>center+radius
  },'sea','water',()=> 'hull')
}

function brokenIce({columns:w,place,door}:Plan, entry?:'door'|'ramp') {
  for(let x=0;x<w;x+=5){
    if(entry && x===10) {
      if(entry==='door') door(x,0,2)
    }
    else place(x%2?'grotto':'glacier',x,0)
    place('crag',x+2,0,'solid',x%2===0,[3,2])
  }
}

function lockPortal(p:Plan) {
  const portal=p.tokens.find(t=>t.scenery==='portal')
  if(!portal) throw Error('Missing tower doorway')
  delete portal.scenery
  delete portal.mirrored
  Object.assign(portal,{symbol:'door',doorway:'gate',door:'locked',mapRole:'opening'})
}

export function winterTable() {
  const table=initialGmTable()
  let session=table.sessions[0]
  session.name='Titio do Doce · Ilha do Farol'
  session.notes='Áreas 1–17. Use 04B para a lanterna. Em Sessões, acione a Bomba das oficinas uma Cena após mudar a alavanca da área 9. Na chegada à área 17, use Abrir passagem da baía após a explosão. A segunda versão de 17 é uma referência independente. Consulte Promessas Cumpridas para os conveses A–D.'
  session.clocks=Array.from({length:4},(_,i)=>({id:i+1,name:'Plano do Titio · '+(i+1),segments:6,filled:0,
    description:'Marque um segmento por Cena de exploração. Pare se o grupo impedir o plano do Titio.',
    consequence:'',public:false}))
  table.heroes=party()
  function scene(title:string,columns:number,rows:number,surface:GmSurface,heroes:Point[],
    notes:string,draw:(scene:Scene)=>void) {
    const plan=planEnvironment(columns,rows,32,39,3)
    const roster:{actor:keyof typeof cast,at:Point}[]=[]
    draw({...plan,foes:(actor,...spots)=>spots.forEach(at=>roster.push({actor,at}))})
    const id=session.encounters.length===1&&!session.encounters[0].name?1:session.nextEncounterId
    let board:GmEncounter={...newEncounter(id,title),columns,rows,surface,notes,
      tokens:plan.tokens.map(t=>({...t,publication:{visible:true}})),heroIds:table.heroes.map(h=>h.id)}
    heroes.forEach(([x,y],i)=>{
      const hero=table.heroes[i]
      board=placeParticipant(board,{type:'hero',id:hero.id},x,y)
      Object.assign(board.tokens.at(-1)!,{name:hero.name,color:hero.color,symbol:hero.symbol})
    })
    for(const {actor,at:[x,y]} of roster) {
      const profile=winterById.get('titio-'+cast[actor])!
      const speeds=gmCreatureSpeeds(profile.stats.Speed)
      if(speeds.swim&&!speeds.walk)speeds.walk=0
      board=addProfileEnemies(board,profile.id,profile.name,1)
      const enemy=board.enemies.at(-1)!
      if(actor==='iron'||(actor==='bag'&&board.enemies.length===1)) enemy.winter={occupied:true}
      enemy.notes=profile.entry.kind+' · '+profile.entry.speed+' · '+profile.entry.zone+'\n'+
        [...profile.entry.traits.map(([key,value])=>key+': '+value),...profile.translation].join('\n')
      board=placeParticipant(board,{type:'creature',id:enemy.id},x,y)
      const width=actor==='stag'?3:actor==='wrapper'?2:1
      Object.assign(board.tokens.at(-1)!,{name:enemy.name,width,height:width,speeds:{...speeds},
        movementMode:speeds.walk===0?'swim':actor==='bag'?'fly':'walk',
        ...(actor==='shock'&&{publication:{visible:false}})})
    }
    session.encounters[id-1]=board
    session.nextEncounterId=id+1
    return board
  }

  const bay=scene('01 · Baía das Geleiras',22,17,'snow',[[2,5],[5,5],[2,8]],
    'Ao sul, sumidouro. Ao norte, Casa dos Sinos pela costa ou farol por terra. Rodolpho só nada. A água é terreno difícil.',p=>{
      const geometry=composeEnvironment(environmentRecipes.frozenCoast,22,17,32,39,3)
      p.tokens.push(...geometry.tokens)
      // A broken stores shelter at the far end of the landing.
      p.place('snow-wall',16,6)
      p.place('snow-wall',18,6)
      p.place('pierLamp',16,7)
      p.place('flotsam',18,7,'difficult')
      p.place('barrel',20,6)
      p.place('creel',20,7)
      p.place('drift',19,8,'free')
      // The boat is a low plate over an existing stretch of water.
      const skiff=planEnvironment(22,17,32,39,3)
      skiff.place('skiff',5,12,'free')
      p.tokens.push({...skiff.tokens[0],id:p.tokens.length+1})
      p.foes('stag',[13,11])
    })
  bay.weather={fog:true}
  scene('02 · Sumidouro Glacial',20,14,'sea',[[2,4],[3,5],[2,6]],
    'O redemoinho leva ao Descarte de Brinquedos (8). O vertedouro é controlado na Casa das Caldeiras (15).',p=>{
      p.place('eddy',9,5,'free')
      for(const [x,y] of [[1,1],[6,3],[16,8],[12,11],[4,10],[14,2]]) p.place('floes',x,y,'free')
      p.place('flotsam',0,3,'difficult')
      p.place('slush',3,6)
      p.place('drift',0,7,'free')
      p.region((x,y)=>x<5&&y>=3&&y<8,'ice',undefined)
      p.ground('ice',0,2,3,1)
      p.ground('ice',5,4,1,3)
      p.place('ice-shelf',5,7,'free',false,[1,1])
      p.ground('ice',0,8,3,1)
      p.place('ice-shelf',0,9,'free',false,[3,1])
      p.place('ice-shelf',3,8,'free')
      p.region(()=>true,'sea','water')
    })
  scene('03 · Casa dos Sinos',16,12,'wood',south(8,10),
    'Norte para o farol (4), sul para o sumidouro (2). O alarme leva os duendes de 10–14 ao descarte (8). Ver o efeito da porta à luz do dia.',p=>{
      hall(p,{north:7,south:7})
      Object.assign(p.tokens.find(t=>t.door&&t.y===11)!,{door:'closed',terrain:'wall',doorway:'timber'})
      const {place,foes}=p
      for(const x of [4,7,10]) place('belfry',x,3)
      place('winch',2,5)
      place('boiler',13,3)
      place('barrel',13,8)
      place('crate',2,8)
      // Bell rope station and the watchkeeper's tally desk.
      place('reel',1,5)
      place('coil',2,6,'free')
      place('valve',12,3)
      place('pipes',13,4)
      place('puddle',13,5)
      place('coatStand',1,2)
      place('ledger',3,8)
      place('chair',4,9)
      place('screen',1,10)
      place('letters',3,10)
      place('trolley',11,8)
      place('firewood',13,9)
      place('bench',10,10)
      foes('elf',[3,4],[6,5],[9,4],[12,6])
    })
  scene('04 · Farol Afundado',20,15,'frost',south(10,10),
    'A lanterna e a varanda estão à vista. Na costa noroeste há um mago morto junto a um presente aberto. Desça pela lanterna até a porta trancada da cabine (5).',p=>{
      p.tokens.push(...composeEnvironment(environmentRecipes.snowyLight,20,15,32,39,3).tokens)
      p.place('openTrunk',2,5)
      p.place('letters',3,5)
    })
  scene('04B · Lanterna do farol',16,13,'stone',south(8,11),
    'Detalhe da área 4. A escada desce até a porta trancada da cabine (5).',p=>{
      p.tokens.push(...composeEnvironment(environmentRecipes.lightRoom,16,13,32,39,3).tokens)
      // The landing at the foot of the stairs is locked, not the balcony.
      lockPortal(p)
      Object.assign(p.tokens.find(t=>t.scenery==='stoneSteps')!,{x:8,y:1})
    })
  scene('05 · Cabine do Trenó',18,14,'stone',[[4,4],[3,6],[5,5]],
    'Escada para 4. Despensa (7) ao norte, trancada. Marcenaria (6) ao sul. Escadas de mão a oeste para o hangar (14). Os duendes pregam cadeiras no piso.',p=>{
      towerShell(p)
      lockPortal(p)
      // Cut through both ranks of the west wall to the ladders in 14.
      const westExit=p.tokens.find(t=>t.x===0&&t.y===7)!
      Object.assign(westExit,{scenery:undefined,mirrored:undefined,symbol:'door',doorway:'arch',door:'open',
        terrain:undefined,mapRole:'opening',width:1,height:2})
      p.tokens.splice(p.tokens.findIndex(t=>t.x===0&&t.y===8),1)
      p.tokens.forEach((t,i)=>t.id=i+1)
      p.door(8,13,2)
      const {place,foes}=p
      place('stoneSteps',8,4,'free')
      place('stairs',2,7,'free')
      place('stairs',15,7,'free')
      for(const x of [3,14])for(const y of [2,11])place('tether',x,y)
      place('barrel',14,3)
      place('crate',13,3)
      place('chair',9,3)
      for(const x of [6,11]) for(const y of [6,8,10]) place('chair',x,y)
      place('reel',6,3)
      place('coil',5,4,'free')
      place('gauge',11,3)
      place('pipes',12,4)
      place('ledger',8,7)
      place('scree',7,8,'free')
      place('toyHeap',12,10,'difficult')
      place('pierLamp',5,3)
      place('pierLamp',12,11)
      place('firewood',4,11)
      place('slush',3,8)
      place('openTrunk',15,9)
      foes('elf',[8,4],[12,5],[5,7],[8,8],[13,8],[10,10],[4,10])
    })
  scene('06 · Marcenaria',16,12,'wood',[[7,2],[8,3],[9,2]],
    'Ao norte, cabine (5). Duas camas em desmontagem e uma cômoda. O sino de prata de Delfim está aqui.',p=>{
      hall(p,{north:7})
      const {place,foes}=p
      place('belfry',12,3)
      place('pierLamp',5,3)
      place('pierLamp',13,8)
      place('cabinet',2,3)
      place('bed',4,5)
      place('bed',10,7)
      place('log',2,9)
      place('candySack',13,9)
      place('scree',4,6,'free')
      // Salvaged planks wait at the sawyer's end of each workbench.
      place('toyBench',3,3)
      place('firewood',1,4)
      place('coatStand',1,3)
      place('reel',6,3)
      place('coil',6,4,'free')
      place('toyHeap',7,7,'difficult')
      place('toyBench',10,3,'solid',true)
      place('washstand',14,3)
      place('puddle',13,4)
      place('counter',13,6)
      place('crate',14,7)
      place('screen',1,7)
      place('linen',3,7)
      place('bench',4,10)
      place('openTrunk',11,9)
      foes('elf',[3,5],[6,6],[9,7],[12,8],[6,9])
    })
  scene('07 · Despensa de Natal',14,10,'stone',south(7,8),'Ao sul, cabine (5).',p=>{
      hall(p,{south:6})
      for(const x of [1,4,9,11]) p.place(x<6?'pantry':'bookshelf',x,2)
      p.place('barrel',2,6)
      p.place('pierLamp',9,4)
      p.place('kettle',9,5)
      p.place('sacks',11,6)
      p.place('crate',3,6)
      // Two service bays with short aisles that open toward the middle.
      p.place('flour',3,2)
      p.place('linen',1,3)
      p.place('counter',2,4)
      p.place('flour',4,4)
      p.place('sacks',1,6)
      p.place('trolley',2,7)
      p.place('ledger',6,4)
      p.place('chair',7,5)
      p.place('letters',8,4)
      p.place('washstand',12,4)
      p.place('puddle',10,5)
      p.place('counter',10,7)
      p.place('cookies',12,7)
    })

scene('08 · Descarte de Brinquedos',20,14,'ice',south(10,4),
    'Entrada pelo redemoinho (2). Ao norte, câmara (9). A grade dá para a descida (16). Veja a alavanca em 15.',p=>{
      brokenIce(p,'door')
      p.place('grate',7,4,'free',false,[8,8])
      p.place('eddy',3,6,'free')
      p.place('broken',2,3)
      p.place('crystal',2,10)
      p.place('amethyst',15,3)
      p.place('yuleGoat',16,4)
      p.place('firGifts',15,4)
      p.place('rubble',17,10,'difficult')
      p.place('cargo',2,11)
      p.place('scree',4,11,'free')
      patch(p,'sea',2,6,11,4,'water')
      p.place('flotsam',1,4,'difficult')
      p.place('toyHeap',4,4,'difficult')
      p.place('toyHeap',17,5,'difficult',true)
      p.place('crate',18,4)
      p.place('flotsam',15,12,'difficult',true)
      p.place('coil',16,12,'free')
      p.place('slush',5,10)
      p.place('broken',18,8)
      p.place('ledge',16,8)
      p.place('drift',16,9,'free')
    })
  scene('09 · Câmara Superior de Propulsão',16,12,'stone',south(8,10),
    'Ao sul, descarte (8). A oeste, fonte (10). Acima, hangar (14), abaixo, caldeiras (15). Barulho alerta o dormitório (11). A válvula na parede oeste controla a bomba das oficinas. Em DRENAR, as áreas 10–13 secam após uma Cena. Em NORMAL, recuperam os 30 cm de água após uma Cena. Use Sessões → Bomba das oficinas ao fim da Cena. O vertedouro, o redemoinho e o salão têm controles independentes.',p=>{
      hall(p,{west:[5],south:7})
      p.place('grate',4,2,'free',false,[8,8])
      for(const x of [2,12]) {
        p.place('boiler',x,3)
        p.place('winch',x,8)
      }
      for(const x of [1,13]) {
        p.place('pipes',x,4)
        p.place('valve',x===1?1:14,3)
        p.place('coil',x+1,8,'free')
      }
      p.place('gauge',12,7)
      p.place('puddle',13,9)
      p.place('ledger',2,10)
      p.place('chair',4,10)
      p.place('reel',1,8)
      p.region((x,y)=>x<7&&y>=5&&y<=6,'water','water')
    })
  scene('10 · Fonte dos Desejos',18,13,'water',west(15,6),
    'Leste para 9, noroeste para 13, sudoeste para 11. Revele as quatro bengalas quando o peso da tigela diminuir. O compartimento guarda água mesmo com o piso seco. As bengalas ficam sujeitas à limitação Aquático fora dele. Barulho alerta 11.',p=>{
      hall(p,{west:[3,8],east:[5]})
      p.place('fountain',6,3)
      p.place('fountain',6,10)
      p.place('pierLamp',3,3)
      p.place('pierLamp',15,10)
      p.place('firGifts',5,3)
      p.place('candySack',8,3)
      p.place('firGifts',8,10)
      p.place('table',3,7)
      p.place('cookies',9,3)
      p.place('cookies',10,10)
      p.place('letters',4,3)
      p.place('bench',2,6)
      p.place('firGifts',2,7)
      p.place('garland',6,1,'free')
      p.place('pillar',11,3)
      p.place('pillar',11,10)
      p.place('cookies',14,10)
      p.place('letters',10,3)
      p.place('bench',12,3)
      p.place('bench',12,10)
      p.place('candySack',11,9)
      p.place('firGifts',4,10)
      p.foes('shock',[5,4],[8,4],[4,9],[9,9])
      workshops(p,[[2,5,12,1],[6,6,2,3],[2,8,4,1]])
    })
  scene('11 · Dormitório dos Duendes',18,13,'water',west(15,6),
    'Cinco duendes dormem nos beliches elevados. Os marcadores junto a cada leito indicam sua posição sobre a plataforma seca. Norte para 13, leste para 10, oeste para 12.',p=>{
      hall(p,{north:8,west:[4],east:[5]})
      for(const [x,y] of [[2,3],[7,3],[12,3],[4,9],[10,9]]) {
        p.place('bunks',x,y)
        p.foes('elf',[x+1,y+1])
      }
      p.place('candySack',6,6)
      p.place('pierLamp',10,3)
      p.place('pierLamp',7,9)
      p.place('coatStand',1,3)
      p.place('letters',4,3)
      p.place('openTrunk',6,3)
      p.place('linen',9,3)
      p.place('coatStand',14,3)
      p.place('screen',1,6)
      p.place('screen',11,6)
      p.place('ledger',7,6)
      p.place('chair',8,7)
      p.place('letters',9,6)
      p.place('washstand',3,9)
      p.place('linen',6,9)
      p.place('screen',1,11)
      p.place('openTrunk',9,9)
      p.place('letters',12,9)
      p.place('coatStand',13,9)
      p.place('screen',13,11)
      workshops(p,[[2,4,13,2],[5,6,1,4],[10,6,1,3],[3,10,10,1]])
    })
  scene('12 · Confeitaria Alquímica',18,13,'water',west(14,7),
    'A leste fica o dormitório (11). Barulho alerta os duendes. Consulte a bancada e o traje na área 12. Se sair Geleia de Natal, adicione a ficha pelo Bestiário.',p=>{
      hall(p,{east:[6]})
      p.place('pantry',1,3)
      p.place('garland',5,2,'free')
      p.place('pantry',10,3)
      p.place('mantle',3,6)
      p.place('pierLamp',5,3)
      p.place('pierLamp',13,10)
      p.place('confection',6,5)
      p.place('kettle',9,5)
      p.place('candySack',5,5)
      p.place('confection',10,10)
      p.place('flour',3,3)
      p.place('flour',4,3)
      p.place('counter',1,5)
      p.place('washstand',10,5)
      p.place('cookies',11,5)
      p.place('counter',11,6)
      p.place('trolley',12,3)
      p.place('bookshelf',14,3)
      p.place('cabinet',15,4)
      p.place('screen',1,8)
      p.place('linen',2,9)
      p.place('ledger',5,10)
      p.place('chair',6,11)
      p.place('kettle',9,10)
      p.place('candySack',12,10)
      p.place('firGifts',4,10)
      workshops(p,[[3,7,12,1],[6,6,2,1],[9,8,3,2]])
    })
  scene('13 · Departamento de Brinquedos Bélicos',18,13,'water',south(9,11),
    'Noroeste para o hangar (14), leste para 10 e sul para 11. Escombros aos pés da escada. Consulte o perigo do bode na área 13.',p=>{
      hall(p,{north:2,east:[6],south:8})
      p.place('yuleGoat',4,2)
      p.place('stoneSteps',2,3,'free')
      p.place('pierLamp',9,2)
      p.place('pierLamp',11,8)
      p.place('rubble',3,5,'difficult')
      p.place('toyHeap',1,5,'difficult')
      p.place('toyBench',6,2)
      p.place('crate',8,2)
      p.place('toyBench',13,2,'solid',true)
      p.place('reel',15,2)
      p.place('counter',2,8)
      p.place('reel',3,7)
      p.place('ropeway',4,8)
      p.place('toyHeap',7,8,'difficult')
      p.place('ropeway',12,8)
      p.place('openTrunk',15,8)
      p.place('tether',14,10)
      p.place('screen',3,10)
      for(const x of [6,10,14]) {
        p.place('statue',x,4)
        p.place('creel',x,8)
      }
      workshops(p,[[4,6,14,1],[4,3,2,3],[9,7,2,3]])
    })
  scene('14 · Grande Hangar',25,18,'stone',west(2,11),
    'A rocha está suspensa a 6 m. As escadas de mão levam à cabine (5). A grade fica sobre 9. A oeste, 13. A leste, 15. Os dois Homens de Ferro aprisionam um aprendiz cada. Pistas para o mestre incluem vozes abafadas e uma mensagem a giz no peito.',p=>{
      brokenIce(p)
      const {place,foes}=p
      place('lighthouse',10,3)
      place('crag',8,3,'solid',false,[2,1])
      place('crag',14,3,'solid',true,[2,1])
      place('crystal',9,5)
      place('amethyst',14,5)
      for(const x of [7,16]) for(const y of [3,7]) place('tether',x,y)
      place('stairs',9,7,'free')
      place('stairs',14,7,'free')
      place('grate',10,7,'free',false,[4,4])
      place('firGifts',20,6)
      place('crate',21,6)
      place('winch',19,13)
      place('boiler',3,5)
      place('crystal',2,4)
      place('amethyst',22,4)
      // Both side exits are level passages. Only the two central ladders climb.
      place('scree',0,10,'free',false,[2,2])
      place('scree',23,10,'free',true,[2,2])
      place('cargo',5,15)
      place('candySack',6,14)
      // Winch teams work from both sides of the central grate.
      place('pipes',2,6)
      place('valve',4,6)
      place('gauge',2,7)
      place('puddle',4,8)
      place('ledger',7,5)
      place('reel',7,8)
      place('coil',7,9,'free')
      place('trolley',5,11)
      place('ropeway',6,12)
      place('ropeway',4,12)
      place('toyHeap',7,15,'difficult')
      place('toyBench',18,3)
      place('openTrunk',20,3)
      place('counter',21,7)
      place('toyHeap',18,7,'difficult')
      place('reel',17,8)
      place('coil',17,9,'free')
      place('tether',21,12)
      place('coil',20,13,'free')
      place('trolley',22,14)
      place('cargo',17,16)
      place('pierLamp',16,16)
      foes('wrapper',[11,11])
      foes('iron',[9,12],[14,12])
      foes('snow',[5,7],[20,9],[17,14])
      foes('elf',[6,5],[18,5],[8,9],[16,10],[9,15],[20,15])
    })
  scene('15 · Casa das Caldeiras',16,12,'stone',west(2,6),
    'Escada para 14, sul para 16. A alavanca junto à saída sul fecha o vertedouro (8) e interrompe o redemoinho (2).',p=>{
      hall(p,{west:[5],south:7})
      for(const x of [2,6,11]) p.place('boiler',x,3)
      p.place('stoneSteps',1,5,'free')
      p.place('grate',5,4,'free',false,[6,6])
      p.place('winch',10,10)
      p.place('barrel',13,8)
      p.place('pipes',4,3)
      p.place('pipes',8,3)
      p.place('valve',10,3)
      p.place('valve',13,3)
      p.place('gauge',12,5)
      p.place('puddle',12,6)
      p.place('puddle',3,4)
      p.place('trolley',11,8)
      p.place('firewood',13,9)
      p.place('firewood',1,10,'difficult')
      p.place('crate',3,9)
      p.place('ledger',3,10)
      p.place('chair',5,10)
      p.place('reel',11,10)
      p.place('coil',12,10,'free')
    })
  scene('16 · Descida dos Malcriados',20,15,'stone',[[8,3],[10,2],[11,3]],
    'Ao norte, caldeiras (15). Grade sob o descarte (8). A rampa desce até o salão (17). Se o vertedouro foi fechado, os sacos permanecem nas sombras. O primeiro saco contém uma criança. Sua voz é audível de perto.',p=>{
      brokenIce(p,'door')
      p.place('grate',7,4,'free',false,[6,6])
      for(const x of [1,17]){
        p.place('grotto',x,3)
        p.place('crystal',x,6)
        p.place('ledge',x,11)
      }
      p.place('stoneSteps',14,3,'free')
      patch(p,'water',6,7,8,5,'water')
      p.place('tether',1,8)
      p.place('tether',17,8)
      p.place('toyHeap',5,5,'difficult')
      p.place('slush',13,6)
      p.place('flotsam',15,12,'difficult')
      p.place('amethyst',16,11)
      p.place('scree',4,12,'free')
      p.foes('bag',[6,6],[12,6],[4,9],[8,9],[13,10],[16,9])
    })

for(const open of [false,true]) {
    const title=open?'17 · Salão da Grande Festa · abertura':'17 · Salão da Grande Festa · chegada'
    const feast=scene(title,30,19,'planks',[[10,3],[11,4],[12,3]],
      (open?'Abertura a oeste. Rodolpho pode entrar pela água. Esta cópia não transfere o estado do combate. ':'Os Quebra-Nozes acendem a pólvora na primeira rodada. Se explodir no fim da rodada seguinte, use Sessões → Abrir passagem da baía para continuar o combate aqui. ')+
      '17A a nordeste, com as crianças junto aos presentes. A sessão Promessas Cumpridas detalha cada convés com a proa ao norte. Esta vista geral comprime o navio e gira a proa para leste. Passagem de entrada ao norte. 17C na margem junto ao navio. A neve cai sobre a piscina e 17C. Abrigo em 17A, na entrada e no interior coberto do navio. '+
      'Após a abertura, 17D submerge em 1 rodada, 17C em 4 rodadas, 17B e 17A em 1 minuto e todo o salão em 10 minutos. Consulte a área 17 para conduzir a cena.',p=>{
        const {place,foes}=p
        brokenIce(p,'ramp')
        // The breach and the pool meet along the west edge. The crew stands 18 cells west of the ship.
        if(!open) {
          place('ledge',0,18)
          for(const y of [8,10,12,14,16]) place('grotto',0,y,'solid',false,[2,2])
        }
        for(const y of [3,5]) place('crag',0,y)
        place('barrel',2,6,'difficult')
        place('barrel',2,7)
        place('barrel',3,7)
        place('stoneSteps',10,2,'free')
        place('amethyst',15,3)
        place('crystal',8,2)
        place('yule',28,3)
        place('firGifts',26,3)
        place('candySack',25,3)
        place('firGifts',27,4)
        place('confection',23,4)
        place('garland',20,2)
        place('table',20,5)
        place('firGifts',22,5)
        place('drift',23,7,'free')
        place('drift',28,8,'free',true)
        place('drift',27,11,'free')
        place('stern',21,13)
        place('foremast',26,13)
        place('prow',27,14)
        place('hatch',23,15,'free')
        place('stairs',22,15,'free')
        place('gangway',24,10,'free')
        place('snowRock',17,3)
        place('gunwale',21,16)
        place('gunwale',24,16)
        place('chest',26,15)
        place('floes',13,15,'free')
        place('floes',6,11,'free')
        place('trolley',9,5)
        place('coil',6,7,'free')
        place('slush',13,5)
        place('pierLamp',18,7)
        place('cookies',21,4)
        place('toyHeap',26,5,'free')
        place('bench',23,5)
        place('openTrunk',28,5)
        place('pierLamp',25,9)
        place('coil',25,14,'free')
        patch(p,'stone',0,0,19,8)
        patch(p,'snow',19,6,11,4)
        p.region(exposedPool,'sea','water',(x,y)=>y>=16?'hull':x>=19?'ice-shelf':'strand')
        foes('nut',[3,2],[5,2],[3,4],[5,4],[3,6],[5,6],[4,3],[6,3],[4,5],[6,5])
        foes('elf',[7,3],[8,5],[7,7],[9,7],[11,7],[13,7],[15,7],[17,5])
        foes('host',[20,8])
        if(open) foes('stag',[1,10])
      })
    const sheltered=[]
    for(let y=0;y<feast.rows;y++) for(let x=0;x<feast.columns;x++) {
      if(!exposedPool(x,y)&&!(x>=19&&y>=6&&y<10)) sheltered.push({x,y})
    }
    // Both public overviews show the entrance, party and covered ship.
    feast.weather={snow:true,sheltered,publicShelter:true}
  }
  session=winterVariations()
  table.sessions.push(session)
  scene('Marinheiro Salgado',19,15,'wood',[[1,7],[2,8],[1,9]],
    'Taverna dos pescadores de Rixa. As docas ficam a oeste. A mesa junto ao biombo serve para conversas reservadas. No Beijo da Donzela, Henrique Bonitão teme pela própria vida.',p=>{
      const bar=furnishTavern(19,15,28,44,'west',3,'normal')
      p.tokens.push(...bar.tokens)
      // The service end of the bar faces the quay entrance. Leave a broad
      // approach between the fish counter and the tables by the south wall.
      p.place('fishTub',4,1)
      p.place('catch',5,1)
      p.place('creel',1,3)
      p.place('coil',2,3,'free')
      p.place('ropeway',3,3)
      p.place('pierLamp',1,6)
      p.place('puddle',2,6)
      p.place('coatStand',1,5)
      p.place('barrel',11,1)
      p.place('firewood',6,1)
      p.place('ledger',12,4)
      p.place('flour',14,4)
      p.place('screen',16,9)
      p.place('letters',16,8)
      p.place('openTrunk',17,10)
      p.place('creel',1,13)
      p.place('trolley',2,13)
      p.place('reel',3,13)
    })
  scene('Igreja de Delfim',22,17,'stone',south(10,15),
    'O sino de prata desapareceu no naufrágio. A igreja oferece 30 ouros por sua recuperação. Na ilha, procure na Marcenaria (6).',p=>{
      p.tokens.push(...composeEnvironment(environmentRecipes.temple,22,17,13,39,3).tokens)
    })
  const port=scene('Enseada de Delfim · Cais e travessia',28,21,'snow',south(18,18),
    'As três docas ficam a noroeste. O Marinheiro Salgado fica junto aos armazéns, o Beijo da Donzela a leste da praça. O rio corre ao sul. Viagem de barco até a ilha do farol em 30 minutos. Use Barco de pesca para a travessia e Baía das Geleiras para o desembarque.',p=>{
      const {place,ground}=p
      // The three fingers of the quay face west, with a river entering
      // between the southern streets. Two bridges keep both banks accessible.
      for(const y of [4,7,10]) {
        ground('planks',4,y,8,1)
        place('pierLamp',3,y)
        place('bollard',3,y+1)
        place('wharf',4,y+1,'free')
        place('wharf',6,y+1,'free')
        place('wharf',8,y+1,'free')
        place('wharf',10,y+1,'free')
      }
      place('skiff',0,5,'free')
      place('skiff',4,12,'free')
      place('floes',1,1,'free')
      place('floes',7,1,'free')
      place('ice-shelf',14,2,'free')
      place('warehouse',12,4)
      place('lodge',16,4)
      place('bakery',20,4)
      place('lodge',24,6)
      place('catch',12,7)
      place('fishTub',13,7)
      place('cargo',12,8)
      place('trolley',12,10)
      place('streetlamp',14,10)
      place('streetlamp',21,10)
      place('well',17,10)
      place('snow-stall',20,8)
      place('snow-stall',15,8)
      place('snow-stall',20,13)
      place('warehouse',24,11)
      place('lodge',22,15)
      place('bakery',14,15)
      for(const [x,y] of [[13,3],[23,4],[25,9],[26,15],[24,18],[15,18],[7,15],[3,17],[5,18]]) place('snow-pine',x,y)
      for(const [x,y] of [[15,6],[24,13],[25,19],[12,17],[6,16]]) place('drift',x,y,'free')
      for(const y of [13,17]) {
        place('bridge',8,y,'free')
        place('bridge',10,y,'free')
      }
      p.region((x,y)=>x>=8&&x<11&&y>=12,'water','water')
      p.region((x,y)=>y<3||x<11&&y<12||x<8&&y<14,'sea','water')
      p.region((x,y)=>x===18&&y>5||y===12&&x>=11||y===9&&x>=11&&x<=24,'cobblestone',undefined)
    })
  port.weather={fog:true}
  // Detailed plans follow the print orientation (west breach, bow north).
  // They are independent zoom-ins. Carry the actors actually present across.
  session=newSession(3,'Promessas Cumpridas · 17A–D')
  session.notes='Planos dos conveses na orientação das pp. 9 e 20–21. A tripulação e o Titio começam no salão. Transfira apenas quem embarcar. A inundação é conduzida pelo mestre.'
  table.sessions.push(session)
  scene('17A · Festa na popa',14,10,'wood',[[4,6],[6,6],[8,6]],
    'Duas escadas descem para 17B. Presentes, doces e crianças na área abrigada. Não neva aqui. Submerge após 1 minuto.',p=>{
      const {place,region}=p
      for(const x of [4,9])place('stairs',x,1,'free')
      place('confection',6,4)
      place('table',6,5)
      place('firGifts',3,4)
      place('candySack',4,5)
      place('firGifts',10,4)
      place('yule',9,4)
      place('chest',5,7)
      place('barrel',9,5)
      place('bench',5,2)
      place('cookies',7,2)
      place('openTrunk',8,3)
      place('toyHeap',7,7,'difficult')
      place('letters',3,3)
      place('firGifts',10,5)
      region((x,y)=>y<1||y>8||x<3+Math.max(0,y-5)*.5||x>10-Math.max(0,y-5)*.5,'sea','water',()=> 'hull')
    })
  scene('17B · Convés principal',15,30,'wood',[[5,15],[7,15],[9,15]],
    'Duas grades centrais, mastreação partida e abertura a bombordo. A escada central leva a 17C. As escadas na popa sobem para 17A. Submerge após 1 minuto.',p=>{
      const {place}=p
      place('hatch',6,6,'free')
      place('hatch',6,12,'free')
      place('fallenSail',5,9)
      place('broken',4,11)
      place('ropeway',4,12)
      place('stump',7,14)
      place('stairs',7,16,'free')
      place('helm',7,19)
      for(const x of [4,9]){
        place('stairs',x+1,20,'free')
        place('gunwale',x,22)
        place('gunwale',x,26)
      }
      for(let y=22;y<=26;y++)place('pillar',7,y)
      place('chest',4,24)
      place('cabinet',9,24)
      place('reel',8,3)
      place('coil',7,4,'free')
      place('flotsam',6,5,'difficult')
      place('barrel',10,6)
      place('puddle',8,7)
      place('crate',10,12)
      place('trolley',9,13)
      place('coil',5,17,'free')
      place('pierLamp',4,20)
      place('pierLamp',11,20)
      place('bedroll',4,23,'free')
      place('ledger',8,23)
      place('chair',8,24)
      place('letters',10,23)
      place('linen',5,25)
      shipWater(p,4)
    })
  scene('17C · Entreponte',15,29,'wood',[[6,14],[7,16],[8,14]],
    'Interior coberto, separado da margem nevada onde o Titio começa. Escadas entre 17B e 17D. Do cabrestante, a corrente segue a estibordo (leste). A brecha fica a bombordo, perto da proa. Submerge após 4 rodadas.',p=>{
      const {place}=p
      for(const y of [6,21])for(const x of [4,9])place('gunwale',x,y)
      place('hatch',6,10,'free')
      for(const x of [4,10]) for(let y=11;y<=16;y+=2) {
        place('crate',x,y)
        place('ropeway',x===4?x:x-1,y+1)
      }
      place('pillar',7,13)
      place('stairs',6,17,'free')
      place('stairs',8,17,'free')
      place('winch',7,19)
      place('tether',10,19)
      place('ropeway',8,19)
      place('pillar',7,22)
      place('pillar',7,25)
      place('reel',8,4)
      place('coil',9,5,'free')
      place('flotsam',6,6,'difficult')
      place('puddle',4,7)
      place('openTrunk',10,8)
      place('barrel',9,9)
      place('barrel',10,9)
      place('firewood',4,9)
      place('pierLamp',5,11)
      place('trolley',9,18)
      place('screen',4,22)
      place('screen',9,22)
      place('coatStand',4,23)
      place('bedroll',4,24,'free')
      place('linen',6,24)
      place('bedroll',9,24,'free',true)
      place('openTrunk',9,25)
      place('bench',5,26)
      shipWater(p,4)
    })
  scene('17D · Porão submerso',13,25,'wood',[[5,16],[6,17],[8,16]],
    'Tesouro sob a água. A escada leva a 17C. O porão alaga em 1 rodada. Este plano mostra o estado submerso.',p=>{
      p.place('stairs',6,15,'free')
      for(const [x,y] of [[6,6],[8,9],[4,12],[7,19]])p.place('chest',x,y)
      for(const [x,y] of [[5,8],[6,11],[4,17],[8,14]])p.place('barrel',x,y)
      p.place('winch',6,21)
      p.place('reel',7,5)
      p.place('coil',7,6,'free')
      p.place('cargo',4,9)
      p.place('tether',7,11)
      p.place('ropeway',4,13)
      p.place('crate',8,13)
      p.place('openTrunk',4,18)
      p.place('cargo',7,20)
      shipWater(p,3)
      // Water applies below the wreckage as well as on the accessible floor.
      p.region(()=>true,'water','water')
      for(const t of p.tokens)if(t.scenery==='stairs')t.terrain='water'
    })
  finishWinterMaps(table)
  return table
}

// Optional seasonal boards reuse the original geometry and fitted props. No extra generator entries.
function winterVariations() {
  const session=newSession(2,'Enseada de Delfim · Variações de inverno')
  session.encounters=[]
  session.notes='Docas, mercado, duas tavernas, igreja e travessia. Para falar com Rixa, abra o Marinheiro Salgado. Para encontrar Henrique, abra Beijo da Donzela. Use a Baía das Geleiras na sessão Ilha do Farol para o desembarque.'
  function add(name:string,surface:GmSurface,columns:number,rows:number,tokens:GmToken[]) {
    const id=session.encounters.length+1
    const board={...newEncounter(id,name),surface,columns,rows,tokens}
    session.encounters.push(board)
    return board
  }
  function swap(tokens:GmToken[],from:GmSceneryId,to:GmSceneryId,limit=1) {
    for(const t of tokens) if(t.scenery===from && limit>0) {
      t.scenery=to
      limit--
    }
  }
  function base(id:'snowStreet'|'frozenDocks'|'sailingShip'|'iceCave',name:string,w:number,h:number) {
    const recipe=recipeFor(id,id==='sailingShip'?'fishing':undefined)!
    const {tokens}=composeEnvironment(recipe,w,h,32,39,3)
    return add(name,recipe.ground,w,h,tokens).tokens
  }
  const street=base('snowStreet','Mercado de Natal',18,14)
  swap(street,'snow-pine','yule',2)
  swap(street,'well','confection')
  swap(street,'sacks','firGifts')
  const docks=base('frozenDocks','Porto de pesca',20,16)
  swap(docks,'barrel','creel',2)
  swap(docks,'crate','catch',2)
  base('sailingShip','Barco de pesca',20,14)
  const camp=recipeFor('woodlandCamp','snow')!
  add('Acampamento nevado',camp.ground,17,14,composeEnvironment(camp,17,14,32,39,3).tokens)
  const ice=base('iceCave','Cavernas glaciais',20,16)
  swap(ice,'glacier','crag',2)
  swap(ice,'serac','crag',1)
  swap(ice,'amethyst','stalagmite')
  session.encounters.at(-1)!.surface='stone'
  const inn=furnishTavern(18,13,32,39,'south',2).tokens
  swap(inn,'barrel','firGifts')
  swap(inn,'table','confection')
  swap(inn,'cabinet','yule')
  // Only the seasonal inn borrows the new props. Keep the approved tavern intact.
  swap(inn,'crate','openTrunk')
  const festive=planEnvironment(18,13,32,39,2)
  festive.place('firewood',6,1)
  festive.place('coatStand',12,11)
  festive.place('slush',9,11)
  festive.place('letters',4,1)
  festive.place('cookies',11,3)
  festive.place('cookpot',10,1)
  festive.place('screen',14,8)
  festive.place('linen',1,10,'free')
  for(const t of festive.tokens) inn.push({...t,id:inn.length+1})
  add('Beijo da Donzela · Natal','wood',18,13,inn)
  session.nextEncounterId=session.encounters.length+1
  for(const board of session.encounters) for(const t of board.tokens) t.publication={visible:true}
  return session
}
