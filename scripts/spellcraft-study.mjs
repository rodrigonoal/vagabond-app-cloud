import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { deliveryIds } from '@vagabond/domain/spell-calculator'

const [input, output, pass] = process.argv.slice(2)
const passes=['before','after','trial','review','audit','action']
if (!input || !output || !passes.includes(pass)) throw Error(`Use node --import tsx scripts/spellcraft-study.mjs <frames> <output> ${passes.join('|')}`)
const frames=JSON.parse(readFileSync(join(input,'frames.json'),'utf8'))
const spells=[...new Set(frames.map(frame=>frame.source))]
mkdirSync(output,{recursive:true})
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  const stats={}
  const faces={aura:[],imbue:[]}
  const images=[]
  for (const spell of spells) {
    const rows=frames.filter(frame=>frame.source===spell)
    if(rows.length!==deliveryIds.length || rows.some((row,index)=>row.group!==deliveryIds[index])) throw Error(`Incomplete or reordered deliveries: ${spell}`)
    const data=rows.map(({id,group})=>({group,images:['','-idle'].map(suffix=>
      'data:image/jpeg;base64,'+readFileSync(join(input,id+suffix+'.jpg')).toString('base64'))}))
    const result=await page.evaluate(async data=>{
      const row=document.createElement('canvas')
      row.width=data.length*320
      row.height=240
      const context=row.getContext('2d')
      const stats={}
      const faces={}
      const regions={aura:[422,341,36,31],imbue:[215,131,44,31]}
      for (const [index,{group,images}] of data.entries()) {
        const pair=[]
        for(const url of images){
          const image=new Image()
          image.src=url
          await image.decode()
          const scratch=document.createElement('canvas')
          scratch.width=image.width
          scratch.height=image.height
          const paint=scratch.getContext('2d')
          paint.drawImage(image,0,0)
          if(!pair.length) context.drawImage(image,index*320,0,320,240)
          pair.push(paint.getImageData(0,0,image.width,image.height).data)
        }
        const [active,idle]=pair
        let changed=0
        let changedFace=0
        const region=regions[group]
        const stride=group==='aura'?880:480
        for(let offset=0;offset<active.length;offset+=4){
          if(![0,1,2].some(channel=>Math.abs(active[offset+channel]-idle[offset+channel])>42)) continue
          changed++
          if(region) {
            const column=offset/4%stride-region[0],row=Math.floor(offset/4/stride)-region[1]
            if(column>=0 && column<region[2] && row>=0 && row<region[3]) changedFace++
          }
        }
        if(region) faces[group]=100*changedFace/(region[2]*region[3])
        stats[group]=Math.round(changed*40000/active.length)/100
      }
      return {image:row.toDataURL('image/webp',.92),stats,faces}
    },data)
    stats[spell]=result.stats
    for(const group of Object.keys(faces)) faces[group].push(result.faces[group])
    images.push({spell,url:result.image})
    writeFileSync(join(output,`${spell}-${pass}.webp`),Buffer.from(result.image.split(',')[1],'base64'))
  }
  for(let index=0;index<images.length;index+=14){
    const sheet=await page.evaluate(async ({images,methods})=>{
      const canvas=document.createElement('canvas')
      canvas.width=106+methods.length*132
      canvas.height=24+images.length*99
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#161719'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='#ffecb2'
      ctx.font='14px sans-serif'
      methods.forEach((method,index)=>ctx.fillText(method,112+index*132,16))
      for(const [index,{spell,url}] of images.entries()){
        const image=new Image()
        image.src=url
        await image.decode()
        ctx.fillText(spell,5,74+index*99)
        ctx.drawImage(image,106,24+index*99,methods.length*132,99)
      }
      return canvas.toDataURL('image/jpeg',.93)
    },{images:images.slice(index,index+14),methods:deliveryIds})
    writeFileSync(join(input,`sheet-${index/14}.jpg`),Buffer.from(sheet.split(',')[1],'base64'))
  }
  writeFileSync(join(input,'contrast.json'),JSON.stringify(stats))
  for(const [group,values] of Object.entries(faces)) console.log(group,'face delta %',values.reduce((sum,value)=>sum+value,0)/values.length,'max',Math.max(...values))
  console.log(spells.length,'spells;',deliveryIds.map(method=>[method,Math.min(...spells.map(spell=>stats[spell][method]))]))
} finally {
  await browser.close()
}