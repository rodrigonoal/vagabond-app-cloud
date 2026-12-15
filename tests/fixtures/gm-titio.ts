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

const cast = {
  stag:'rodolpho', elf:'duende', iron:'homem-de-ferro', wrapper:'embrulhadora', snow:'boneco',
  bag:'saco', shock:'bengala', nut:'quebra-nozes', host:'doce',
} as const
type Point = [number,number]
type Plan = ReturnType<typeof planEnvironment>
type Scene = Plan & { foes:(actor:keyof typeof cast,...spots:Point[])=>void }
const south = (x:number,y:number):Point[]=>[[x-1,y],[x,y-1],[x+1,y]]
const west = (x:number,y:number):Point[]=>[[x,y-2],[x+1,y],[x,y+2]]

function hall({columns:w,rows:h,place}:Plan,door:GmSceneryId='portal') {
  for(let x=0;x<w;x+=2) place(x===w/2-1?door:x%6===2?'lancet':'rampart',x,0)
  for(const x of [0,w-1]) for(const y of [2,h-3]) place('pillar',x,y)
}
// A continuous underlay spans the occupied squares too, e.g. water under a raised bunk.
function patch(p:Plan,surface:GmSurface,x:number,y:number,width:number,height:number,terrain?:'water') {
  const floor=planEnvironment(p.columns,p.rows,32,39,3)
  if(!floor.ground(surface,x,y,width,height,terrain)) throw Error('Invalid floor patch')
  p.tokens.push({...floor.tokens[0],id:p.tokens.length+1})
}
function flooded(plan:Plan) {
  patch(plan,'water',0,0,plan.columns,plan.rows,'water')
}
function shipWater({region,columns:w,rows:h}:Plan,beam:number) {
  const center=Math.floor(w/2)
  region((x,y)=>{
    const radius=Math.min(beam,Math.ceil(y*.72),beam-Math.max(0,y-h+4))
    const breach=y>=3&&y<=5?2:0
    return y<1||y>=h-1||x<center-radius+breach||x>center+radius
  },'sea','water',()=> 'hull')
}

function brokenIce({columns:w,place}:Plan) {
  for(let x=0;x<w;x+=5){
    place(x%2?'grotto':'glacier',x,0)
    place('crag',x+2,1,'solid',x%2===0)
  }
}

