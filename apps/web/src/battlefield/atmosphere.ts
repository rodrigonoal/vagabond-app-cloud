import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { clearAtmosphere, cueDuration, type Atmosphere, type SceneCue } from '@vagabond/domain/gm-atmosphere'
import { actorBounds, type BattlefieldScene } from './scene'
import { beacon, facades } from '../sheet/gm-emission'
import { waterBank } from '../sheet/gm-contact'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { options, type AtmosphereChange } from './view-options'
import { paint, type Plates } from './plates'
import { mineral } from './lighting'

const skies = { clear:0xffffff, dawn:0xffd8a9, sunset:0xffad7a, dusk:0x697ddb, moon:0x5064ac, candle:0xf59943, cave:0x171634 }
const colors = { none:0xffffff, snow:0xf4fcff, rain:0xbce0ff, sleet:0xc0e6ff, hail:0xe0eeff, ash:0xb2a8ab, dust:0xe2b884,
  sand:0xe7b160, pollen:0xffee9e, leaves:0xd69650, petals:0xffbbca, spores:0x87efc0, fireflies:0xfde283, spray:0xc8f8f8,
  mist:0xdde9fe, clouds:0x382e58, storm:0xabe3ff, forest:0xd2e66c, cavern:0xa1e8ed, ship:0xd8fbff, tavern:0xffbe58,
  sugarfall:0xfff8e4, quiet:0xfffcf3 }
const wrap = (value:number) => value - Math.floor(value)
const samples = Array.from({length:640}, (_,index) => {
  let seed = Math.imul(index+1, 2654435761) >>> 0
  const sample = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296
  return { across:sample(), down:sample(), depth:sample(), phase:sample()*Math.PI*2 }
})

function texture(kind: 'mist'|'ripple'|'leaf'|'spark'|'foam') {
  const ctx = paint(32,32)
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  if (kind === 'mist') {
    const haze = ctx.createRadialGradient(16,16,0,16,16,16)
    haze.addColorStop(0,'#fff'); haze.addColorStop(1,'#ffffff00')
    ctx.fillStyle = haze; ctx.fillRect(0,0,32,32)
  } else if (kind === 'ripple') {
    ctx.lineWidth = 2
    for (const start of [.25,3.5]) { ctx.beginPath(); ctx.arc(16,16,14,start,start+2.25); ctx.stroke() }
  } else if (kind === 'foam') {
    ctx.fill(new Path2D('M2 21L7 13L11 11L15 11L18 15L22 14L26 15L31 21L24 18L19 20L13 16L9 16Z'))
    ctx.fillRect(5,22,4,3)
    ctx.fillRect(21,9,3,2)
  } else if (kind === 'spark') {
    ctx.fillRect(14,0,4,32); ctx.fillRect(0,14,32,4); ctx.fillRect(11,11,10,10)
  } else {
    ctx.beginPath(); ctx.moveTo(2,28); ctx.quadraticCurveTo(2,1,30,2); ctx.quadraticCurveTo(27,32,2,28); ctx.fill()
  }
  const result = Texture.from(ctx.canvas,true)
  result.source.scaleMode = kind === 'mist' ? 'linear' : 'nearest'
  return result
}

function beaconBeam() {
  const ctx=paint(128,128)
  for (let row=0;row<128;row++) {
    const span=4+row*.46
    const band=ctx.createLinearGradient(64-span,0,64+span,0)
    band.addColorStop(0,'#ffcb6600')
    band.addColorStop(.28,'#ffcf6d70')
    band.addColorStop(.53,'#ffeda2d0')
    band.addColorStop(.92,'#ffcd793a')
    band.addColorStop(1,'#ffcb6600')
    ctx.globalAlpha=1-row/160
    ctx.fillStyle=band
    ctx.fillRect(0,row,128,1)
  }
  return Texture.from(ctx.canvas,true)
}

