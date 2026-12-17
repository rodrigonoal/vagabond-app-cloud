import { Sprite, Texture, Container } from 'pixi.js'
import type { Textures } from './textures'

export type Plate = {
  key:string; art:string; x:number; y:number; z:number; w:number; h?:number
  ax?:number; ay?:number; flip?:boolean; alpha?:number; tint?:number
  skew?:number; angle?:number; source?:()=>Promise<HTMLCanvasElement>|HTMLCanvasElement
  smooth?:boolean
}

export function paint(width:number,height:number) {
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  return canvas.getContext('2d')!
}

export class Plates extends Container {
  private sprites=new Map<string, {art:string;sprite:Sprite}>()
  constructor() {
    super({sortableChildren:true})
  }

  async reconcile(plates:Plate[],textures:Textures) {
    const keep=new Set<string>()
    const loading:Promise<void>[]=[]
    for(const p of plates) {
      keep.add(p.key)
      const current=this.sprites.get(p.key)
      const sprite=current?.sprite ?? this.addChild(new Sprite(Texture.EMPTY))
      const item={art:p.art,sprite}
      this.sprites.set(p.key,item)
      const update=(texture:Texture)=>{
        if(this.destroyed || this.sprites.get(p.key)!==item)return
        sprite.texture=texture
        sprite.anchor.set(p.ax??0,p.ay??1)
        sprite.position.set(p.x+(p.flip?p.w*(1-2*(p.ax??0)):0),p.y)
        sprite.zIndex=p.z
        sprite.scale.set((p.flip?-1:1)*p.w/texture.width,p.h===undefined?p.w/texture.width:p.h/texture.height)
        sprite.skew.y=p.skew??0
        sprite.angle=p.angle??0
        sprite.alpha=p.alpha??1
        sprite.tint=p.tint??0xffffff
      }
      const entry=textures.image(p.art,p.source,p.smooth)
      if(current?.art===p.art && sprite.texture!==Texture.EMPTY && sprite.texture===entry.texture)update(sprite.texture)
      else loading.push(entry.ready.then(update))
    }
    for(const [key,item] of this.sprites)if(!keep.has(key)){
      this.sprites.delete(key)
      item.sprite.destroy()
    }
    await Promise.all(loading)
  }
}
