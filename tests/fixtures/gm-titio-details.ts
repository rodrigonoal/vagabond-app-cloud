import { gmFootprintCells } from '../../packages/domain/src/gm-grid'
import type { GmEncounter, GmTable } from '../../packages/domain/src/gm-table'
import type { GmLighting, GmReliefCell } from '../../packages/domain/src/gm-relief'
import type { GmSceneryId } from '../../packages/domain/src/gm-scenery'

// These are authored maps, with the same adjustable fixtures as a manual encounter.
function light(board:GmEncounter, profile:GmLighting['profile'], ambient:GmLighting['ambient']='dim') {
  board.lighting={profile,ambient,level:ambient==='lit'?'soft':'atmospheric',
    windows:profile==='tavern'||profile==='temple'?'on':'off'}
  for(const t of board.tokens) {
    const source=(color:string,squares:number,on=true)=>{
      t.lights=[{id:'fixture',color,squares,on,appearance:'none'}]
    }
    switch(t.scenery) {
      case 'lighthouse': case 'beacon': source('#ffca70',6,false); break
      case 'streetlamp': case 'pierLamp': source('#ffbe69',4); break
      case 'boiler': source('#ff8844',3); break
      case 'yule': source('#ffdc78',3); break
      case 'crystal': source('#69f7c3',5,ambient!=='dark'); break
      case 'amethyst': source('#ff6278',5,ambient!=='dark'); break
    }
  }
}

function platform(board:GmEncounter,material:GmReliefCell['material'],x:number,y:number,w:number,h:number,
  level=0,rim:GmReliefCell['rim']='climb') {
  const cells=board.relief??=[]
  const added=gmFootprintCells({x,y,width:w,height:h}).map((at):GmReliefCell=>({
    ...at,material,level,rim,walkable:true,...(!level&&{trim:'rise'}),
  }))
  cells.push(...added)
  return added
}

// The content of a container stays private and moves with it. Unusual traps
// use the adventure's trigger in the GM notes, never a random core trap roll.
function find(board:GmEncounter,scenery:GmSceneryId,title:string,notes:string,kind:'item'|'treasure'='item') {
  const host=board.tokens.find(t=>t.scenery===scenery&&!board.discoveries?.some(d=>d.host===t.id))
  if(!host) throw Error(board.name+' — '+scenery)
  const list=board.discoveries??=[]
  list.push({id:list.length+1,host:host.id,x:host.x,y:host.y,width:host.width??1,height:host.height??1,
    title,notes,kind,state:'hidden'})
}

function descent(board:GmEncounter) {
  // One turn of the spiral, seen as a cutaway around the central grate.
  // The inside and outside rims can be climbed. Only the joins are ramps.
  const turn=(x:number,y:number,w:number,h:number,z:number,edge?:'west'|'south'|'east'|'north')=>{
    for (const cell of platform(board,'stone',x,y,w,h,z)) {
      if(edge && (edge==='west'?cell.x===x:edge==='east'?cell.x===x+w-1:edge==='south'?cell.y===y+h-1:cell.y===y))
        cell.edges={[edge]:'ramp'}
    }
  }
  turn(7,2,5,2,3,'west')
  turn(3,2,4,2,2,'south')
  turn(3,4,2,6,1,'south')
  turn(3,10,3,2,0)
  turn(4,12,10,2,0,'east')
  turn(14,9,2,5,-1,'north')
  turn(14,3,2,6,-2)
  board.notes+=' A volta começa ao norte. Siga a rampa pela esquerda, contorne a grade pelo sul e desça até os degraus a nordeste para 17. A planta comprime a profundidade. Com a grade livre de escuridão, reative os cristais junto à piscina.'
}

