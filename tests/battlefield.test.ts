import { projectedArea } from '../apps/web/src/battlefield/area'
import { sampleRoute } from '../apps/web/src/battlefield/motion'
import { describe, expect, it } from 'vitest'
import { project, unproject, zoomAt } from '../apps/web/src/battlefield/projection'
import { gmCellAt } from '@vagabond/domain/gm-grid'

describe('battlefield camera',()=>{
  for(const zoom of [.5,.65,1,1.5,2.5]) it('preserves the tactical cell at '+zoom,()=>{
    const initial={left:-102.5,top:79.375,cell:53,pitch:.58}
    const anchor={x:7.25,y:9.75}
    const pointer=project(initial,anchor)
    const result=zoomAt(initial,pointer,initial.cell*zoom)
    expect(gmCellAt(unproject(result,pointer),false)).toEqual({x:7,y:9})
    expect(project(result,anchor).x).toBeCloseTo(pointer.x)
    expect(project(result,anchor).y).toBeCloseTo(pointer.y)
  })
})

it('follows validated corners and projected height without cutting across a wall',()=>{
  const steps=[
    {x:-1,y:-.58,row:2,time:0,depth:0,lip:0,offset:0},
    {x:0,y:-.58,row:2,time:135,depth:0,lip:0,offset:.5},
    {x:0,y:0,row:3,time:270,depth:.17,lip:0,offset:1},
  ]
  expect(sampleRoute(steps,.25)).toMatchObject({x:-.5,y:-.58,direction:1})
  expect(sampleRoute(steps,.75)).toMatchObject({x:0,y:-.29,depth:-.085,row:2.5})
  expect(sampleRoute(steps,1)).toMatchObject({x:0,y:0,depth:0})
})

it('projects directional templates from the elevated edge of the origin cell',()=>{
  const area={tool:'cone' as const,origin:{x:1,y:3},steps:2,widthSteps:1,heightSteps:1}
  const ground={pitch:.58,shift:()=>.5}
  expect(projectedArea(area,ground)).toBeUndefined()
  const shape=projectedArea({...area,end:{x:5,y:3}},ground)
  expect(shape?.points?.slice(0,2)).toEqual([2,3*.58])
  expect(projectedArea({...area,tool:'sphere'},ground)).toMatchObject({x:1.5,y:3*.58,round:true})
})