export function winterSites(scene:BattlefieldScene, covered:Set<number>) {
  const { placement,light,pitch,columns,rows } = scene
  const roofs:{x:number;y:number;width:number}[]=[]
  const windows:{x:number;y:number}[]=[]
  const hearths:{x:number;y:number}[]=[]
  const flames:{x:number;y:number}[]=[]
  const minerals:{x:number;y:number}[]=[]
  const foliage:{x:number;y:number}[]=[]
  let lens:{x:number;y:number}|undefined
  for (const token of placement.positioned) {
    const name=token.scenery
    if (!name) continue
    const width=token.width ?? 1, height=token.height ?? 1
    const x=token.x+width/2
    const y=(token.y+height*.91-light.ground.base(token,token))*pitch
    const art=gmScenery[name]
    if (facades[name] || name==='snow-wall' || name==='snow-stall')
      roofs.push({x,y:y-(pitch===1?height:art.height)*.88,width:Math.min(art.width,width)})
    const emission=light.emission.get(token.id)
    if ((name==='crystal'||name==='amethyst') && mineral(scene,token.id))
      minerals.push({x,y:y-art.height*.6})
    if (!emission?.panes.some(mode=>mode==='warm'||mode==='magic')) continue
    if (name==='fire' || name==='fireplace') hearths.push({x,y:y-art.height*(name==='fireplace'?.31:.57)})
    if (beacon(name)) lens={x,y:y-(pitch===1?height:art.height)*(name==='lighthouse'?.535:.58)}
    if (facades[name] || name==='streetlamp' || beacon(name)) {
      windows.push({x,y})
      flames.push({x,y:y-(pitch===1?height:art.height)*(name==='streetlamp' ? .77 : .54)})
    }
  }
  const water:{x:number;y:number}[]=[]
  const banks:{x:number;y:number;dx:number;dy:number;phase:number}[]=[]
  const slush:{x:number;y:number}[]=[]
  const exposed:{x:number;y:number;phase:number}[]=[]
  const receivers:{x:number;y:number}[]=[]
  for (let row=0;row<rows;row++) for (let column=0;column<columns;column++) {
    if (covered.has(row*65536+column)) continue
    const material=placement.terrain(column,row)
    const x=column+.5, y=(row+.5-light.ground.shift({x:column,y:row}))*pitch
    if (material && exposed.length<36 && (column*3+row*7)%11===0 && ['stone','wood','earth','grass'].includes(material) &&
      !placement.masonry.occupied.has(`${column},${row}`)) exposed.push({x,y,phase:samples[(column*13+row*37)%samples.length].phase})
    if (material==='grass' && (column*5+row)%9===0 && foliage.length<32) foliage.push({x,y})
    if (material==='sea'||material==='water') {
      if ((column+row*3)%4===0 && water.length<96) water.push({x,y})
      if (banks.length<96) {
        const bank=waterBank(placement.terrain,column,row,columns,rows)!
        const phase=samples[(column*37+row*13)%samples.length].phase
        if (bank.back || bank.front) banks.push({x,y,dx:0,dy:bank.back ? -1 : 1,phase})
        if ((bank.left || bank.right) && banks.length<96) banks.push({x,y,dx:bank.left ? -1 : 1,dy:0,phase:phase+1.7})
      }
    }
    if (material==='shallow' && windows.some(p=>Math.abs(p.x-x)<2.4 && y>p.y && y-p.y<5)) slush.push({x,y})
    if (!lens || y+pitch*.5<=lens.y || placement.masonry.occupied.has(`${column},${row}`)) continue
    receivers.push({x,y})
  }
  flames.push(...hearths)
  return {lens,receivers,water,banks,slush,roofs,hearths,windows,flames,minerals,foliage,exposed}
}

class SurfaceAccents extends Container<Sprite> {
  private used = 0
  private prevUsed = 0

  take() {
    let sprite = this.children[this.used++]
    if (!sprite) {
      sprite = this.addChild(new Sprite())
      sprite.anchor.set(.5)
    }
    return sprite
  }

  finish() {
    for (let index=this.used; index<this.prevUsed; index++) this.children[index].visible=false
    this.prevUsed = this.used
    this.used = 0
  }
}

export class AtmosphereLayer extends Container {
  private beam?:Sprite
  private aperture?:Graphics
  private sites?: ReturnType<typeof winterSites>
  private placement?: BattlefieldScene['placement']
  private emission?: BattlefieldScene['light']['emission']
  private groundRef?: BattlefieldScene['light']['ground']
  private cellShift?: Float32Array
  private cellWater?: Uint8Array
  private cellCols = 0
  private pool: Sprite[] = []
  private textures = new Map<string,Texture>()
  private used = 0
  private prevUsed = 0
  private preview?: Atmosphere
  private shelter?: BattlefieldScene['weather']
  private covered = new Set<number>()
  private cue?: {kind:SceneCue;start:number}
  private sky: Atmosphere['sky'] = 'clear'
  private previous: Atmosphere['sky'] = 'clear'
  private transition = 0
  private time = 0
  private last = 0
  private pressure = 0
  private budget = 320
  private buildup = 0
  private lastRain = -Infinity
  private rainfall = 0
  private snow: Sprite[] = []
  private tide = new SurfaceAccents()
  private glints = new SurfaceAccents()
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')

  reset() {
    this.cue = undefined
    this.preview = undefined
    this.buildup = 0
    this.lastRain = -Infinity
    for (const patch of this.snow) patch.visible = false
  }

