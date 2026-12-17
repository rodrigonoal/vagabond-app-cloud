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
