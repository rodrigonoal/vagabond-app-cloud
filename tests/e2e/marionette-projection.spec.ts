import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'

test('posing room compares the seven profiles at the measured GM and presentation scales',async ({page},info)=>{
  test.setTimeout(120000)
  const { table,hero,encounter }=battleFixture()
  hero.combat!.sprite = { ancestry:'human',gender:'masculine',appearance:{
    trimColor:'jade',skin:'sand',hair:'bare',dye:'copper',eyes:'teal',beard:'none',detail:'plain',outfit:'vest',fabric:'teal',
  }}
  table.heroes=[hero]
  const token=encounter.tokens[0]
  Object.assign(token,{x:1,y:3,facing:'west',publication:{visible:true}})
  Object.assign(encounter,{tokens:[token],heroIds:[hero.id],enemies:[],columns:15,rows:8})
  delete encounter.lighting
  await page.setViewportSize({width:1680,height:1080})
  await page.addInitScript(([key,data])=>{
    localStorage.setItem(key,data)
    localStorage.setItem('vagabond-gm-presentation-settings',JSON.stringify({idleAnimations:false}))
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=3d')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await player.setViewportSize({width:1320,height:900})
  for (const view of [page,player]) {
    const grid=view.locator('.gm-grid')
    await expect(grid.locator('canvas[data-engine=three3d][data-battlefield=ready]')).toHaveAttribute('data-actor-ids',String(token.id))
    await view.evaluate(async()=>document.fonts.ready)
    const role=view===page?'gm':'player'
    const stage=grid.locator('canvas[data-engine=three3d][data-battlefield=ready]')
    const read=()=>stage.evaluate(node=>Reflect.get(node,'marionetteProjection'))
    expect(await read()).toBeUndefined()
    const other=view===page?player:page
    const command=(detail:object|null)=>grid.evaluate((board,data)=>{
      board.dispatchEvent(new CustomEvent('marionette-study',{detail:data}))
    },detail)
    const snapshot=async (name:string)=>{
      const baseFrame=await grid.screenshot()
      await command({token:token.id})
      await expect.poll(async()=> (await read())?.action).toBe('rest')
      const metrics=await grid.evaluate(async (board,id)=>{
        const src='/src/battlefield/scene.ts'
        const {actorBounds}=await import(src)
        const box=actorBounds.get(board)?.get(id)
        if (!box) throw Error('Missing local projection')
        const cell=board.getBoundingClientRect().width/15
        return {cell,scale:box.height/120,base:box.y+box.height*116/120}
      },token.id)
      const {scale,base,samples,pitch}=await read()
      expect(samples).toHaveLength(7)
      const otherStage=other.locator('canvas[data-engine=three3d][data-battlefield=ready]')
      await expect(otherStage).toHaveCount(1)
      expect(await otherStage.evaluate(node=>Reflect.get(node,'marionetteProjection'))).toBeUndefined()
      expect(scale).toBeCloseTo(metrics.scale,6)
      expect(scale*96).toBeCloseTo(1.17,5)
      expect(pitch).toBeLessThan(1)
      for(const entry of samples) {
        expect(entry.vertices).toBeGreaterThan(500)
        expect(entry.shadows).toBe(true)
        expect(entry.sole[1]).toBeCloseTo(metrics.base,6)
        expect(entry.crown[1]).toBeCloseTo(base-entry.height*scale,6)
        expect(Math.abs(entry.crown[2])).toBeLessThan(1)
      }
      console.log(role,name,'pitch',pitch,'px per cell',metrics.cell,'px per native pixel',scale*metrics.cell)
      const rest=await grid.screenshot({path:info.outputPath(role+'-'+name+'.png')})
      expect(rest.equals(baseFrame)).toBe(false)
      for(const east of [false,true]) {
        await command({token:token.id,action:'bow',phase:.61,east})
        await expect.poll(async()=>{
          const data=await read()
          return data?.phase===.61 && data.east===east
        }).toBe(true)
        const hand=(await read()).samples[0].hand
        expect(Math.sign(hand[0]-samples[0].crown[0])).toBe(east?1:-1)
        const frame=await grid.screenshot({path:info.outputPath(role+'-'+name+(east?'-east':'-west')+'.png')})
        expect(frame.equals(rest)).toBe(false)
      }
      for (const east of [false,true]) {
        const sample=async (phase:number)=>{
          await command({token:token.id,action:'sequence',phase,east})
          await expect.poll(async()=> (await read())?.phase).toBe(phase)
          return (await read()).samples
        }
        // West and east both start on the right foot. Confirm the world
        // contact, not just the foot position in actor-local coordinates.
        const start=await sample(.15), end=await sample(.2)
        for(let i=0;i<samples.length;i++){
          expect(start[i].sole[0]).toBeCloseTo(end[i].sole[0],6)
          expect(start[i].sole[1]).toBeCloseTo(end[i].sole[1],6)
          expect(Math.sign(end[i].crown[0]-start[i].crown[0])).toBe(east?1:-1)
        }
      }
      await command({token:token.id,action:'sequence',phase:.76})
      await expect.poll(async()=> (await read())?.phase).toBe(.76)
      const attack=await grid.screenshot({path:info.outputPath(role+'-sequence.png')})
      expect(attack.equals(rest)).toBe(false)
      for(const east of [false,true]) {
        await command({token:token.id,cast:true,east})
        await expect.poll(async()=> (await read())?.cast && (await read())?.action==='rest').toBe(true)
        const cast=await read()
        expect(cast.samples.map((s:{name:string})=>s.name)).toEqual([
          'standard','elf/feminine','orc/masculine','dwarf/masculine','harpy/feminine','centaur/masculine',
        ])
        for(const entry of cast.samples){
          expect(entry.crown[1]).toBeCloseTo(base-entry.height*scale,6)
          expect(entry.contacts).toHaveLength(entry.graph==='centaur'?4:2)
          // The elf's far sole rests two source pixels above the near one.
          for(const [i,[,y]] of entry.contacts.entries()){
            const lift=entry.name==='elf/feminine' && i===1?2:0
            expect(y).toBeCloseTo(base-lift*scale,6)
          }
        }
        await command({token:token.id,cast:true,east,action:'sequence',phase:.76})
        await expect.poll(async()=> (await read())?.phase).toBe(.76)
        const swing=await read()
        expect(swing.east).toBe(east)
        expect(swing.samples).toHaveLength(6)
        const horse=swing.samples.at(-1)
        for(const [index,[x,y]] of horse.contacts.entries()){
          const atRest=cast.samples.at(-1).contacts[index]
          expect(x).toBeCloseTo(atRest[0],6)
          expect(y).toBeCloseTo(atRest[1],6)
        }
        expect(await otherStage.evaluate(node=>Reflect.get(node,'marionetteProjection'))).toBeUndefined()
        await grid.screenshot({path:info.outputPath(role+'-cast-'+(east?'east':'west')+'.png')})
      }
      for(const east of [false,true]){
        await command({token:token.id,vest:true,east})
        await expect.poll(async()=>{const v=await read();return v?.vest && v.east===east && v.action==='rest'}).toBe(true)
        const vest=await read()
        expect(vest.samples).toHaveLength(1)
        const actor=vest.samples[0]
        expect(actor.name).toBe('human/masculine')
        expect(actor.vertices).toEqual(13*6)
        expect(actor.crown[1]).toBeCloseTo(base-87*scale,6)
        for(const [,y] of actor.contacts)expect(y).toBeCloseTo(base,6)
        expect(actor.shadows).toBe(true)
        const facing=east?'east':'west'
        const neutral=await grid.screenshot({path:info.outputPath(role+'-vest-'+facing+'.png')})
        expect(neutral.equals(baseFrame)).toBe(false)
        // Compare registered skin, trim and cloth on the same board under the
        // actual scene lights. Avoid thresholding against a fixed GPU color.
        const pigments=await view.evaluate(async ({png,center,base,scale,cell})=>{
          const image=new Image()
          image.src='data:image/png;base64,'+png
          await image.decode()
          const canvas=document.createElement('canvas')
          canvas.width=image.width
          canvas.height=image.height
          const ctx=canvas.getContext('2d',{willReadFrequently:true})!
          ctx.drawImage(image,0,0)
          return [center,center+2].map(x=>{
            const mode=(top:number,bottom:number,accept:(r:number,g:number,b:number)=>boolean)=>{
              const {data}=ctx.getImageData(Math.round(x*cell)-26,Math.round((base-top*scale)*cell),52,Math.round((top-bottom)*scale*cell))
              const counts=new Map<string,number>()
              for(let i=0;i<data.length;i+=4){
                if(!accept(data[i],data[i+1],data[i+2]))continue
                const color=data.slice(i,i+3).join(',')
                counts.set(color,(counts.get(color)??0)+1)
              }
              return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]
            }
            return [
              mode(87,45,(r,g,b)=>r>130&&r>g+18&&g>b+14),
              mode(39,0,(r,g,b)=>g>r+25&&g>b+12&&g>90),
              mode(39,0,(r,g,b)=>g>r+30&&Math.abs(g-b)<6&&g>82),
            ]
          })
        },{png:neutral.toString('base64'),center:vest.center,base,scale,cell:metrics.cell})
        expect(pigments[0].every(Boolean)).toBe(true)
        expect(pigments[1]).toEqual(pigments[0])
        const frames=[neutral]
        for(const outfit of ['court','heavy-armor']){
          await command({token:token.id,vest:true,east,outfit})
          await expect.poll(async()=> (await read())?.outfit).toBe(outfit)
          const look=await read()
          expect(look.samples).toEqual(vest.samples)
          expect(look.base).toBe(vest.base)
          expect(look.scale).toBe(vest.scale)
          const frame=await grid.screenshot({path:info.outputPath(role+'-'+outfit+'-'+facing+'.png')})
          for(const prev of frames)expect(frame.equals(prev)).toBe(false)
          frames.push(frame)
        }
        await command({token:token.id,vest:true,east,action:'axe',phase:.52})
        await expect.poll(async()=> (await read())?.action).toBe('axe')
        expect((await read()).samples[0].vertices).toEqual(14*6)
        const swing=await grid.screenshot({path:info.outputPath(role+'-axe-'+facing+'.png')})
        expect(swing.equals(neutral)).toBe(false)
        expect(await otherStage.evaluate(node=>Reflect.get(node,'marionetteProjection'))).toBeUndefined()
      }
      await command({token:token.id,action:'sword',playing:true})
      await expect.poll(async()=>{
        const data=await read()
        return data?.action==='sword' && !data.cast && data.samples.length===7 && data.phase>0
      }).toBe(true)
      await command({token:token.id,action:'rest'})
      await expect.poll(async()=> (await read())?.action).toBe('rest')
      const viewport=view.viewportSize()!
      const previous=await stage.getAttribute('width')
      await view.setViewportSize({width:viewport.width-86,height:viewport.height-42})
      await expect.poll(()=>stage.getAttribute('width')).not.toBe(previous)
      await expect.poll(async()=>{
        const value=await read()
        return value?.samples?.[0]?.sole[1]
      }).toBeCloseTo(metrics.base,6)
      await view.setViewportSize(viewport)
      await command(null)
      await expect.poll(read).toBeUndefined()
      await expect(stage).toHaveAttribute('data-actor-ids',String(token.id))
    }
    await snapshot('world')
  }
  await page.getByRole('button',{name:'Tática',exact:true}).first().click()
  const grid=page.locator('.gm-grid')
  const stage=grid.locator('canvas[data-engine=three3d][data-battlefield=ready][data-board=flat]')
  await expect(stage).toHaveCount(1)
  await grid.evaluate((board,id)=>board.dispatchEvent(new CustomEvent('marionette-study',{detail:{token:id}})),token.id)
  await expect.poll(()=>stage.evaluate(node=>Reflect.get(node,'marionetteProjection')?.pitch)).toBe(1)
  const data=await stage.evaluate(node=>Reflect.get(node,'marionetteProjection'))
  expect(data.scale*96).toBeCloseTo(1.06,5)
  for(const entry of data.samples) {
    expect(entry.shadows).toBe(false)
    expect(entry.crown[1]).toBeCloseTo(data.base-entry.height*data.scale,6)
  }
  await grid.screenshot({path:info.outputPath('gm-top.png')})
  await player.close()
})