export function winterTable() {
  const table=initialGmTable()
  let session=table.sessions[0]
  session.name='Titio do Doce · Ilha do Farol'
  session.notes='Áreas 1–17. Use 04B para a lanterna e a segunda versão de 17 como referência após a abertura. Fichas de 2024 em Bestiário. Consulte a sessão Promessas Cumpridas para os conveses A–D. Os mapas são independentes.'
  table.heroes=party()
  function scene(title:string,columns:number,rows:number,surface:GmSurface,heroes:Point[],
    notes:string,draw:(scene:Scene)=>void) {
    const plan=planEnvironment(columns,rows,32,39,3)
    const roster:{actor:keyof typeof cast,at:Point}[]=[]
    draw({...plan,foes:(actor,...spots)=>spots.forEach(at=>roster.push({actor,at}))})
    const id=session.nextEncounterId-1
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
      enemy.notes=profile.entry.kind+' · '+profile.entry.speed+' · '+profile.entry.zone+'\n'+
        [...profile.entry.traits.map(([key,value])=>key+': '+value),...profile.translation].join('\n')
      board=placeParticipant(board,{type:'creature',id:enemy.id},x,y)
      const width=actor==='stag'?3:actor==='wrapper'?2:1
      Object.assign(board.tokens.at(-1)!,{name:enemy.name,width,height:width,speeds:{...speeds},
        movementMode:speeds.walk===0?'swim':actor==='bag'?'fly':'walk',
        ...(actor==='shock'&&{publication:{visible:false}})})
    }
    session.encounters[id-1]=board
    session.nextEncounterId++
  }

  scene('01 · Baía das Geleiras',22,17,'snow',[[2,5],[5,5],[2,8]],
    'Ao sul, sumidouro. Ao norte, Casa dos Sinos pela costa ou farol por terra. Rodolpho só nada. A água é terreno difícil.',p=>{
      const geometry=composeEnvironment(environmentRecipes.frozenCoast,22,17,32,39,3)
      p.tokens.push(...geometry.tokens)
      // The boat is a low plate over an existing stretch of water.
      const skiff=planEnvironment(22,17,32,39,3)
      skiff.place('skiff',5,12,'free')
      p.tokens.push({...skiff.tokens[0],id:p.tokens.length+1})
      p.foes('stag',[13,11])
    })
  scene('02 · Sumidouro Glacial',20,14,'sea',[[2,4],[3,5],[2,6]],
    'O redemoinho leva ao Descarte de Brinquedos (8). O vertedouro é controlado na Casa das Caldeiras (15).',p=>{
      p.place('eddy',9,5,'free')
      for(const [x,y] of [[1,1],[6,3],[16,8],[12,11],[4,10],[14,2]]) p.place('floes',x,y,'free')
      p.ground('ice',0,3,5,5)
      p.ground('ice',0,2,3,1)
      p.ground('ice',5,4,1,3)
      p.ground('ice',0,8,3,1)
      p.place('ice-shelf',0,9,'free',false,[3,1])
      p.place('ice-shelf',3,8,'free')
      p.region(()=>true,'sea','water')
    })
  scene('03 · Casa dos Sinos',16,12,'wood',south(8,10),
    'Norte para o farol (4), sul para o sumidouro (2). O alarme leva os duendes de 10–14 ao descarte (8). Ver o efeito da porta à luz do dia.',p=>{
      hall(p)
      const {place,foes}=p
      for(const x of [4,7,10]) place('belfry',x,3)
      place('winch',2,5)
      place('boiler',13,3)
      place('barrel',13,8)
      place('crate',2,8)
      foes('elf',[3,4],[6,5],[9,4],[12,6])
    })
  scene('04 · Farol Afundado',20,15,'frost',south(10,10),
    'A lanterna e a varanda estão à vista. Na costa noroeste há um mago morto junto a um presente aberto. Desça pela lanterna até a porta trancada da cabine (5).',p=>{
      p.tokens.push(...composeEnvironment(environmentRecipes.snowyLight,20,15,32,39,3).tokens)
    })
  scene('04B · Lanterna do farol',16,13,'stone',south(8,11),
    'Detalhe da área 4. A escada desce até a porta trancada da cabine (5).',p=>{
      p.tokens.push(...composeEnvironment(environmentRecipes.lightRoom,16,13,32,39,3).tokens)
    })
  scene('05 · Cabine do Trenó',18,14,'stone',[[4,4],[3,6],[5,5]],
    'Escada para 4. Despensa (7) ao norte, trancada. Marcenaria (6) ao sul. Escadas de mão a oeste para o hangar (14). Os duendes pregam cadeiras no piso.',p=>{
      towerShell(p)
      const {place,foes}=p
      place('stoneSteps',8,4,'free')
      place('stairs',2,7,'free')
      place('stairs',15,7,'free')
      for(const x of [3,14])for(const y of [2,11])place('tether',x,y)
      place('barrel',14,3)
      place('crate',13,3)
      place('chair',9,3)
      for(const x of [6,11]) for(const y of [6,8,10]) place('chair',x,y)
      foes('elf',[8,4],[12,5],[5,7],[8,8],[13,8],[10,10],[4,10])
    })
  scene('06 · Marcenaria',16,12,'wood',[[7,2],[8,3],[9,2]],
    'Ao norte, cabine (5). Duas camas em desmontagem e uma cômoda. O sino de prata de Delfim está aqui.',p=>{
      hall(p)
      const {place,foes}=p
      place('belfry',12,3)
      place('cabinet',2,3)
      place('bed',4,5)
      place('bed',10,7)
      place('log',2,9)
      place('candySack',13,9)
      place('scree',4,6,'free')
      foes('elf',[3,5],[6,6],[9,7],[12,8],[6,9])
    })
  scene('07 · Despensa de Natal',14,10,'stone',south(7,8),'Ao sul, cabine (5).',p=>{
      hall(p,'rampart')
      for(const x of [1,4,9,11]) p.place(x<6?'pantry':'bookshelf',x,2)
      p.place('barrel',2,6)
      p.place('kettle',9,5)
      p.place('sacks',11,6)
      p.place('crate',3,6)
    })

