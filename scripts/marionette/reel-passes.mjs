export const fps=24

// Both recording and playback checks use the same timeline.
export function reelPasses(family) {
  const passes=[['sequence',7.5,false,false],['sequence',7.5,true,false]]
  if(family==='vest'||family==='outfits'){
    for(const east of [false,true])for(const action of ['punch','reach','shield','axe','spear','staff','cast']){
      passes.push([action,2.5,east,false])
    }
  }
  if(family==='human'){
    for(const east of [false,true])for(const action of ['punch','shield','axe','staff','bow'])passes.push([action,2.5,east,false])
  }
  if(family==='changeling'){
    for(const east of [false,true])for(const action of ['crouch','bow'])passes.push([action,2.5,east,false])
    for(const east of [false,true])for(const action of ['shield','staff'])passes.push([action,2.5,east,false])
  }
  if(family==='grimalkin')passes.push(['crouch',2,false,false],['turn',4,false,false],['crouch',2,true,false],['bow',3,false,false],['bow',3,true,false])
  if(family==='flame-kindled' || family==='draken' || family==='fiend'){
    passes.push(['turn',4,false,false])
    for(const east of [false,true])for(const action of ['staff','bow'])passes.push([action,2.5,east,false])
  }
  if(family==='ratman')for(const east of [false,true])for(const action of ['crouch','staff','bow'])passes.push([action,2.5,east,false])
  if(family==='lepus')passes.push(['staff',2,false,false],['turn',4,false,false],['staff',2,true,false])
  if(family==='golem')passes.push(['punch',2,false,false],['axe',2,false,false],['turn',5.5,false,false],['punch',2,true,false],['axe',2,true,false])
  if(family==='kobold')passes.push(['bow',3,false,false],['bow',3,true,false])
  if(family==='acid-kindled' || family==='water-kindled'){
    for(const east of [false,true])for(const action of ['crouch','stop','bow','staff'])passes.push([action,action==='crouch'?3:2.5,east,false])
    passes.push(['turn',5.5,true,false])
  }
  if(family==='spark-kindled'){
    for(const east of [false,true])for(const action of ['punch','cast','staff','bow'])passes.push([action,2.5,east,false])
    passes.push(['turn',5.5,false,false])
  }
  if(family==='frost-kindled'){
    for(const east of [false,true])for(const action of ['stop','shield','staff','bow'])passes.push([action,action==='stop'?1.5:2.5,east,false])
    passes.push(['turn',5.5,true,false])
  }
  if(family==='air-kindled'){
    for(const east of [false,true])for(const action of ['flight','staff','bow'])passes.push([action,3,east,false])
    passes.push(['turn',8,true,false])
  }
  if(family==='harpy')passes.push(['flight',3,false,false],['flight',3,true,false])
  return family ? passes : [
    ['sword',2.5,false,false],['sword',2.5,true,true],['walk',1,false,false],
    ['stop',1,false,false],['turn',5.5,false,false],['reach',1.5,true,false],
    ['axe',2,false,false],['spear',1.5,true,false],['bow',2,false,false],
    ['staff',1.5,true,false],['flight',3,false,false],['crouch',1.5,false,false],
    ['punch',1.5,false,false],['brawl',1.5,true,true],['axe',2,true,false,true],
  ]
}