  change({preview,cue,time,preferences}:AtmosphereChange) {
    if (cue) this.cue = {kind:cue,start:performance.now()-(time === undefined ? 0 : Math.max(0,Date.now()-time))}
    else if (!preferences) this.preview = preview
  }

  private stamp(kind:'pixel'|Parameters<typeof texture>[0], left:number, top:number, width:number, height:number, color:number, alpha:number, angle=0, surface?:SurfaceAccents) {
    let source = kind === 'pixel' ? Texture.WHITE : this.textures.get(kind)
    if (!source && kind !== 'pixel') { source = texture(kind); this.textures.set(kind,source) }
    const target = source ?? Texture.WHITE
    let sprite: Sprite
    if (surface) sprite = surface.take()
    else {
      sprite = this.pool[this.used]
      if (!sprite) {
        sprite = this.pool[this.used] = this.addChild(new Sprite(target))
        sprite.anchor.set(.5)
      }
      this.used++
    }
    if (!sprite.visible) sprite.visible = true
    if (sprite.texture !== target) sprite.texture = target
    sprite.position.set(left,top)
    sprite.scale.set(width/target.width,height/target.height)
    sprite.rotation = angle
    sprite.alpha = alpha
    sprite.tint = color
  }

  sample(scene:BattlefieldScene, now:number, board:HTMLElement, pieces:Plates, offsets:ReadonlyMap<number,{x:number;y:number}>) {
    this.used = 0
    for (const patch of this.snow) patch.visible = false
    if (!scene.atmosphere?.accumulate || !['snow','sugarfall','quiet'].includes(scene.atmosphere.climate)) this.buildup = 0
    if (this.beam) this.beam.visible=false
    const active = !scene.hex && options.quality !== 'off' && this.drawWeather(scene,now,board,pieces,offsets)
    if (scene.hex || options.quality==='off') {
      this.cue=undefined
      this.lastRain=-Infinity
    }
    this.tide.finish()
    this.glints.finish()
    for (let index=this.used;index<this.prevUsed;index++) this.pool[index].visible=false
    this.prevUsed = this.used
    return active
  }

