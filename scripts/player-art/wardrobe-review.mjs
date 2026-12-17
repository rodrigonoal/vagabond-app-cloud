import { api, out, renderFrame, sheet } from '../sprite-render.mjs'
import { writeFileSync } from 'node:fs'


const before = !!process.env.ART_SOURCE
const props = ['torch','lantern','sword','knife','axe','hammer','staff','spear','shield','club','crossbow','gun','fist','focus','bottle','whip','sling','instrument','cards']
const loads = [{},{right:'torch'},{left:'torch'},{right:'lantern'},{left:'lantern'},{right:'sword',left:'shield'},
  {right:'knife',left:before?'sword':'cards'},{right:'staff',both:true},{right:'bow',both:true},{right:'focus',left:'knife'}]
const genders = ['feminine','masculine']
const cases = [...props.flatMap(item=>['left','right'].map(hand=>({[hand]:before&&item==='cards'?'sword':item}))),
  ...['sword','axe','hammer','spear','staff','club','bow','crossbow','gun','instrument','shield'].map(right=>({right,both:true})),
  {left:'shield',right:'sword'},{left:'torch',right:'knife'},{left:before?'focus':'wand',right:'bottle'},
  {right:before?'focus':'wand'},{left:before?'focus':'wand'},{left:'torch',right:'sword'},{left:'lantern',right:'shield'},
  {right:'shield',left:'knife'},{left:'knife',right:'knife'},{right:'fist',left:'fist'},{right:'knife',left:before?'sword':'cards'}]
const scale = Number(process.argv[3] || 1)
const focus = process.argv[4] === 'detail'
const crop = (p,east,detail) => {
  const size=api.nativeSize(p)
  const grid=renderFrame(p,east,{
    handLight: {left:'warm',right:'cold'},
    litHands: {left:1,right:2},
  })
  const width=detail?88:api.equipmentWidth
  const height=detail?50:api.portraitHeight
  const tile=new Uint32Array(width*height)
  for(let y=0;y<height;y++) {
    const start=(y+(detail?api.headroom+36:0))*size+(size-width)/2
    const pad = Math.max(0,(width-size)/2)
    tile.set(grid.subarray(start+pad,start+width-pad),width*y+pad)
  }
  return tile
}
const catalog = {}
for(const ancestry of ['spark-kindled',...Object.keys(api.collections).filter(id=>id!=='spark-kindled')]){
  if (!new RegExp(process.argv[2]||'.').test(ancestry)) continue
  const rows=[], items=[], outfits=[]
  for(const gender of genders){
    const base={ancestry,gender}
    const {defaults,options}=api.catalog(base)
    const group = options.outfit.map((outfit,i)=>{
      outfits.push([gender,outfit])
      return loads.map((gear,j)=>{
        const skin=options.skin[j%2?0:options.skin.length-1]
        const appearance=api.normalizeAppearance(base,{...defaults, outfit,skin, fabric:j%2?'coal':'pearl'})
        return crop({...base,...gear,appearance},!!((j+i)%2),true)
      })
    })
    rows.push(...group)
    for(let i=0;i<cases.length;i+=10)items.push(cases.slice(i,i+10).map((gear,j)=>crop({...base,...gear},gender==='masculine',focus)))
  }
  sheet(ancestry,rows,scale,88)
  sheet(ancestry+'-gear',items,scale,focus?88:api.equipmentWidth)
  catalog[ancestry] = outfits
  console.log(ancestry,outfits.length)
}
writeFileSync(out+'/labels.js', 'const wardrobe = '+JSON.stringify({catalog,loads,cases})+'\n')