scene('08 · Descarte de Brinquedos',20,14,'ice',south(10,4),
    'Entrada pelo redemoinho (2). Ao norte, câmara (9). A grade dá para a descida (16). Veja a alavanca em 15.',p=>{
      brokenIce(p)
      p.place('grate',7,4,'free',false,[8,8])
      p.place('eddy',3,6,'free')
      p.place('broken',2,3)
      p.place('yuleGoat',16,4)
      p.place('firGifts',15,4)
      p.place('rubble',17,10,'difficult')
      p.place('cargo',2,11)
      p.place('scree',4,11,'free')
      patch(p,'sea',2,6,11,4,'water')
      p.place('ledge',16,8)
      p.place('drift',16,9,'free')
    })
  scene('09 · Câmara Superior de Propulsão',16,12,'stone',south(8,10),
    'Ao sul, descarte (8). A oeste, fonte (10). Acima, hangar (14), abaixo, caldeiras (15). Barulho alerta o dormitório (11).',p=>{
      hall(p,'lancet')
      p.place('grate',4,2,'free',false,[8,8])
      for(const x of [2,12]) {
        p.place('boiler',x,3)
        p.place('winch',x,8)
      }
      p.region((x,y)=>x<7&&y>=5&&y<=6,'water','water')
    })
  scene('10 · Fonte dos Desejos',18,13,'water',west(15,6),
    'Água de 90 cm. Leste para 9, noroeste para 13, sudoeste para 11. Revele as quatro bengalas apenas quando o peso da tigela diminuir. Barulho alerta 11.',p=>{
      hall(p,'lancet')
      p.place('fountain',6,3)
      p.place('fountain',6,10)
      p.place('firGifts',5,3)
      p.place('candySack',8,3)
      p.place('firGifts',8,10)
      p.place('table',3,7)
      p.foes('shock',[5,4],[8,4],[4,9],[9,9])
      flooded(p)
    })
  scene('11 · Dormitório dos Duendes',18,13,'water',west(15,6),
    'Cinco duendes dormem nos beliches elevados. Os marcadores junto a cada leito indicam sua posição. Água de 90 cm sob os beliches. Norte para 13, leste para 10, oeste para 12.',p=>{
      hall(p)
      for(const [x,y] of [[2,3],[7,3],[12,3],[4,9],[10,9]]) {
        p.place('bunks',x,y)
        p.foes('elf',[x+1,y+1])
      }
      p.place('candySack',6,6)
      flooded(p)
    })
  scene('12 · Confeitaria Alquímica',18,13,'water',west(14,7),
    'Água de 90 cm. A leste fica o dormitório (11). Barulho alerta os duendes. Consulte a bancada e o traje na área 12. Se sair Geleia de Natal, adicione a ficha pelo Bestiário.',p=>{
      hall(p,'lancet')
      p.place('pantry',1,3)
      p.place('garland',5,2,'free')
      p.place('pantry',10,3)
      p.place('mantle',3,6)
      p.place('confection',6,5)
      p.place('kettle',9,5)
      p.place('candySack',5,5)
      p.place('confection',10,10)
      p.place('firGifts',4,10)
      flooded(p)
    })
  scene('13 · Departamento de Brinquedos Bélicos',18,13,'water',south(9,11),
    'Água de 90 cm. Noroeste para o hangar (14), leste para 10 e sul para 11. Escombros aos pés da escada. Consulte o perigo do bode na área 13.',p=>{
      hall(p,'lancet')
      p.place('yuleGoat',2,2)
      p.place('stoneSteps',2,3,'free')
      p.place('rubble',3,5,'difficult')
      for(const x of [6,10,14]) {
        p.place('statue',x,4)
        p.place('creel',x,8)
      }
      flooded(p)
    })
  scene('14 · Grande Hangar',25,18,'stone',west(2,11),
    'A rocha está suspensa a 6 m. As escadas de mão levam à cabine (5). A grade fica sobre 9. A oeste, 13. A leste, 15.',p=>{
      brokenIce(p)
      const {place,foes}=p
      place('lighthouse',10,3)
      place('crag',9,6)
      place('crag',12,6,'solid',true)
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
      place('stoneSteps',0,10,'free')
      place('stoneSteps',23,10,'free')
      place('cargo',5,15)
      place('candySack',6,14)
      foes('wrapper',[11,11])
      foes('iron',[9,12],[14,12])
      foes('snow',[5,7],[20,9],[17,14])
      foes('elf',[6,5],[18,5],[8,9],[16,10],[9,15],[20,15])
    })
  scene('15 · Casa das Caldeiras',16,12,'stone',west(2,6),
    'Escada para 14, sul para 16. A alavanca junto à saída sul fecha o vertedouro (8) e interrompe o redemoinho (2).',p=>{
      hall(p,'lancet')
      for(const x of [2,6,11]) p.place('boiler',x,3)
      p.place('stoneSteps',0,5,'free')
      p.place('grate',5,4,'free',false,[6,6])
      p.place('winch',10,10)
      p.place('barrel',13,8)
    })
  scene('16 · Descida dos Malcriados',20,15,'stone',south(10,4),
    'Ao norte, caldeiras (15). Grade sob o descarte (8). A rampa desce até o salão (17). Se o vertedouro foi fechado, os sacos permanecem nas sombras.',p=>{
      brokenIce(p)
      p.place('grate',7,4,'free',false,[6,6])
      for(const [x,y] of [[5,2],[3,4],[3,7],[4,10],[6,12],[13,11],[15,9],[15,5],[13,2]])p.place('stoneSteps',x,y,'free',x>10)
      for(const x of [1,17]){
        p.place('grotto',x,3)
        p.place('crystal',x,6)
        p.place('ledge',x,11)
      }
      p.place('stoneSteps',9,12,'free')
      patch(p,'water',6,7,8,5,'water')
      p.foes('bag',[6,6],[12,6],[4,9],[8,9],[13,10],[16,9])
    })

