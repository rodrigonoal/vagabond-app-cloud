import { test,expect,type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { readCharacterBackup } from '../../packages/domain/src/backup'
import { downloadCharacter,openSheetFiles } from './export'
import { advancedPlayClass } from '../fixtures/class-play'

test('posing room shares the illustrated vest between the local sheet and portrait editor',async ({page,browser},info)=>{
  test.setTimeout(90000)
  const errors:string[]=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.setViewportSize({width:1400,height:940})
  await page.addInitScript(choices=>{
    if(!localStorage.getItem('vagabond-character-draft'))
      localStorage.setItem('vagabond-character-draft',JSON.stringify({version:2,choices}))
  },{...advancedPlayClass('wizard',1),name:'Vera',ancestry:'human',gender:'masculine',resistance:'',
    potential:'luck',ancestryTraining:'detect',perks:{initial:{id:'new-training',variant:'medicine'},ancestry:{id:'pack-mule'}},
    purchases:[],weapons:[],heldLights:{},appearance:{
      skin:'sand',hair:'bare',dye:'copper',eyes:'teal',beard:'none',detail:'plain',outfit:'vest',fabric:'teal',trimColor:'jade',
    }})
  await page.addInitScript(()=>{
    const contexts=new Set<HTMLCanvasElement>()
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=new Proxy(get,{
      apply(target,receiver,args){
        const result=Reflect.apply(target,receiver,args)
        if(args[0]==='webgl2' && result)contexts.add(receiver)
        return result
      },
    })
    Object.defineProperty(window,'portraitContexts',{get:()=>contexts.size})
  })
  const sheet=page.locator('.character-portrait-display canvas[data-miniature]').first()
  const preview=page.locator('.look-stage canvas[data-miniature]')
  const raster=(canvas:Locator,mirror=false)=>canvas.evaluate((source:HTMLCanvasElement,mirror)=>{
    const dest=document.createElement('canvas')
    dest.width=source.width
    dest.height=source.height
    const ctx=dest.getContext('2d')!
    if(mirror)ctx.setTransform(-1,0,0,1,dest.width,0)
    ctx.drawImage(source,0,0)
    return dest.toDataURL()
  },mirror)
  const open=async ()=>{
    await page.locator('.character-portrait-button').click()
    await page.getByRole('button',{name:'Editar miniatura'}).click()
    await expect(preview).toHaveAttribute('data-marionette','human-vest')
  }
  const route='/mesa-local/ficha?vest'
  await page.goto(route)
  await expect(sheet).toHaveAttribute('data-marionette','human-vest',{timeout:20000})
  const original=await raster(sheet)
  expect(await sheet.evaluate(async (source:HTMLCanvasElement)=>{
    const mini='/src/art/miniature.ts',brush='/src/art/pixels.ts',wardrobe='/src/marionette/human-vest.ts'
    const {miniature}=await import(mini)
    const {pixels}=await import(brush)
    const {vestReference}=await import(wardrobe)
    const approved=document.createElement('canvas')
    approved.width=96
    approved.height=120
    const ctx=approved.getContext('2d')!
    const b=pixels(ctx)
    miniature(b,{ancestry:'human',gender:'masculine',appearance:vestReference})
    b.finish()
    const rendered=source.getContext('2d')!.getImageData(0,0,96,120).data
    const head=ctx.getImageData(0,0,96,71).data
    const rows=[]
    for(let i=3;i<rendered.length;i+=4)if(rendered[i]>0)rows.push(Math.floor(i/384))
    return [Math.min(...rows),Math.max(...rows),head.every((v,i)=>v===rendered[i])]
  })).toEqual([29,115,true])
  await sheet.screenshot({path:info.outputPath('sheet-vest.png')})
  await open()
  expect(await raster(preview)).toBe(original)
  await expect(preview).toHaveCSS('image-rendering','pixelated')
  await preview.screenshot({path:info.outputPath('editor-vest-west.png')})
  const flip=page.getByRole('button',{name:'Inverter prévia'})
  await flip.click()
  await expect.poll(()=>raster(preview,true)).toBe(original)
  await preview.screenshot({path:info.outputPath('editor-vest-east.png')})
  await flip.click()
  await expect.poll(()=>raster(preview)).toBe(original)
  await page.setViewportSize({width:390,height:850})
  await expect(preview).toBeInViewport({ratio:1})
  await preview.screenshot({path:info.outputPath('editor-vest-phone.png')})
  // While the modal is open the background play board defers its layout
  // change until dismissal. Measure the editor itself on this transition.
  expect(await page.locator('.look-editor').evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true)
  expect(await raster(preview)).toBe(original)
  await page.setViewportSize({width:1400,height:940})
  const editor=page.locator('.look-editor')
  await editor.getByRole('tab',{name:'Roupa',exact:true}).click()
  const fabric=editor.locator('[data-field="fabric"]')
  await fabric.getByTitle('Pérola',{exact:true}).click()
  await expect(preview).toHaveAttribute('data-marionette','human-vest')
  const changed=await raster(preview)
  expect(changed).not.toBe(original)
  const outfits=editor.locator('[data-field="outfit"]')
  const looks=new Set([original,changed])
  for(const [id,title] of [['court','Gala'],['heavy-armor','Armadura pesada']]){
    await outfits.getByTitle(title,{exact:true}).click()
    await expect(preview).toHaveAttribute('data-marionette','human-'+id)
    const native=await raster(preview)
    expect(looks.has(native)).toBe(false)
    looks.add(native)
    // Gold fasteners must remain visible through the chin and hem overlap.
    const hardware=await preview.evaluate((source:HTMLCanvasElement)=>{
      const ctx=source.getContext('2d')!
      const {data}=ctx.getImageData(36,71,24,29)
      const rows=new Set<number>()
      for(let i=0;i<data.length;i+=4){
        const rgb=(data[i]<<16)+(data[i+1]<<8)+data[i+2]
        if(rgb===0xf99c2d || rgb===0xffd460)rows.add(Math.floor(i/96))
      }
      return [...rows].filter(row=>!rows.has(row-1)).length
    })
    expect(hardware).toBe(id==='court'?2:1)
    await preview.screenshot({path:info.outputPath('editor-'+id+'-west.png')})
    await flip.click()
    await expect.poll(()=>raster(preview,true)).toBe(native)
    await preview.screenshot({path:info.outputPath('editor-'+id+'-east.png')})
    await flip.click()
    await expect.poll(()=>raster(preview)).toBe(native)
  }
  await outfits.getByTitle('Armadura leve',{exact:true}).click()
  await expect(preview).not.toHaveAttribute('data-marionette','human-vest')
  await expect(preview).toHaveCSS('image-rendering','auto')
  await outfits.getByTitle('Colete',{exact:true}).click()
  await expect(preview).toHaveAttribute('data-marionette','human-vest')
  expect(await raster(preview)).toBe(changed)
  await page.getByRole('button',{name:'Salvar retrato'}).click()
  await expect(editor).toHaveCount(0)
  await expect.poll(()=>raster(sheet)).toBe(changed)
  expect(await page.evaluate(()=>Reflect.get(window,'portraitContexts'))).toBe(1)
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.appearance.fabric)).toBe('pearl')
  const downloaded=await downloadCharacter(page)
  const json=await readFile(await downloaded.path())
  const backup=readCharacterBackup(json.toString('utf8'))
  if(!('backup' in backup))throw Error(JSON.stringify(backup))
  expect(backup.backup.state).toMatchObject({
    ancestry:'human',gender:'masculine',appearance:{fabric:'pearl',outfit:'vest',hair:'bare'},
  })
  await page.reload()
  await expect(sheet).toHaveAttribute('data-marionette','human-vest',{timeout:20000})
  expect(await raster(sheet)).toBe(changed)
  await page.setViewportSize({width:390,height:850})
  await expect(page.locator('.play-board')).toHaveAttribute('data-layout','mobile')
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
  await open()
  expect(await raster(preview)).toBe(changed)
  await expect(preview).toBeInViewport({ratio:1})
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
  const shuffle=page.getByRole('button',{name:'Sortear'})
  await shuffle.evaluate((button:HTMLButtonElement)=>{
    const random=Math.random
    try {Math.random=()=>.375;button.click()}
    finally {Math.random=random}
  })
  await expect.poll(()=>raster(preview)).not.toBe(changed)
  await page.keyboard.press('Escape')
  await expect(editor).toHaveCount(0)
  await expect.poll(()=>raster(sheet)).toBe(changed)
  await page.setViewportSize({width:1400,height:940})
  await page.goto('/mesa-local/ficha')
  await expect(sheet).toBeVisible()
  await expect(sheet).not.toHaveAttribute('data-marionette','human-vest')
  expect(await raster(sheet)).not.toBe(changed)
  const fresh=await browser.newPage()
  fresh.on('pageerror',err=>errors.push(err.message))
  await fresh.goto(new URL(route,page.url()).href)
  await openSheetFiles(fresh)
  await fresh.getByRole('button',{name:'Importar ficha',exact:true}).click()
  const dialog=fresh.getByRole('dialog',{name:'Importar Ficha'})
  await dialog.getByLabel('Arquivo JSON da ficha').setInputFiles({name:'vera.json',mimeType:'application/json',buffer:json})
  await dialog.getByRole('button',{name:'Confirmar importação'}).click()
  const restored=fresh.locator('.character-portrait-display canvas[data-miniature]').first()
  await expect(restored).toHaveAttribute('data-marionette','human-vest')
  expect(await raster(restored)).toBe(changed)
  await fresh.close()
  expect(errors).toEqual([])
})
