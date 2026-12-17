import { describe, expect, it } from 'vitest'
import { gmEnvironments, gmLayoutDimensions, buildGmGeometry } from '@vagabond/domain/gm-encounter-layout'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { environmentRecipes } from '@vagabond/domain/gm-environment-recipes'
import { composeEnvironment } from '@vagabond/domain/gm-environment-builder'
import { distantScenery } from '../apps/web/src/sheet/GmSurroundings'

describe('public approaches', () => {
  it.each(['village', 'snowStreet', 'emberMarket', 'richDistrict'] as const)('leaves room for customers in %s', id => {
    const recipe = environmentRecipes[id]
    for (const extra of [0,5,12]) for (const seed of [32,7,19,49,81,106,13,42,64,97]) {
      const w = recipe.min[0] + extra, h = recipe.min[1] + Math.floor(extra*.72)
      const {tokens,tiles} = composeEnvironment(recipe,w,h,seed,44,3)
      const open = (x:number,y:number) => x>=0 && x<w && y>=0 && y<h && tiles[y*w+x].terrain!=='wall'
      const approach = (t:typeof tokens[number]) => gmFootprintCells(t)
        .filter(p=>p.y===t.y+(t.height??1)-1).some(p=>open(p.x,p.y+1))
      for (const t of tokens) {
        const name = t.scenery
        if (!name) continue
        if (['townhouse','bakery','lodge','warehouse','snow-stall','stall','fruitCart'].includes(name))
          expect(approach(t),id+' '+seed+' '+name).toBe(true)
        if (name==='cottage') expect(open(t.x+1,t.y+2)).toBe(true)
        if (name==='well'||name==='fountain'||name==='riverFont'||name==='cart') {
          const x=t.x, y=t.y
          expect([open(x-1,y),open(x+2,y),open(x,y-1),open(x+1,y-1),open(x,y+1),open(x+1,y+1)].filter(Boolean).length).toBeGreaterThanOrEqual(2)
        }
      }
    }
  })

  it('continues blocks outside the street without closing either road',()=>{
    for (const seed of [32,81,49]) {
      const {tokens} = composeEnvironment(environmentRecipes.snowStreet,22,17,seed,44,3)
      const props = {columns:22,rows:17,pitch:.58,kind:'snow',surface:'frost',tokens} as const
      const plates = distantScenery(props)
      expect(plates.some(p=>['warehouse','bakery','lodge'].includes(p.id))).toBe(true)
      expect(plates).toEqual(distantScenery({...props,tokens:tokens.map(t=>({...t,id:t.id+700}))}))
      const street = tokens.filter(t => t.surface === 'cobblestone').flatMap(t => gmFootprintCells(t))
      const exits = street.filter(({x,y}) => x === 0 || y === 0 || x === 21 || y === 16)
      expect(exits.length).toBeGreaterThan(0)
      for (const p of plates) {
        expect(p.x+p.width<=0 || p.y+p.height<=0 || p.x>=22 || p.y>=17).toBe(true)
        const obstructed = exits.some(({x,y}) =>
          (x === 0 && p.x < 0 || x === 21 && p.x >= 22) && y < p.y+p.height && y+1 > p.y ||
          (y === 0 && p.y < 0 || y === 16 && p.y >= 17) && x < p.x+p.width && x+1 > p.x)
        expect(obstructed, p.id).toBe(false)
      }
    }
  })

  it('keeps openings passable and terrain footprints separate across the catalog',()=>{
    for (const environment of gmEnvironments) for (const seed of [32,49,81]){
      const controls={environment}
      const size=gmLayoutDimensions(controls,15,10,7,seed)
      const {tokens,tiles}=buildGmGeometry(size,size.shape,controls,seed,seed+7,seed+1,2)
      const occupied = new Set<number>()
      for (const t of tokens) for (const {x,y} of gmFootprintCells(t)){
        const key=y*size.columns+x
        // A flooded entrance shares water with the adjoining chamber.
        if (t.mapRole==='opening') {
          expect(tiles[key].terrain,environment+' '+seed).not.toBe('wall')
          if (tiles[key].terrain==='water') continue
        }
        if(occupied.has(key))throw Error(environment+' '+seed+' overlaps at '+x+','+y)
        occupied.add(key)
      }
    }
  })
})
