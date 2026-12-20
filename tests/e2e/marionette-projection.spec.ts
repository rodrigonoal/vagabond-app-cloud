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
    // Test-only overlay in screen space. Read the actual projected portrait
    // rectangle in each window without sending anything over the public channel.
    const metrics=await grid.evaluate(async (board,id)=>{
      const load=(path:string)=>import(path)
      const {actorBounds}=await load('/src/battlefield/scene.ts')
      const {portraitHeight,headroom}=await load('/src/art/pixels.ts')
      const {PoseStage}=await load('/src/marionette/pose-stage.ts')
      const {profiles}=await load('/src/marionette/proportions.ts')
      const {Puppet}=await load('/src/marionette/puppet.ts')
      const {skeleton}=await load('/src/marionette/body.ts')
      const {sampleBody}=await load('/src/marionette/solve.ts')
      const box=actorBounds.get(board)?.get(id)
      if(!box) throw Error('Missing local projection')
      const rect=board.getBoundingClientRect()
      const cell=rect.width/15
      const scale=box.height*cell/portraitHeight
      const ground=cell*box.y+(headroom+92)*scale
      const center=cell*(box.x+box.width/2)
      const w=Math.round(rect.width), h=Math.ceil(ground)+44
      const canvas=document.createElement('canvas')
      const stage=new PoseStage(canvas)
      stage.resize(w,h)
      stage.begin()
      let drift=0
      for(const [index,name] of profiles.entries()) {
        const puppet=new Puppet(skeleton(name))
        const x=center+cell*(1.55+index*1.72)-w/2
        const pose=sampleBody(puppet.definition,{action:'rest',phase:0})
        const p=stage.draw({puppet,pose,x,east:false},scale,'solid',false,0,1)
        drift=Math.max(drift,Math.abs(p.rightSole.y-44),Math.abs(p.leftSole.y-44),
          Math.abs(p.crown.y-44-puppet.definition.height*scale))
      }
      stage.finish()
      const img=new Image()
      img.src=canvas.toDataURL()
      await img.decode()
      stage.destroy()
      Object.assign(img.style,{position:'fixed',top:(rect.top+ground+44-h)+'px',left:rect.left+'px',
        width:w+'px',height:h+'px',pointerEvents:'none',zIndex:'99999'})
      document.body.appendChild(img)
      return {cell,scale,ground,center,drift,profiles,viewport:[innerWidth,innerHeight]}
    },token.id)
    console.log(role,JSON.stringify(metrics))
    expect(metrics.profiles).toHaveLength(7)
    expect(metrics.drift).toBeLessThan(1e-6)
    expect(metrics.scale*96/metrics.cell).toBeCloseTo(1.17,5)
    await grid.screenshot({path:info.outputPath(role+'-scale.png')})
  }
  await player.close()
})
