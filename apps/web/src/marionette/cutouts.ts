import {
  BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, DynamicDrawUsage, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, NearestFilter, SRGBColorSpace,
} from 'three'

export type XY = { x:number; y:number }
export type Frame = { x:number; y:number; width:number; height:number }
export type Pivot = readonly [number,number]

// Frames use pixel edges from the upper left. Padding is transparent, including
// the two texels on either side of neighboring cutouts.
export class CutoutAtlas {
  private readonly canvas=document.createElement('canvas')
  private readonly paint:CanvasRenderingContext2D
  readonly texture:CanvasTexture
  private x=2
  private y=2
  private bottom=2
  readonly size:number
  constructor(size=256){
    this.size=size
    this.canvas.width=this.canvas.height=size
    this.paint=this.canvas.getContext('2d')!
    this.paint.imageSmoothingEnabled=false
    this.texture=new CanvasTexture(this.canvas)
    this.texture.colorSpace=SRGBColorSpace
    this.texture.magFilter=this.texture.minFilter=NearestFilter
    this.texture.generateMipmaps=false
  }

  add(image:HTMLCanvasElement):Frame {
    const {width,height}=image
    if(this.x+width+2>this.size){
      this.x=2
      this.y=this.bottom+4
    }
    if(this.x+width+2>this.size || this.y+height+2>this.size)throw Error('Cutout atlas full')
    const frame={x:this.x,y:this.y,width,height}
    this.paint.drawImage(image,this.x,this.y)
    this.x+=width+4
    this.bottom=Math.max(this.bottom,this.y+height)
    this.texture.needsUpdate=true
    return frame
  }
  dispose(){this.texture.dispose()}
}

// One indexed mesh per actor. The parent applies map position, elevation,
// view scale and reflection. Each rigid piece keeps its own UV rectangle.
export class CutoutMesh {
  private readonly positions:BufferAttribute
  private readonly uvs:BufferAttribute
  readonly mesh:Mesh<BufferGeometry,MeshBasicMaterial|MeshLambertMaterial>
  private count=0
  readonly atlas:CutoutAtlas
  readonly capacity:number
  constructor(atlas:CutoutAtlas,lit=false,capacity=32) {
    this.atlas=atlas
    this.capacity=capacity
    const geo=new BufferGeometry()
    const indices=[]
    for(let i=0;i<capacity*4;i+=4)indices.push(i,i+2,i+1,i+1,i+2,i+3)
    geo.setIndex(indices)
    this.positions=new BufferAttribute(new Float32Array(capacity*12),3).setUsage(DynamicDrawUsage)
    this.uvs=new BufferAttribute(new Float32Array(capacity*8),2).setUsage(DynamicDrawUsage)
    geo.setAttribute('position',this.positions)
    geo.setAttribute('uv',this.uvs)
    geo.setDrawRange(0,0)
    const material=lit?new MeshLambertMaterial():new MeshBasicMaterial()
    if(lit){
      const normals=new BufferAttribute(new Float32Array(capacity*12),3)
      for(let i=0;i<capacity*4;i++)normals.setXYZ(i,0,0,1)
      geo.setAttribute('normal',normals)
    }
    material.map=atlas.texture
    if(material instanceof MeshLambertMaterial)material.emissiveMap=atlas.texture
    material.side=DoubleSide
    // The grid and other map layers use the ordered transparent pass.
    // Keep depth writes and the hard cutout for terrain intersections.
    material.transparent=lit
    material.forceSinglePass=true
    material.shadowSide=DoubleSide
    material.alphaTest=.5
    material.toneMapped=false
    this.mesh=new Mesh(geo,material)
    this.mesh.frustumCulled=false
  }
  // Match the source actor's sampled environment. Keep the cutout atlas
  // on both channels so a transparent texel never contributes light.
  lightFrom(source:MeshLambertMaterial){
    const material=this.mesh.material
    if(material instanceof MeshLambertMaterial){
      material.emissive.copy(source.emissive)
      material.emissiveIntensity=source.emissiveIntensity
      material.color.copy(source.color)
    }
  }
  begin(){this.count=0}

  // The axis angle is counterclockwise in the actor plane. Place the pivot
  // precisely on the named socket, even when it lies outside the visible ink.
  place(frame:Frame,anchor:XY,pivot:Pivot,angle=0,scale=1){
    if(this.count>=this.capacity)throw Error('Too many illustrated parts')
    const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
    const z=(this.count-this.capacity)*.002
    for(let i=0;i<4;i++){
      const u=(i&1)*frame.width,v=(i>>1)*frame.height
      const x=u-pivot[0],y=pivot[1]-v
      const index=this.count*4+i
      this.positions.setXYZ(index,anchor.x+x*c-y*s,anchor.y+x*s+y*c,z)
      this.uvs.setXY(index,(frame.x+u)/this.atlas.size,1-(frame.y+v)/this.atlas.size)
    }
    this.count++
  }

  finish(){
    this.mesh.geometry.setDrawRange(0,this.count*6)
    for(const attr of [this.positions,this.uvs]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,this.count*4*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
