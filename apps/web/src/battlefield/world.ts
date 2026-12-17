import { Container, Graphics, TilingSprite, WebGLRenderer } from 'pixi.js'
import { washes } from '../sheet/gm-environment'
import { Textures } from './textures'
import type { BattlefieldScene } from './scene'

export class World {
  private renderer = new WebGLRenderer()
  private root = new Container({isRenderGroup:true})
  private ground = new Container()
  private grid = new Graphics()
  private textures = new Textures()
  private board:HTMLElement
  private viewport:HTMLElement
  private resize = new ResizeObserver(()=>this.invalidate())
  private frame = 0
  private stopped = false
  private scene?:BattlefieldScene
  private floorKey = ''
  private gridKey = ''
  private draws = 0
  private lost = false
  private canvas:HTMLCanvasElement
  private failed:(error:unknown)=>void

  constructor(canvas:HTMLCanvasElement, failed:(error:unknown)=>void) {
    this.canvas=canvas
    this.failed=failed
    this.board=canvas.parentElement!
    this.viewport=canvas.closest<HTMLElement>('.gm-map-scroll,.gm-public-viewport')!
    this.root.addChild(this.ground,this.grid)
  }

  async start() {
    await this.renderer.init({canvas:this.canvas,backgroundAlpha:0,autoDensity:true,antialias:false,
      resolution:Math.min(devicePixelRatio,2),width:1,height:1})
    this.viewport.addEventListener('scroll',this.invalidate)
    this.canvas.addEventListener('webglcontextlost',this.loss)
    this.canvas.addEventListener('webglcontextrestored',this.restore)
    this.resize.observe(this.viewport)
    this.resize.observe(this.board)
  }

  private loss = (e:Event)=>{ e.preventDefault();this.lost=true }
  private restore = ()=>{ this.lost=false;this.invalidate() }

  sync(scene:BattlefieldScene) {
    this.scene=scene
    const key=[scene.surface,scene.columns,scene.rows,scene.pitch].join('/')
    if(key!==this.floorKey){
      this.floorKey=key
      void this.floor(scene,key).catch(this.failed)
    }
    this.invalidate()
  }

  private async floor({surface,columns,rows,pitch}:BattlefieldScene,key:string) {
    const texture=surface && await this.textures.image(surface)
    if(this.stopped || key!==this.floorKey)return
    this.ground.removeChildren().forEach(child=>child.destroy())
    if(texture && surface) {
      const tiles=new TilingSprite({texture,width:columns,height:rows*pitch})
      tiles.tileScale.set(7.5/texture.width,5.5*pitch/texture.height)
      this.ground.addChild(tiles)
      this.ground.addChild(new Graphics().rect(0,0,columns,rows*pitch).fill(washes[surface]))
    }
    this.canvas.dataset.battlefield='ready'
    this.invalidate()
  }

  private lines({columns,rows,pitch,lines}:BattlefieldScene,cell:number) {
    const key=[columns,rows,pitch,lines?.color,lines?.opacity,!!lines,cell].join('/')
    if(key===this.gridKey)return
    this.gridKey=key
    this.grid.clear()
    if(!lines)return
    for(let i=0;i<columns;i++)this.grid.moveTo(i,0).lineTo(i,rows*pitch)
    for(let i=0;i<rows;i++)this.grid.moveTo(0,i*pitch).lineTo(columns,i*pitch)
    this.grid.stroke({color:lines.color??'#1d203b',alpha:lines.opacity??.14,width:1/cell})
  }

  // The accessible scroll region supplies camera bounds and native touch
  // gestures. Only the visible area needs a framebuffer, even at 250%.
  private invalidate = ()=>{
    if(this.frame || this.stopped || this.lost)return
    this.frame=requestAnimationFrame(()=>{
      this.frame=0
      if(!this.scene || this.lost)return
      try {
        const view=this.viewport.getBoundingClientRect()
        const board=this.board.getBoundingClientRect()
        const width=this.viewport.clientWidth, height=this.viewport.clientHeight
        if(!width || !height || !board.width)return
        const x=board.left-view.left-this.viewport.clientLeft
        const y=board.top-view.top-this.viewport.clientTop
        const cell=board.width/this.scene.columns
        if(this.renderer.screen.width!==width || this.renderer.screen.height!==height)
          this.renderer.resize(width,height)
        this.canvas.style.left=-x+'px'
        this.canvas.style.top=-y+'px'
        this.root.position.set(x,y)
        this.root.scale.set(cell)
        this.lines(this.scene,cell)
        this.renderer.render(this.root)
        this.canvas.dataset.draws=String(++this.draws)
        this.canvas.dataset.textureBytes=String(this.textures.bytes)
      } catch(error) { this.failed(error) }
    })
  }

  destroy() {
    this.stopped=true
    cancelAnimationFrame(this.frame)
    this.viewport.removeEventListener('scroll',this.invalidate)
    this.canvas.removeEventListener('webglcontextlost',this.loss)
    this.canvas.removeEventListener('webglcontextrestored',this.restore)
    this.resize.disconnect()
    this.root.destroy({children:true})
    this.textures.destroy()
    this.renderer.destroy()
  }
}