  private drawWeather(scene:BattlefieldScene, now:number, board:HTMLElement, pieces:Plates, offsets:ReadonlyMap<number,{x:number;y:number}>) {
    const { weather,columns,rows,pitch } = scene
    const style = this.preview ?? scene.atmosphere ?? clearAtmosphere
    const { sky,wind,intensity,seconds } = style
    const climate = style.climate === 'none' ? weather?.rain ? 'rain' : weather?.snow ? 'snow' : weather?.fog ? 'mist' : 'none' : style.climate
    const motion = options.motion && !style.paused && !this.reduced.matches
    const elapsed = now-this.last
    if (motion) this.time += Math.min(60,elapsed)/1000
    if (options.quality === 'auto' && elapsed < 100 && elapsed > 0) {
      this.pressure = Math.min(45, Math.max(-240,this.pressure+(elapsed > 24 ? 4 : -1)))
      if (this.pressure >= 45) { this.budget=Math.max(96,this.budget-64); this.pressure=0 }
      if (this.pressure <= -240) { this.budget=Math.min(480,this.budget+32); this.pressure=0 }
    }
    this.last = now
    const time = this.time, height = rows*pitch
    if (sky !== this.sky) { this.previous=this.sky; this.sky=sky; this.transition=now }
    const blend = seconds && motion && this.previous!==sky ? Math.min(1,(now-this.transition)/(seconds*1000)) : 1
    const grade = (name:Atmosphere['sky'], amount:number) => {
      if (name!=='clear' && amount) this.stamp('pixel',columns/2,height/2,columns,height,skies[name],amount*(options.contrast?.08:name==='cave'?.34:.17))
    }
    grade(this.previous,1-blend); grade(sky,blend)
    if (this.shelter !== weather) {
      this.shelter=weather
      this.sites=undefined
      this.covered = new Set(weather?.sheltered?.map(point => point.y*65536+point.x))
    }
    const wet = climate==='rain'||climate==='storm'||climate==='sleet'
    if (this.preview || !motion || options.quality==='low' || options.contrast) this.lastRain=-Infinity
    else if (wet && intensity) {
      this.lastRain=now
      this.rainfall=intensity/100
    }
    const drying=now-this.lastRain
    const moisture=this.rainfall*Math.max(0,1-drying/1200)
    const sugar = climate==='sugarfall'||climate==='quiet'
    const rising = ['tavern','spores','ash','fireflies','spray','ship'].includes(climate)
    const drifting = ['leaves','petals','forest'].includes(climate)
    const haze = climate==='mist'||climate==='clouds'
    const gust = Math.max(0,Math.sin(time*.47+columns*.73+rows))**4
    const windSpeed = wind/100*(.83+.48*gust+.12*Math.sin(time*1.6))
    const cap = options.quality==='auto' ? this.budget : options.quality==='low' ? 96 : options.quality==='balanced' ? 320 : 640
    const count = climate==='none' || haze ? 0 : Math.ceil(Math.min(cap,columns*rows*2)*intensity/100*(climate==='quiet'?.24:1))
    if (this.placement!==scene.placement || this.emission!==scene.light.emission) {
      this.placement=scene.placement
      this.emission=scene.light.emission
      this.sites=undefined
      this.cellWater=undefined
    }
    if (this.groundRef!==scene.light.ground || this.cellCols!==columns || !this.cellShift || this.cellShift.length!==columns*rows) {
      this.groundRef=scene.light.ground
      this.cellCols=columns
      const total=columns*rows
      const shifts=new Float32Array(total)
      const water=new Uint8Array(total)
      const point={x:0,y:0}
      for (let row=0;row<rows;row++) {
        point.y=row
        for (let col=0;col<columns;col++) {
          point.x=col
          const idx=row*columns+col
          shifts[idx]=scene.light.ground.shift(point)
          const mat=scene.placement.terrain(col,row)
          if (mat==='water'||mat==='sea'||mat==='shallow') water[idx]=1
        }
      }
      this.cellShift=shifts
      this.cellWater=water
    } else if (!this.cellWater) {
      const total=columns*rows
      const water=new Uint8Array(total)
      for (let row=0;row<rows;row++) for (let col=0;col<columns;col++) {
        const mat=scene.placement.terrain(col,row)
        if (mat==='water'||mat==='sea'||mat==='shallow') water[row*columns+col]=1
      }
      this.cellWater=water
    }
    const location = climate==='ship'||climate==='tavern'||climate==='forest'||climate==='cavern'||climate==='dust'
    const marine = climate==='ship' || climate==='spray' || climate==='forest' || sugar || wet
    const needSites = marine || location || !!this.cue || moisture>0
    if (!this.sites && needSites) {
      this.sites=winterSites(scene,this.covered)
      if (this.sites.lens) {
        if (!this.beam) {
          this.beam=pieces.addChild(new Sprite(beaconBeam()))
          this.beam.anchor.set(.5,0)
          this.beam.zIndex=1.85
          this.beam.blendMode='add'
          this.aperture=pieces.addChild(new Graphics())
          this.beam.mask=this.aperture
        }
        this.beam.visible=false
        const mask=this.aperture!.clear()
        for (const point of this.sites.receivers) mask.rect(point.x-.5,point.y-pitch/2,1,pitch)
        mask.fill(0xffffff)
      }
    }
    const sites=needSites ? this.sites : undefined
    const lens=sites?.lens
    const sweep=1.17*Math.sin(time*.47)
    const detail = options.quality !== 'low' && !options.contrast
    const density = intensity/100
    if (!this.glints.parent && intensity && climate!=='none') {
      this.glints.zIndex=1.86
      pieces.addChild(this.glints)
    }
    if (style.accumulate && (sugar || style.climate==='snow')) {
      if (!this.preview && motion) this.buildup = Math.min(1,this.buildup+Math.max(0,Math.min(60,elapsed))*density/18000)
      const amount = this.preview ? .75 : this.buildup
      const edges = pieces.snowEdges(scene.placement)
      let used = 0
      for (let index=0;index<edges.length && used<(detail ? 192 : 48);index++) {
        const {sprite,across,down,width,id,cell} = edges[index]
        const seed = samples[Math.abs(id*17+Math.floor(across*100))%samples.length]
        if (sprite.destroyed || !sprite.visible || seed.down*.75>=amount || this.covered.has(cell)) continue
        const left = sprite.x+(across-sprite.anchor.x)*sprite.width*Math.sign(sprite.scale.x)
        const patch = this.snow[used] ??= pieces.addChild(new Sprite(Texture.WHITE))
        used++
        patch.visible = true
        patch.anchor.set(.5,.4)
        patch.position.set(left,sprite.y+(down-sprite.anchor.y)*sprite.height)
        patch.scale.set(width*(.77+.23*seed.depth),.024+.038*amount)
        patch.tint = seed.depth>.5 ? 0xe5e7f5 : 0xb2c4e3
        patch.alpha = sprite.alpha*Math.min(.68,(amount-seed.down*.75)*4)
        patch.zIndex = sprite.zIndex+.001
      }
    }
    if (intensity && climate!=='none' && scene.lighting?.level!=='off') {
      for (const [id,surface] of scene.light.surfaces) {
        const body=pieces.actor(id)
        if (!body?.visible) continue
        const motionOffset=offsets.get(id)
        for (const source of surface.sources) {
          const point=scene.light.offsets.get(source.index)
          const emitter=scene.light.optical.emitters[source.index]
          if (!point || !emitter || source.cold || source.lantern || !emitter.source.id.startsWith('torch-')) continue
          const x=point.x+(motionOffset?.x ?? 0), y=point.y*pitch+(motionOffset?.y ?? 0)
          const flicker=.78+.14*Math.sin(time*8+id)+.08*Math.sin(time*13.7+source.index)
          const lean=windSpeed*flicker
          const alpha=flicker*density*body.alpha
          this.stamp('leaf',x+lean*.047,y-.04,.067,.105*flicker,0xffd965,alpha,.7+lean*.59)
          if (!detail) continue
          this.stamp('mist',x,y,.43,.41,0xffad38,alpha*.4)
          const column=Math.floor(x), row=Math.floor(emitter.origin.y+(motionOffset?.y ?? 0)/pitch)+1
          if (row<0 || row>=rows || column<0 || column>=columns || this.covered.has(row*65536+column)) continue
          const material=scene.placement.terrain(column,row)
          if (material!=='water' && material!=='sea' && material!=='shallow') continue
          const floor=(row+.45-scene.light.ground.shift({x:column,y:row}))*pitch
          const center=column+Math.max(.27,Math.min(.73,x-column))
          this.stamp('pixel',center-.05,floor,.41*flicker,.036,0xffb53f,alpha,0,this.glints)
          this.stamp('pixel',center+.07,floor+.08,.23*flicker,.025,0xffea87,alpha,0,this.glints)
        }
      }
    }
    if (sites && moisture>0) {
      if (!this.glints.parent) {
        this.glints.zIndex=1.86
        pieces.addChild(this.glints)
      }
      for (const point of sites.exposed) {
        const sheen=.5+.5*Math.sin(time*1.4+point.phase)
        this.stamp('pixel',point.x,point.y,.12+sheen*.18,.022,0xbae3ee,moisture*sheen*.34,0,this.glints)
      }
      if (drying<600) for (const roof of sites.roofs) {
        const drip=wrap(time*(.47+this.rainfall*.36)+roof.x*.57+roof.y)*2.6
        if (drip<1) this.stamp('pixel',roof.x+roof.width*(wind<0?-.43:.43)+drip*windSpeed*.13,
          roof.y+drip*drip*.63,.026,.07,0xd4f0ff,this.rainfall*(1-drying/600)*(1-drip*drip))
      }
    }
    if (sites && intensity && detail) {
      if (marine && (sites.banks.length || sites.water.length)) {
        if (!this.tide.parent) {
          this.tide.zIndex=-5
          pieces.addChild(this.tide)
        }
        const flow=wind<0 ? -1 : 1
        const travel=time*(.31+.19*Math.abs(windSpeed))
        const strength=density*(climate==='quiet' ? .32 : .76)
        for (const {x,y,dx,dy,phase} of sites.banks) {
          const lap=.5+.5*Math.sin(phase+travel*3.5)
          const reach=.26+lap*.15
          const drift=.14*Math.cos(phase+travel*2.3)
          const left=x+dx*reach+dy*drift, top=y+(dy*reach+dx*drift)*pitch
          const alpha=strength*lap
          if (alpha<.06) continue
          this.stamp('foam',left,top,dx ? .57*pitch : .33+.31*lap,.18,0xc4f5fa,alpha,
            Math.atan2(dx,-dy)+drift,this.tide)
          if (dx===-flow) {
            this.stamp('ripple',x+flow*.07,y,.46,.44*pitch,0xc5eeea,alpha*.78,drift,this.tide)
          } else if (lap>.55) {
            this.stamp('pixel',left-dx*.07+dy*.12,top-(dy*.09+dx*.17)*pitch,.092,.032,0xf8ffff,alpha*.92,0,this.tide)
          }
        }
        for (const point of sites.water) {
          const phase=wrap(travel+point.x*.31+point.y*1.3)
          const crest=Math.sin(phase*Math.PI)
          this.stamp('pixel',point.x+flow*(phase-.5)*.57,point.y+.08*crest,.31*crest,.024,0x90dfe9,strength*crest*.7,0,this.tide)
        }
      }
      if (wet || climate==='ship') {
        for (const point of sites.water) {
          const wave=wrap(time*.48+point.x*.38+point.y)
          const crest=Math.sin(Math.PI*wave)*density
          this.stamp('ripple',point.x+.13*wave,point.y,.64,.095,0xbaf2ed,crest*.6,0,this.tide)
          if (climate==='ship') this.stamp('pixel',point.x,point.y-wave*.29,.029,.055,0xeaffff,crest*.86,.45)
        }
      }
      if (climate==='forest') for (const point of sites.foliage) {
        const angle=time*1.65+point.x*point.y
        this.stamp('mist',point.x+.23*Math.sin(angle*.55),point.y,1.7,.65,0xf9ff98,density*.19)
        this.stamp('mist',point.x,point.y+.08,1.6,.33,0xd7f4e6,density*.16)
        for (let index=0;index<3;index++) this.stamp('pixel',point.x+.23*Math.cos(angle+index),
          point.y-.28+.14*Math.sin(angle*1.4+index*4),.03,.037,0xfff7a4,density*.8)
      }
      if (climate==='cavern' || climate==='dust') {
        for (const point of sites.minerals) {
          const glint=Math.max(0,Math.cos(time*1.42+point.y*point.x))**12
          if (glint>.02) this.stamp('spark',point.x,point.y,.18,.23,0xdfffff,glint*density)
        }
        if (climate==='cavern') for (const point of sites.water) {
          const drop=wrap(time*.41+point.x*point.y)
          if (drop<.16) this.stamp('pixel',point.x,point.y-1.1+drop*drop*43,.03,.08,0xd8faff,density)
          else if (drop<.4) this.stamp('ripple',point.x,point.y,(drop-.16)*2,.09,0x9ad5e5,(.4-drop)*4*density)
        }
      }
      if ((climate==='tavern' || climate==='dust') && scene.lighting?.level!=='off') {
        for (const point of sites.hearths) {
          const phase=time+point.x*.47+point.y
          const energy=Math.sqrt(density)*(.76+.13*Math.sin(phase*6)+.11*Math.sin(phase*9.1))
          this.stamp('mist',point.x,point.y,.91,.65,0xff9834,energy*.52)
          for (let index=0;index<5;index++) {
            const rise=wrap(phase*.21-index*.036)*4
            if (rise>=1) continue
            const x=point.x+.12*Math.sin(phase*3+index)+rise*windSpeed*.25
            this.stamp('pixel',x,point.y-rise*.84,.035,.055,0xffdf78,energy*(1-rise),rise*4)
          }
        }
        for (const point of sites.windows) this.stamp('mist',point.x+.21,point.y-.13,.49,1.38,0xffda87,density*.21,-.52)
      }
    }
    if (sugar && sites && intensity) {
      const strength=intensity/100*(climate==='quiet'?.4:1)*(options.contrast?.65:1)
      if (lens && this.beam && sites.receivers.length) {
        const distance=height-lens.y
        const angle=Math.atan(sweep/pitch)
        this.beam.visible=true
        this.beam.position.set(lens.x,lens.y)
        this.beam.skew.x=angle
        this.beam.scale.set((distance*.48/pitch+.5)/128,distance/(128*Math.cos(angle)))
        this.beam.alpha=.42*strength
      }
      for (const point of sites.slush) {
        const flicker=Math.sin(time*2+point.x*13+point.y)
        this.stamp('pixel',point.x-.1,point.y,.49+flicker*.07,.035,0xffca64,.77*strength,0,this.glints)
        this.stamp('pixel',point.x+.14,point.y+.074,.28-flicker*.06,.025,0xffefad,.91*strength,0,this.glints)
      }
      const bounds=actorBounds.get(board)
      for (const [id,look] of scene.appearances) {
        if (!look.sprite || look.remains || look.health===0 || look.attachment || !('portrait' in look.sprite)) continue
        const phase=wrap(time*.31+id*.389)
        if (phase>.32) continue
        const sprite=pieces.actor(id), box=bounds?.get(id)
        if (!sprite?.visible || !box) continue
        const ink=box.ink ?? box
        const x=sprite.x-sprite.anchor.x*box.width+ink.x-box.x+ink.width*.5
        const y=sprite.y-sprite.anchor.y*box.height+ink.y-box.y+ink.height*.32
        this.stamp('mist',x+(look.east?1:-1)*(.13+phase)+phase*windSpeed,y-phase*.49,
          .12+phase,.09+phase*.55,0xddf5ff,Math.sin(phase*Math.PI/.32)*strength*.78)
      }
    }
    for (let index=0; index<count; index++) {
      const {across,down,depth,phase} = samples[index]
      const rain = wet && (!(climate==='sleet'||style.climate==='none' && weather?.snow)||index%2===0)
      const speed = (rain ? 7 : climate==='hail' ? 5 : rising ? -.32 : .61)*(.7+depth)
      let left = wrap(across+(time*wind/100+Math.sin(time+phase)*(.06+Math.abs(windSpeed)*.16)+gust*wind*.004*depth)/columns)*columns
      let top = wrap(down+time*speed/height)*height
      if (sugar && lens && index%3===0) {
        left=lens.x+(left-lens.x)*.48
        top=lens.y+(top-lens.y)*.55
      }
      const cellX = Math.floor(left), cellY = Math.floor(top/pitch)
      if (this.covered.has(cellY*65536+cellX)) continue
      if (climate==='tavern' && (!sites || !sites.flames.some(point=>Math.abs(point.x-left)<2.3 && Math.abs(point.y-top)<1.6))) continue
      const glint = sugar && lens && top>lens.y && Math.abs((left-lens.x)*pitch/(top-lens.y)-sweep)<.15
      const width = .018+.035*depth*depth
      const alpha = (.31+.5*depth)*(options.contrast?.55:1)
      if (glint && index%4===0) this.stamp('spark',left,top,.15,.15,0xffe3a1,alpha,0,this.glints)
      else if (climate==='ship') this.stamp('pixel',left,top,.17+width*4,.017,colors.ship,alpha*.48,-windSpeed*.14)
      else if (drifting) this.stamp('leaf',left,top,width*2,width*2.7,colors[climate],alpha,phase+time*2)
      else if (rain) {
        const landing = wrap(down+time*speed)
        if (landing<.14 && index%3===0) {
          const inBounds = cellX >= 0 && cellX < columns && cellY >= 0 && cellY < rows
          const idx = cellY * columns + cellX
          const shift = inBounds ? this.cellShift![idx] : 0
          const ripple = inBounds && this.cellWater![idx] === 1
          const floor = (cellY+.75-shift)*pitch
          this.stamp('ripple',left,floor,ripple?.41:.16,.055,0xd5f3ff,alpha*.62)
          if (detail && ripple) for (const side of [-1,1])
            this.stamp('pixel',left+side*.074,floor-.052,.021,.061,0xe7f6ff,alpha*.68,side*.61)
        } else this.stamp('pixel',left,top,.017,.1+depth*.15,colors[climate],alpha*.65,-windSpeed*.45)
      } else {
        const bounce = climate==='hail' ? .11*Math.abs(Math.sin(time*12+phase)) : 0
        const plane = glint ? this.glints : undefined
        this.stamp('pixel',left,top-bounce,width,width,glint?0xffdf83:colors[climate],alpha,phase+time*.3,plane)
        if (climate==='fireflies' || glint) this.stamp('mist',left,top,.3,.3,0xffdc6f,.27+.18*Math.sin(time*2+phase),0,plane)
      }
    }
    if (haze || climate==='storm' || weather?.fog) {
      for (let index=0;index<14;index++) {
        const seed=samples[index]
        this.stamp('mist',wrap(seed.across+time*(index%2?.006:-.008))*(columns+6)-3,seed.down*height,7,2.8,
          climate==='clouds'?colors.clouds:colors.mist,intensity*.0024)
      }
    }
    if (climate==='storm' && options.flashes && motion) {
      const crest = Math.max(0,Math.sin(time*.71)-.97)
      if (crest) this.stamp('mist',columns*.22,0,8,5,0xd6e7ff,crest*6)
    }
    if (this.cue) {
      const phase = (now-this.cue.start)/cueDuration, kind=this.cue.kind
      if (phase>=1 || !motion) this.cue=undefined
      else {
        const radius = .3+phase*4
        if (kind==='bell' && sites) {
          for (const point of sites.water) {
            const progress=phase*1.36-wrap(point.x*.37+point.y)*.36
            if (progress<=0 || progress>=1) continue
            this.stamp('ripple',point.x,point.y,progress*.97,progress*pitch*.86,0xfff3c7,(1-progress)*.86)
            if (progress>.24) this.stamp('ripple',point.x,point.y,progress-.24,(progress-.24)*pitch*.86,0xc8eeff,1-progress)
          }
          for (const roof of sites.roofs) for (let index=0;index<8;index++) {
            const seed=samples[index]
            this.stamp('pixel',roof.x+(seed.across-.5)*roof.width+windSpeed*phase*.32,
              roof.y+phase*phase*(.6+seed.down),.045,.064,0xf0faff,1-phase,seed.phase+phase*3)
          }
        }
        const centerX=kind==='bell' && lens ? lens.x : columns/2
        const centerY=kind==='bell' && lens ? lens.y : height/2
        const fade=1-phase
        if (kind==='bell'||kind==='shockwave') {
          const size=kind==='bell' ? radius : radius*1.62
          this.stamp('ripple',centerX,centerY,size*2,size*pitch,kind==='bell'?0xffedac:0xc3f2ff,fade)
          if (phase>.15) this.stamp('ripple',centerX,centerY,(size-.5)*2,(size-.5)*pitch,0xfff5d3,fade*.7,Math.PI*.03)
        } else if (kind==='extinguish' && sites) {
          for (const source of sites.flames) {
            const base=source.y
            for (let step=0;step<5;step++) {
              const lift=phase*(.36+step*.44)
              const x=source.x+lift*windSpeed*.32+Math.sin(lift*7)*.095
              this.stamp('mist',x,base-lift,.28+lift*.36,.37+lift*.41,0x241e35,fade)
              this.stamp('pixel',x-.05,base-lift,.052,.18,0xe0dafa,fade*.85,Math.cos(lift*7)*.54)
            }
            this.stamp('pixel',source.x,base,.12*fade,.06,0xfd7946,fade*fade)
          }
        } else if (kind==='portal') {
          const opening=Math.sin(phase*Math.PI)
          this.stamp('ripple',centerX,centerY,opening*1.68,2.7,0xa9f2ff,opening)
          this.stamp('ripple',centerX,centerY,opening*1.98,2.98,0xcba3ff,opening,Math.PI)
          for (let index=0;index<12;index++) {
            const angle=(index/6-phase)*Math.PI
            this.stamp('pixel',centerX+Math.cos(angle)*opening,centerY+Math.sin(angle)*1.55,.046,.13,0xfff8dc,opening,angle)
          }
        } else for (let index=0;index<(detail?32:12);index++) {
          const seed=samples[index]
          const dx=Math.cos(seed.phase), dy=Math.sin(seed.phase)
          const left=centerX+dx*radius*seed.depth
          const top=centerY+dy*radius*pitch
          if (kind==='tremor') {
            const reach=radius*(.63+seed.depth)
            this.stamp('pixel',centerX+dx*reach,centerY+dy*reach*pitch,.43,.081,0x281d36,1-phase*phase,seed.phase+.41)
            this.stamp('pixel',centerX+dx*reach,centerY+dy*reach*pitch-.05,.31,.044,0xffdc99,1-phase*phase,seed.phase+.41)
          } else if (kind==='debris') {
            const fall=Math.min(1,phase*(1.25+seed.depth))
            const floor=(.2+seed.down*.65)*height
            const chip=.09+.17*seed.depth
            const y=floor-3*(1-fall*fall)
            this.stamp('pixel',seed.across*columns,y,chip,chip*.76,0x31213b,1-phase*phase,seed.phase+phase*5)
            this.stamp('pixel',seed.across*columns,y-.025,chip*.72,chip*.47,0xf6c18a,1-phase*phase,seed.phase+phase*5)
            if (fall===1) this.stamp('mist',seed.across*columns,floor,.6,.18,0xd5baa2,fade)
          } else if (kind==='butterflies') {
            const wing=.054+Math.abs(Math.cos(phase*23+seed.phase))*.135
            for (const side of [-1,1]) this.stamp('leaf',left+wing*side*.45,top-phase*1.5,wing,.21,
              index%2 ? 0xffcb5c : 0x7adbe2,1-phase**3,side*.72-.78)
            this.stamp('pixel',left,top-phase*1.5,.04,.14,0x241c3a,1-phase**3)
          } else if (kind==='surge') {
            this.stamp('pixel',centerX+dx*fade*3,centerY+dy*fade*1.6,.04,.1+phase*.34,0x86eede,Math.sin(phase*Math.PI),seed.phase+Math.PI/2)
          } else if (kind==='embers') {
            const source=sites?.hearths.length ? sites.hearths[index%sites.hearths.length] : undefined
            const x=(source?.x??centerX)+phase*(dx+windSpeed)
            const y=(source?.y??centerY)-phase*(1+seed.down*2)
            this.stamp('spark',x,y,.18,.3,0xffac4d,1-phase**3,phase*4)
            this.stamp('pixel',x,y,.052,.087,0xfff5b1,1-phase**3,phase*4)
          }
        }
      }
    }
    return motion && (blend<1 || count>0 || moisture>0 || haze || !!weather?.fog || !!this.cue)
  }

  dispose() {
    this.tide.destroy({children:true})
    this.glints.destroy({children:true})
    for (const patch of this.snow) patch.destroy()
    this.snow.length = 0
    this.beam?.destroy({texture:true,textureSource:true})
    this.aperture?.destroy()
    for (const item of this.textures.values()) item.destroy(true)
    this.textures.clear()
  }
}