for(const open of [false,true]) {
    const title=open?'17 · Salão da Grande Festa · abertura':'17 · Salão da Grande Festa · chegada'
    scene(title,30,19,'planks',[[10,3],[11,4],[12,3]],
      (open?'Abertura a oeste. Rodolpho pode entrar pela água. Esta cópia não transfere o estado do combate. ':'A parede oeste separa a piscina da baía. Rodolpho ainda está fora. ')+
      '17A a nordeste, com as crianças junto aos presentes. A sessão Promessas Cumpridas detalha cada convés com a proa ao norte. Esta vista geral comprime o navio e gira a proa para leste. Passagem de entrada ao norte. 17C na margem junto ao navio. A neve cai sobre a piscina e 17C. Abrigo em 17A, na entrada e no interior coberto do navio. '+
      'Após a abertura, 17D submerge em 1 rodada, 17C em 4 rodadas, 17B e 17A em 1 minuto e todo o salão em 10 minutos. Consulte a área 17 para conduzir a cena.',p=>{
        const {place,foes}=p
        brokenIce(p)
        // The breach and the pool meet along the west edge. The crew stands 18 cells west of the ship.
        if(!open) {
          place('ledge',0,18)
          for(const y of [8,10,12,14,16]) place('grotto',0,y,'solid',false,[2,2])
        }
        for(const y of [3,5]) place('crag',0,y)
        place('barrel',2,6)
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
        patch(p,'stone',0,0,19,8)
        patch(p,'snow',19,6,11,4)
        const water=(x:number,y:number)=>y>=(x<19?8:10)&&!(x>=21&&x<29&&y>=12&&y<=16&&(x<=26||y>=13&&y<=15))
        p.region(water,'sea','water',(x,y)=>y>=16?'hull':x>=19?'ice-shelf':'strand')
        foes('nut',[3,2],[5,2],[3,4],[5,4],[3,6],[5,6],[4,3],[6,3],[4,5],[6,5])
        foes('elf',[7,3],[8,5],[7,7],[9,7],[11,7],[13,7],[15,7],[17,5])
        foes('host',[20,8])
        if(open) foes('stag',[1,10])
      })
  }
  table.sessions.push(winterVariations())
  // Detailed plans follow the print orientation (west breach, bow north).
  // They are independent zoom-ins. Carry the actors actually present across.
  session=newSession(3,'Promessas Cumpridas · 17A–D')
  session.notes='Planos dos conveses na orientação das pp. 9 e 20–21. A tripulação e o Titio começam no salão. Transfira apenas quem embarcar. A inundação é conduzida pelo mestre.'
  table.sessions.push(session)
  scene('17A · Festa na popa',14,10,'wood',[[4,6],[6,6],[9,7]],
    'Duas escadas descem para 17B. Presentes, doces e crianças na área abrigada. Não neva aqui. Submerge após 1 minuto.',p=>{
      const {place,region}=p
      for(const x of [4,9])place('stairs',x,1,'free')
      place('confection',6,4)
      place('table',6,5)
      place('firGifts',3,4)
      place('candySack',4,5)
      place('firGifts',10,4)
      place('yule',9,5)
      place('chest',5,7)
      place('barrel',8,7)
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
      shipWater(p,4)
    })
  scene('17C · Entreponte',15,29,'wood',[[6,14],[7,16],[8,14]],
    'Interior coberto, separado da margem nevada onde o Titio começa. Escadas entre 17B e 17D. A corrente cruza o costado a oeste. Submerge após 4 rodadas.',p=>{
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
      place('tether',3,19)
      place('ropeway',5,19)
      place('pillar',7,22)
      place('pillar',7,25)
      shipWater(p,4)
    })
  scene('17D · Porão submerso',13,25,'wood',[[5,16],[6,17],[8,16]],
    'Tesouro sob a água. A escada leva a 17C. O porão alaga em 1 rodada. Este plano mostra o estado submerso.',p=>{
      p.place('stairs',6,15,'free')
      for(const [x,y] of [[6,6],[8,9],[4,12],[7,19]])p.place('chest',x,y)
      for(const [x,y] of [[5,8],[6,11],[4,17],[8,14]])p.place('barrel',x,y)
      p.place('winch',6,21)
      shipWater(p,3)
      // Water applies below the wreckage as well as on the accessible floor.
      p.region(()=>true,'water','water')
      for(const t of p.tokens)if(t.scenery==='stairs')t.terrain='water'
    })
  return table
}

// Optional seasonal boards reuse the original geometry and fitted props. No extra generator entries.
function winterVariations() {
  const session=newSession(2,'Enseada de Delfim · Variações de inverno')
  session.encounters=[]
  session.notes='Cenários opcionais sem encontros adicionais. Adicione os participantes da mesa.'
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
  add('Beijo da Donzela · Natal','wood',18,13,inn)
  session.nextEncounterId=session.encounters.length+1
  for(const board of session.encounters) for(const t of board.tokens) t.publication={visible:true}
  return session
}