export function finishWinterMaps(table:GmTable) {
  const [island,town,ship]=table.sessions.map(s=>s.encounters)
  const [bay,sink,bells,tower,lens,cabin,shop,pantry,drain,engine,source,beds,lab,toys,hangar,boilers,spiral,...halls]=island
  const [market,docks,boat,camp,cave,inn,sailor,church,port]=town
  const [party,deck,below,hold]=ship
  for(const b of [bay,sink,tower,docks,boat,port]) {
    light(b,'snow',b===sink||b===boat?'lit':'dim')
    b.weather={fog:true}
  }
  for(const b of [market,camp]) {
    light(b,'snow')
    b.weather={snow:true}
  }
  for(const b of [inn,sailor,party]) light(b,'tavern')
  light(church,'temple')
  for(const b of [bells,lens,cabin,shop,pantry,engine,boilers,deck,below]) light(b,'station')
  for(const b of [cave,drain,hangar,...halls]) light(b,'cavern')
  light(spiral,'cavern','dark')
  light(hold,'cavern')

  platform(bells,'timber',4,2,8,2)
  platform(tower,'stone',8,3,4,2,1).filter(c=>c.y===4&&(c.x===9||c.x===10))
    .forEach(c=>c.edges={south:'stairs'})
  platform(lens,'stone',6,4,4,2)
  platform(cabin,'timber',7,2,4,2)
  // Keep the surroundings underground even when the floor is flooded.
  for(const b of [source,beds,lab,toys]) {
    light(b,'cavern')
    for(const t of b.tokens.filter(t=>t.surface==='planks'))
      platform(b,'timber',t.x,t.y,t.width??1,t.height??1)
  }
  platform(toys,'stone',2,1,2,2,1).filter(c=>c.y===2).forEach(c=>c.edges={south:'stairs'})
  for(const c of platform(hangar,'rock',8,3,8,4,3,'blocked')) {
    if(c.y===6&&(c.x===9||c.x===14)) c.edges={south:'ladder'}
  }
  descent(spiral)
  for(const b of halls) {
    platform(b,'timber',19,2,11,4)
    platform(b,'rock',10,0,2,2,1,'blocked').filter(c=>c.y===1).forEach(c=>c.edges={south:'ramp'})
  }
  for(const y of [4,7,10]) platform(port,'timber',4,y,8,1)
  for(const y of [13,17]) platform(port,'bridge',8,y,4,1)
  platform(party,'timber',4,3,6,3)
  platform(deck,'timber',4,18,8,2)
  platform(below,'timber',6,17,3,2)

  bells.notes+=' Abrir a porta sul de dia deixa os quatro duendes Cegos (Cd4).'
  drain.notes+=' Enquanto o vertedouro estiver aberto, o jato causa d8 de dano sobre a grade. As sombras impedem ver 16.'
  toys.notes+=' Os três primeiros degraus acionam o aríete. Quem estiver na trajetória sofre 9 (2d8) de dano e fica Caído. Barulho alerta 11.'
  hangar.notes+=' As duas escadas permitem atingir o patamar a 6 m. Com o autômato parado ou imobilizado, abra a escotilha para o resgate.'
  boilers.notes+=' Os Sacos do Malcriado em 16 retiram a escuridão da grade quando o vertedouro fecha. A alavanca não drena as oficinas.'
  find(tower,'openTrunk','Presente aberto junto ao mago','Pergaminho de Confusão, esfera de 6 m (20 pés).')
  find(cabin,'crate','Ferramentas da cabine','Quatro martelos e uma caixa de pregos.')
  find(cabin,'barrel','Biscoitos','Um barril de biscoitos.')
  find(cabin,'chair','Inscrição no encosto','TITIO na cadeira da frente. CRIANÇA em todas as outras.')
  find(shop,'cabinet','Joias na cômoda','Anel de ouro (5 ouros) e medalhão de prata (1 ouro).','treasure')
  find(shop,'belfry','Sino de prata de Delfim','Vale 300 ouros. Pesa dezenas a centenas de quilos. A igreja oferece 30 ouros pela devolução.','treasure')
  find(shop,'candySack','Doces derramados','Nove latas de doces. Consulte a tabela da aventura.')
  find(pantry,'pantry','Provisões','Rações para sete dias, talheres, vinho fino e panela de ferro.')
  find(pantry,'barrel','Suprimentos de viagem','Barril de sal, lanterna com tampa e frasco de óleo.')
  find(drain,'flotsam','Destroços do naufrágio','30 ouros, 256 pratas, 975 cobres, duas lanças e armadura de couro.','treasure')
  find(engine,'valve','Placa da bomba','SECAR OFICINAS ANTES DE VARRER. Espere uma Cena após mudar a posição da alavanca.')
  find(source,'fountain','Presentes para o Titio','Cinco safiras de 3 ouros e um colar de 8 ouros. Reduzir o peso libera quatro Bengalas-Chocantes, inclusive após a drenagem. Revele as quatro peças.','treasure')
  find(source,'fountain','Vasos das estátuas','Relíquia — Vaso de Água Inesgotável. A bomba desvia a vazão.')
  find(beds,'letters','Cartas de Natal','Pedidos de gorros secos, de um gorro maior que o do Glub e de biscoitos reprovados na inspeção.')
  find(lab,'confection','Livro e projetos','Animar objetos e projeto de autômato de gengibre. Há um assento infantil dentro da carcaça.')
  find(lab,'pantry','Oito frascos','Role d6 por frasco na tabela da área 12. Com 4, adicione uma Geleia de Natal.')
  find(lab,'mantle','Traje no suporte','É feito de carne. Ao toque, grita e morre.')
  find(toys,'toyBench','Armas de treino','Cinco lanças e quatro redes de captura.')
  find(hangar,'ledger','Plano de voo','O trenó segue Rodolpho. A legenda diz “Resolver problema da aterrissagem depois do Natal.”')
  find(party,'chest','Tesouro de 17A','Malho +1, armadura leve +1, arco curto +1, tarô, bússola, 75 ouros, 500 pratas, quatro barriletes de vinho fino, oito safiras de 3 ouros e um diamante de 30 ouros.','treasure')
  find(hold,'chest','Isca para Rodolpho','O tesouro permanece submerso. O inventário de 17A é separado.','treasure')
}
