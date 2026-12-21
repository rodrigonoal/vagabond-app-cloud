import { Vector3, MathUtils } from 'three'
import type { SpellCast } from '../battlefield/effects'
import { palettes, signatures } from '../battlefield/spellcraft'

type Paint = (start:Vector3, width:number, color:number, alpha:number, end?:Vector3)=>void
type Curve = (portion:number, point:Vector3)=>void
const turn = Math.PI*2
const { sin, cos, pow } = Math

export class SpellMotifs {
  private first = new Vector3()
  private next = new Vector3()
  private local = new Vector3()

  draw(cast:SpellCast, base:Vector3, source:Vector3, phase:number, size:number, compact:boolean, paint:Paint) {
    const spell = cast.spell
    if (!spell || cast.mode==='damage' && cast.method!=='imbue') return false
    const [dark,mid,bright] = palettes[signatures[spell][0]]
    const open=MathUtils.smoothstep(phase,0,.28)
    const fade=1-MathUtils.smoothstep(phase,.64,1)
    const alpha=Math.min(1,Math.max(.18,phase*11))*fade
    const time=cast.reduced?.42:phase
    const bloom=.55+.45*open
    const scale=size*bloom
    const steps=compact?10:18
    const floor=cast.method==='aura'||cast.method==='imbue'||cast.method==='glyph'
    const offset=!floor && cast.method!=='line' &&
      ['fear','guide','knock','moon','sleep','charm','doom','leech','light','tempo','hand','morph','mute','enflesh','forge','junk','mend','rust','animate','beast','disintegrate','kinesis','hymn','enchant'].includes(spell)
    const point=(out:Vector3,across:number,height:number,depth:number)=>{
      if(floor) {
        if(spell==='adhere'||spell==='cure'||spell==='confuse') return out.set(across*scale,.08+.06*height,depth*scale*1.28).add(base)
        return out.set(across*scale,.084+depth*.071,(.91-height+depth*.12)*scale*1.27).add(base)
      }
      if(spell==='portal'||spell==='ward'||spell==='enchant'||spell==='shade'||spell==='gust'||spell==='dispel') height*=.66
      if(offset) return out.set((across*.89+.89)*scale,(height*.84+.02)*scale,(depth+.14)*scale).add(base)
      return out.set(across*scale,height*scale,depth*scale).add(base)
    }
    const dot=(across:number,height:number,depth:number,radius:number,color:number,opacity=1)=>
      paint(point(this.local,across,height,depth),scale*radius,color,opacity*alpha)
    const curve=(segments:number, width:number, color:number, path:Curve, taper=0, opacity=1)=>{
      for(let index=0;index<=segments;index++) {
        const portion=index/segments
        path(portion,this.next)
        if(index) paint(this.first,scale*width*(1-taper+taper*sin(Math.PI*(index-.5)/segments)),color,opacity*alpha,this.next)
        this.first.copy(this.next)
      }
    }
    const band=(height:number,radius:number,color:number,tilt=0,thickness=.035)=>
      curve(steps*2,thickness,color,(unit,out)=>point(out,radius*cos(unit*turn),height+tilt*cos(unit*turn),radius*sin(unit*turn)))
    if(offset && !compact) {
      for(const side of [-1,1]) {
        const wake:Curve=(unit,out)=>point(out,-1+unit+.12*side*sin(unit*Math.PI),.11+.38*unit**3,
          .34*side*sin(unit*Math.PI)+.08*sin(time*7+unit*5))
        curve(steps,.074,mid,wake,1,.38)
        curve(steps,.023,bright,wake,1,.71)
      }
    }
    const star=(across:number,height:number,depth:number,radius:number)=>{
      dot(across,height,depth,radius,mid,.65)
      for(const angle of [0,Math.PI/2]) curve(4,radius*.22,bright,(unit,out)=>
        point(out,across+cos(angle)*(unit-.5)*radius*2,height+sin(angle)*(unit-.5)*radius*3,depth),1)
    }
    const wings=(height:number,droop:number)=>{
      for(const side of [-1,1]) for(let feather=0;feather<5;feather++) {
        const bend=(1-feather*.16)*(.64+.32*open)
        const sweep:Curve=(unit,out)=>point(out,side*(.16+unit*bend),height+unit*(.74-feather*.22-droop)+.15*sin(unit*Math.PI),.1-.27*unit)
        curve(7,.09,mid,sweep,.9)
        curve(7,.043,bright,sweep,1)
      }
    }
    if(floor && cast.method!=='aura') {
      switch(spell) {
        case 'frostburn': case 'burn': case 'aqua': case 'goop': {
          const flame=spell==='burn'||spell==='frostburn'
          for(const side of [-1,1]) {
            const drop:Curve=(unit,out)=>point(out,side*.55*pow(sin(unit*Math.PI),.68)*(1.19-unit)+
              (flame?.24*unit*sin(6*unit+time*4):0),.17+unit*1.45,.08)
            curve(steps,.12,mid,drop,.73)
            curve(steps,.039,bright,drop,.7)
            if(flame) curve(steps,.086,bright,(unit,out)=>point(out,side*.18*sin(unit*3.1),.25+.68*unit,.1),.84)
            else curve(steps,.056,bright,(unit,out)=>point(out,.62*cos(unit*Math.PI),.17+.13*side*sin(unit*Math.PI),.17),.84)
          }
          if(spell==='goop') for(let index=0;index<4;index++) dot(.58-.24*index,.44+.75*((time+index/4)%1),.07,.08,bright)
          return true
        }
        case 'terraform': case 'erupt': {
          for(let ridge=0;ridge<3;ridge++) {
            const crest=ridge===1?1.51:.93
            for(const side of [-1,1]) curve(7,.091,side===1?mid:bright,(unit,out)=>
              point(out,(ridge-1)*.47+side*.38*unit,crest-unit*(crest-.31),.19),.36)
          }
          if(spell==='erupt') for(let jet=0;jet<5;jet++) curve(9,.068,0xffb24a,(unit,out)=>
            point(out,(jet-2)*.32*unit,1.34+.43*sin(unit*2.6),.16),.88)
          return true
        }
        case 'freeze': case 'zap': {
          if(spell==='zap') {
            const points=[[-.02,.14],[.46,1.03],[-.14,.88],[.24,1.74],[-.46,.71],[.09,.79],[-.02,.14]]
            for(let index=1;index<points.length;index++) {
              const [left,bottom]=points[index-1], [right,top]=points[index]
              curve(4,.073,bright,(unit,out)=>point(out,left+(right-left)*unit,bottom+(top-bottom)*unit,.08))
            }
          } else for(let arm=0;arm<6;arm++) {
            const angle=arm*turn/6+time*.31
            curve(6,.059,mid,(unit,out)=>point(out,.77*unit*cos(angle),.91+.77*unit*sin(angle),.08))
            for(const side of [-1,1]) curve(4,.042,bright,(unit,out)=>point(out,.41*cos(angle)+.32*unit*cos(angle+side*.71),.91+.41*sin(angle)+.32*unit*sin(angle+side*.71),.13))
          }
          return true
        }
        case 'sprout': case 'fog': case 'gas': {
          if(spell==='sprout') {
            for(const side of [-1,1]) for(const edge of [-1,1]) curve(steps,.086,edge===1?bright:mid,(unit,out)=>
              point(out,side*(unit*.74+.16*edge*sin(unit*Math.PI)),.61+unit*.81-.16*edge*sin(unit*Math.PI),.07),.8)
            curve(6,.086,mid,(unit,out)=>point(out,0,.19+.63*unit,.09))
          } else if(spell==='gas') {
            curve(steps*2,.074,bright,(unit,out)=>point(out,.53*cos(unit*turn),1.21+.49*sin(unit*turn),.06))
            for(const side of [-1,1]) {
              curve(6,.117,0xeaff58,(unit,out)=>point(out,side*(.09+.26*unit),1.16+.14*unit,.17),.58)
              curve(6,.058,mid,(unit,out)=>point(out,side*(unit-.5)*1.31,.13+.6*unit,.07))
              for(const end of [-1,1]) dot(side*.65,.43+.3*end,.09,.096,bright)
            }
            for(let tooth=-1;tooth<=1;tooth++) dot(tooth*.17,.68,.07,.09,bright)
          } else for(let band=0;band<3;band++) curve(steps,.088,mid,(unit,out)=>point(out,1.52*unit-.76,.48+band*.36+.14*sin(6*unit+time*5+band),.08),.89)
          return true
        }
      }
    }
    switch(spell) {
      case 'animate': {
        const swing=.19*sin(time*9)
        const lift=.36+.44*open+.12*sin(time*11)
        for(let row=0;row<6;row++) {
          const width=.44-.11*(row/5)**3
          curve(8,.081,row===0||row===5?0xd7a056:0x96542b,(unit,out)=>point(out,(unit-.5)*width*2,lift+.104*row+swing*(unit-.5),.1))
        }
        for(const side of [-1,1]) {
          const level=lift+side*swing*.36
          curve(6,.056,0xffda88,(unit,out)=>point(out,side*.29,level+.48*unit,.24))
          curve(7,.088,0xb16e42,(unit,out)=>point(out,side*(.24+.22*unit),level-unit*(.31+side*swing),.12),.28)
          dot(side*.46,level-.31-side*swing,.23,.114,0xf2c586)
          dot(side*.14,level+.31,.28,.089,bright)
          for(let feather=0;feather<3;feather++) curve(9,.071,feather?mid:bright,(unit,out)=>point(out,
            side*(.4+unit*(.64-.11*feather)),level+.16+unit*(.39-.22*feather+swing)+.12*sin(unit*Math.PI),.07),.93)
        }
        dot(0,lift+.15,.29,.079,0xffdb78)
        if(!floor) band(.03,.36,mid,0,.031)
        return true
      }
      case 'fade': {
        for(const side of [-1,1]) {
          curve(steps,.076,0xbd9eff,(unit,out)=>point(out,(unit-.5)*1.49,.61+side*.32*(1-time)*sin(unit*Math.PI),.64),.9)
          for(let grain=0;grain<8;grain++) {
            const age=(time+grain*.23)%1
            dot(side*(.27+.5*age),.18+grain*.17,.12,.058*(1-age),bright)
          }
        }
        dot(0,.61,.65,.21*(1-time),mid)
        curve(9,.062,bright,(unit,out)=>point(out,unit-.5,.1+unit,.76),.84)
        return true
      }
      case 'enflesh': {
        const beat=.89+.15*sin(phase*turn*2)
        for(let row=0;row<9;row++) {
          const level=.24+.138*row
          const converted=MathUtils.smoothstep(time*1.52-row*.104,0,.42)
          const radius=.42*(1-converted)+converted*beat*(.23+.33*sin(row*.38))
          curve(8,.102,converted>.6?0xe88776:converted>.12?0xbb8771:0xabaeb3,(unit,out)=>point(out,
            (unit-.5)*radius*2,level+.13*converted*sin(unit*3+time*6),.02))
        }
        for(const side of [-1,1]) {
          const tissue:Curve=(unit,out)=>point(out,side*.43*beat*pow(sin(Math.PI*unit),.68),.35+unit*.98,.07)
          curve(steps,.108,0xc63c45,tissue,.38)
          curve(steps,.036,0xffba93,tissue,.66)
          for(let vein=0;vein<3;vein++) curve(8,.038,0xf58a68,(unit,out)=>point(out,
            side*(.1+.6*unit),.36+vein*.35+.18*sin(4*unit+vein),.14),.96)
        }
        curve(steps,.051,bright,(unit,out)=>point(out,(unit-.5)*1.5,.81+.4*sin(14*(unit-.5))*pow(sin(unit*Math.PI),12),.26),.4)
        return true
      }
      case 'morph': case 'mirage': {
        const mask=spell==='morph'
        if(mask) {
          const drift=.55*open
          for(const side of [-1,1]) {
            const center=side*drift*.67
            const height=1.03+side*.23
            const tint=side===1?0xffbf6a:0x9ccef9
            curve(steps*2,.081,tint,(unit,out)=>point(out,center+.43*cos(unit*turn),height+.48*sin(unit*turn),.11+side*.09))
            for(const eye of [-1,1]) curve(6,.068,tint,(unit,out)=>point(out,center+eye*(.09+.19*unit),height+.06+.07*unit,.23),.76)
            curve(9,.053,bright,(unit,out)=>point(out,center+(unit-.5)*.39,height-.19-side*.1*sin(unit*Math.PI),.27),.61)
          }
          return true
        }
        const copies=mask?1:2
        for(let copy=0;copy<copies;copy++) {
          const center=mask?0:(copy?1:-1)*(.49+.32*open)
          const tone=copy?0xe79afc:mid
          const radius=mask?.51:.37
          curve(steps*2,.068,tone,(unit,out)=>{
            const angle=unit*turn
            point(out,center+radius*cos(angle)*(.84+.21*sin(angle)),.93+.49*sin(angle)+.07*cos(angle*4),.11)
          })
          for(const side of [-1,1]) {
            curve(9,.073,bright,(unit,out)=>point(out,center+side*radius*(.16+.59*unit),.98+.1*unit-.075*sin(Math.PI*unit),.19),.86)
            if(mask) curve(10,.08,0xffb56f,(unit,out)=>point(out,side*(.38+.36*unit),1.17+.34*unit*unit,.16),.84)
            else curve(10,.055,tone,(unit,out)=>point(out,center+side*(.1+.39*unit),.47-.37*unit*unit,.12),.83)
          }
          curve(10,.043,bright,(unit,out)=>point(out,center+(unit-.5)*.37,.78-.07*sin(unit*Math.PI),.21),.79)
        }
        return true
      }
      case 'tempo': {
        for(const side of [-1,1]) {
          curve(steps,.064,bright,(unit,out)=>point(out,side*.46*cos(unit*Math.PI),.2+1.33*unit,.12),.39)
          curve(steps,.073,mid,(unit,out)=>point(out,.53*cos(unit*turn),.86+side*.69,.23*sin(turn*unit)),.24)
        }
        for(let grain=0;grain<8;grain++) {
          const fall=(time*2+grain/8)%1
          dot(.04*sin(grain*4),1.2-.84*fall,.13,.034,bright)
        }
        for(let row=0;row<4;row++) curve(5,.061,mid,(unit,out)=>point(out,(unit-.5)*(.69-.16*row),.29+row*.09,.1))
        return true
      }
      case 'kinesis': case 'disintegrate': {
        const crumble=spell==='disintegrate'
        const lift=crumble?.76:.6+.6*sin(time*Math.PI)
        const shift=crumble?-.21:1.06*(time-.5)
        for(let row=0;row<5;row++) for(let column=0;column<5;column++) {
          const age=crumble?Math.max(0,time*1.68+(row+column)*.112-.84):0
          if(age>=1) continue
          const loose=age*age
          const across=shift+.17*(column-2)+loose*(.58+.62*sin(row*17+column))
          const height=lift+row*.155-.33+.061*(column-2)+age*(.57+.39*sin(column*9+row))
          const size=.094*(1-age)
          const color=age>.23?0xc9badf:age>0?0xffce85:row===4?0xf0e4cc:column<2?0x856c62:0xb49b82
          curve(2,size,color,(unit,out)=>point(out,across+(unit-.5)*size*1.58,height+unit*.052,.08),.12)
          if(age>0) dot(across+.07,height+.11,.12,.046*(1-age),bright)
        }
        if(crumble) {
          curve(steps,.066,bright,(unit,out)=>point(out,-.71+.94*unit,1.51-.88*time-.26*unit+.08*sin(unit*15),.22),.8)
        } else for(const side of [-1,1]) {
          const orbit:Curve=(unit,out)=>point(out,shift+side*(.51+.23*sin(unit*Math.PI))-.42*(1-unit)**3,
            lift-.91+unit*1.37,.21)
          curve(steps,.072,mid,orbit,.92)
          curve(steps,.029,bright,orbit,.98)
          for(const edge of [-1,1]) curve(5,.049,bright,(unit,out)=>point(out,shift+side*.51+unit*(side*.23+edge*.15),lift+.46-unit*.26,.21),.47)
        }
        return true
      }
      case 'gust': {
        for(let gust=0;gust<3;gust++) {
          const start=.31+gust*.39
          const distance=.23+.26*sin(gust*4+time*5)
          const stream:Curve=(unit,out)=>point(out,-1.12+unit*(1.38+distance),start+.13*sin(unit*4+time*4),.19)
          const spiral:Curve=(unit,out)=>point(out,.26+distance+.21*sin(5*unit),start+.13*sin(4+time*4)+.19*(1-cos(5*unit)),.19)
          curve(steps,.079,mid,stream,.89)
          curve(steps,.036,bright,stream,.86)
          curve(steps,.044,bright,spiral,.6)
          dot(distance+.15,start+.28,.28,.05,0xb3dd88)
        }
        return true
      }
      case 'levitate': {
        for(const side of [-1,1]) {
          for(let arrow=0;arrow<2;arrow++) for(const edge of [-1,1]) {
            const rise=.44+arrow*.34+.23*sin(time*Math.PI)
            curve(7,.068,arrow?bright:mid,(unit,out)=>point(out,side*.68+edge*.21*unit,rise-.22*unit,.13),.51)
          }
          curve(9,.034,mid,(unit,out)=>point(out,side*.68,.08+unit*.42,.15),.83)
        }
        if(floor) {
          for(const side of [-1,1]) curve(steps,.118,bright,(unit,out)=>point(out,side*.21+.04*sin(unit*turn),.38+.84*unit,.06),.48)
        } else band(.07,.49,bright,0,.049)
        return true
      }
      case 'fear': {
        for(const side of [-1,1]) {
          curve(steps,.113,0xb484e8,(unit,out)=>point(out,side*.64*pow(sin(Math.PI*unit),.69),.12+1.52*unit,.08),.6)
          curve(steps,.096,0xff8c79,(unit,out)=>point(out,side*(.09+.35*unit),1.24-.23*unit,.19),.83)
          dot(side*.25,1.09,.28,.075,bright)
          curve(7,.043,mid,(unit,out)=>point(out,side*(.74+.22*unit),1.16+unit*.26,.04),.8)
        }
        curve(steps,.054,bright,(unit,out)=>point(out,.16*cos(turn*unit),.62+.29*sin(turn*unit),.19))
        return true
      }
      case 'knock': case 'guide': {
        const height=1.26+.12*sin(time*Math.PI)
        if(spell==='knock') {
          for(let row=0;row<4;row++) curve(6,.092,row===0?bright:mid,(unit,out)=>
            point(out,.55*(unit-.5),height-.13*row,.21),.33)
          curve(steps,.056,bright,(unit,out)=>point(out,.21*cos(unit*Math.PI)-open*.09*unit,
            height+.27*sin(unit*Math.PI)+open*.22*(1-unit),.19))
          dot(0,height-.16,.32,.075,dark)
          star(.32,height+.24,.18,.11)
        } else {
          for(const side of [-1,1]) curve(steps,.063,bright,(unit,out)=>point(out,(unit-.5)*1.13,
            height+side*.27*sin(Math.PI*unit)*open,.14-.19*cos(unit*turn)),.9)
          dot(0,height,.27,.21,mid)
          dot(.045*sin(time*8),height,.42,.118,dark)
          dot(-.048,height+.065,.51,.04,bright)
        }
        return true
      }
      case 'dispel': {
        for(let piece=0;piece<5;piece++) {
          const angle=piece*turn/5+time*.54
          const radius=.53+.43*time
          curve(steps,.066,mid,(unit,out)=>point(out,radius*cos(angle+.93*unit),.92+radius*sin(angle+.93*unit),.19),.64)
          const breakage=angle+.46
          dot(1.22*radius*cos(breakage),.92+1.22*radius*sin(breakage),.14,.055,bright)
        }
        for(const side of [-1,1]) curve(steps,.072,bright,(unit,out)=>point(out,side*(unit-.5)*1.21,.31+unit*1.22,.27),.86)
        return true
      }
      case 'apoplex': {
        const level=floor?1.09:.87
        for(const side of [-1,1]) {
          curve(steps,.124,0xff572f,(unit,out)=>point(out,side*(.11+.76*unit),level-.32+.66*unit**2,.38),.84)
          curve(9,.067,0xffef8a,(unit,out)=>point(out,side*(.16+.34*unit),level-.32+.14*unit,.44),.86)
          curve(steps,.094,mid,(unit,out)=>point(out,side*(.56+.29*sin(unit*3)),.13+unit*(.76+.32*sin(time*12)),.15),.87)
          for(let fang=0;fang<2;fang++) curve(6,.072,bright,(unit,out)=>point(out,side*(.13+.19*fang-.09*unit),level-.48-.26*unit,.48),.82)
        }
        return true
      }
      case 'color': {
        const rainbow=[0xff5376,0xff9834,0xffed72,0x5eff99,0x49c5ff,0xc77aff]
        for(const [index,color] of rainbow.entries()) {
          const angle=(index+.5)*Math.PI/6
          curve(steps,.136,color,(unit,out)=>point(out,(.14+.93*unit)*cos(angle),.29+(.14+unit*(floor?1.09:.66))*sin(angle),.24),.85)
          dot(1.06*cos(angle),.29+(floor?1.23:.8)*sin(angle),.26,.063,color)
        }
        star(0,.32,.4,.23)
        return true
      }
      case 'missile': {
        for(const beam of [-1,0,1]) {
          const path:Curve=(unit,out)=>point(out,beam*(.13+.68*unit**2),.11+unit*(beam?.81:1.32),.27)
          curve(steps,.1,mid,path,.89)
          curve(steps,.042,bright,path,.89)
          for(const side of [-1,1]) curve(7,.067,bright,(unit,out)=>point(out,beam*.81+unit*(side*.17-beam*.26),
            (beam?.92:1.43)-unit*(.29+side*beam*.17),.31),.77)
        }
        return true
      }
      case 'beast': {
        const rise=.17*open
        for(const side of [-1,1]) {
          curve(7,.078,mid,(unit,out)=>point(out,side*unit*.69,rise+1.02+.49*unit**4,.05),.56)
          curve(7,.073,mid,(unit,out)=>point(out,side*(.69-.14*unit),rise+1.51-.87*unit,.05),.31)
          curve(9,.093,mid,(unit,out)=>point(out,side*(.76-.76*unit),rise+.72-.57*unit**1.5,.08),.82)
          curve(6,.089,bright,(unit,out)=>point(out,side*(.12+.32*unit),rise+.63+.16*unit,.14),.9)
          curve(6,.048,bright,(unit,out)=>point(out,side*(.17-.17*unit),rise+.56-.36*unit,.24),.78)
        }
        dot(0,rise+.24,.21,.116,bright)
        return true
      }
      case 'polymorph': {
        const lift=floor?.58:.27
        for(const side of [-1,1]) {
          curve(steps,.083,bright,(unit,out)=>point(out,side*(.49+.37*unit),lift+.13+.87*sin(unit*2.52),.06),1)
          dot(side*.14,lift,.54,.176,mid)
          dot(side*.145,lift+.52,.54,.122,bright)
          dot(side*.42,lift+.32,.54,.114,bright)
        }
        dot(0,lift+.13,.55,.207,mid)
        return true
      }
      case 'hand': {
        const height=.73+.16*time
        const depth=.38
        for(let index=0;index<4;index++) {
          const across=(index-1.5)*.207
          const length=.62-.61*Math.abs(across)
          const finger:Curve=(unit,out)=>point(out,across*(1+.42*unit),height+.16+unit*length,
            depth+.16*unit*unit*open)
          curve(8,.087,mid,finger,.4)
          finger(1,this.next)
          paint(this.next,.051*scale,bright,alpha)
        }
        for(const side of [-1,1]) dot(side*.125,height,depth,.225,mid)
        dot(0,height+.1,depth,.228,bright,.68)
        curve(7,.091,bright,(unit,out)=>point(out,-.19-.32*unit,height-.11+.37*unit*unit,depth+.1*unit),.53)
        curve(8,.14,dark,(unit,out)=>point(out,0,height-.11-.42*unit,.34),.75)
        return true
      }
      case 'rust': {
        for(const side of [-1,1]) {
          for(let edge=0;edge<10;edge++) {
            const from=edge/10
            const pitted=side>0 && (edge===3||edge===6||edge===7)
            const flake=pitted?.32*time:0
            curve(4,.086,pitted?0xe88439:edge<3?0xcedfe1:0xc66032,(unit,out)=>{
              const portion=from+.1*unit
              point(out,side*(.59*(1-portion**3)+flake),1.49-1.23*portion-.18*(1-portion)**6-.64*flake,.12)
            })
          }
          curve(6,.062,0xcde0e4,(unit,out)=>point(out,side*.59*unit,1.55-.24*unit,.12))
        }
        for(let speck=0;speck<17;speck++) {
          const age=(time+speck*.29)%1
          dot(.41*sin(speck*3.7),1.21-.88*age,.22,.104*(1-age)+.025,speck%2?0xed843f:0x813e26)
        }
        return true
      }
      case 'forge': case 'junk': case 'mend': {
        const gather=spell==='forge'||spell==='mend'
        const loose=gather?1-time:time
        const fragments=10
        {
          const separated=spell==='junk'||spell==='mend'
          const steel=spell==='forge'?0xffb03b:0xa5dbfc
          for(const side of [-1,1]) {
            curve(7,.075,0xffbb55,(unit,out)=>point(out,side*.37*unit,.5+.08*unit*unit,.09),.52)
            for(let half=0;half<2;half++) curve(9,.065,steel,(unit,out)=>{
              const part=(unit+half)/2
              const split=spell==='junk'?.17+unit*.49:loose*.45
              point(out,side*.125*(1-Math.pow(part,5))+(half&&separated?split:0),.51+part*1.02+(half?.19*loose:0),.12)
            },.22)
          }
          curve(6,.082,0xae743b,(unit,out)=>point(out,0,.12+unit*.36,.12))
          star(0,.12,.14,.08)
          if(spell==='forge') for(let index=0;index<5;index++) star(.42*cos(index*2.4),.79+.73*((time+index*.23)%1),.24,.086)
        }
        for(let index=0;index<fragments;index++) {
          const angle=index*2.4+time*2.5
          const radius=.3+loose*(.48+.28*sin(index*7))
          const height=.27+index%4*.24+loose*.45+.13*sin(time*7+index)
          const across=radius*cos(angle), depth=radius*sin(angle)
          const extent=.046
          const chip:Curve=(unit,out)=>point(out,across+extent*cos(unit*turn),height+extent*sin(unit*turn),depth+.05*sin(angle+turn*unit))
          curve(5,extent*.68,mid,chip)
          dot(across,height,depth,extent,dark)
          dot(across,height+extent,depth,.038,bright)
        }
        if(spell==='mend') {
          for(const angle of [0,Math.PI/2]) curve(6,.068,0x83ffc5,(unit,out)=>point(out,-.47+.43*cos(angle)*(unit-.5),1+.43*sin(angle)*(unit-.5),.17))
        }
        if(gather) star(.19*loose,1.03,.32,.19*open)
        return true
      }
      case 'mute': {
        for(const side of [-1,1]) curve(steps,.064,0xe6b8fa,(unit,out)=>
          point(out,unit-.5,.91+side*.19*sin(unit*Math.PI),.16),.69)
        for(const side of [-1,1]) for(let index=0;index<3;index++) {
          const radius=(.27+.13*index)*(1.45-time)
          curve(steps,.053,0xb999e6,(unit,out)=>point(out,side*(.34+radius*sin(unit*Math.PI)),.94+radius*cos(unit*Math.PI),
            .2+.24*sin(unit*4+time*6)),.92)
        }
        curve(steps,.084,0xff938a,(unit,out)=>point(out,(unit-.5)*1.18,.26+1.38*unit,.53),.63)
        return true
      }
      case 'cure': case 'life': case 'bless': case 'hymn': {
        const revive=spell==='life'
        const level=.17+time*(revive?1.38:.44)
        if(spell==='cure' || revive) {
          for(let petal=0;petal<7;petal++) {
            const angle=petal*turn/7+time*.6
            for(const side of [-1,1]) {
              const leaf:Curve=(unit,out)=>{
                const reach=unit*(.25+.58*open), bend=.17*side*sin(Math.PI*unit)
                point(out,cos(angle)*reach+sin(angle)*bend,.08+unit*(.8-.48*open)+.09*sin(Math.PI*unit),sin(angle)*reach-cos(angle)*bend)
              }
              curve(7,.112,dark,leaf,.78)
              curve(7,.068,mid,leaf,.85)
              curve(7,.022,bright,leaf,1)
            }
          }
          if(revive) dot(0,.22,0,.19,0xffd264)
          else {
            for(const angle of [0,Math.PI/2]) curve(6,.089,0xf6ffd5,(unit,out)=>point(out,
              .59*cos(angle)*(unit-.5),.65+.59*sin(angle)*(unit-.5),.59*sin(angle)*(unit-.5)+.09))
            for(let mote=0;mote<9;mote++) {
              const age=(time+mote/9)%1
              const angle=mote*2.4
              const reach=.48+.62*age
              dot(reach*cos(angle),.18+age*.91,reach*sin(angle),.083*(1-age),age<.4?0x725884:bright)
            }
          }
          for(let index=0;index<5;index++) {
            const angle=index*turn/5+time*2
            star(.61*cos(angle),.3+((time+index*.37)%1)*1.25,.59*sin(angle),.104)
          }
        }
        if(spell==='hymn') {
          for(const side of [-1,1]) {
            curve(steps,.071,0xb3ffed,(unit,out)=>point(out,side*(.09+.55*unit),1.03-.16*sin(unit*Math.PI),.14),.89)
            for(let lash=0;lash<3;lash++) curve(4,.036,bright,(unit,out)=>point(out,side*(.23+lash*.14+.08*unit),.91-.13*unit,.16),.68)
            for(let spark=0;spark<4;spark++) {
              const age=(time+spark*.24)%1
              dot(side*(.36+.53*age),1.12+age*.53,.15,.094*(1-age),age<.42?0xff7861:0x97efe9)
            }
          }
          curve(steps,.066,bright,(unit,out)=>point(out,(unit-.5)*.8,.63-.21*sin(unit*Math.PI),.19),.93)
          curve(steps,.037,0xaaffed,(unit,out)=>point(out,(unit-.5)*1.72,.25+.07*sin(7*unit+time*5),.23),.92)
        } else if(spell!=='cure') {
          wings(revive?Math.min(.74,level):.61,.01)
          band(revive?1.48:1.56,.34,0xd1ebff,.04)
          star(0,.56,.48,.18)
        }
        break
      }
      case 'shrink': {
        for(const side of [-1,1]) for(let arrow=0;arrow<2;arrow++) {
          const x=side*(.83-.45*time+.22*arrow)
          for(const wing of [-1,1]) curve(7,.061,arrow?mid:bright,(unit,out)=>
            point(out,x+side*.2*unit,.36+wing*.19*unit,.33+.07*sin(unit*Math.PI)),.7)
        }
        band(.05,.8-.51*time,mid,.02,.044)
        break
      }
      case 'adhere': {
        for(let arm=0;arm<7;arm++) {
          const angle=arm*turn/7+.34
          const thread:Curve=(unit,out)=>{
            const distance=.22+.69*unit
            point(out,distance*cos(angle),.61*(1-unit)**2+.06,distance*sin(angle))
          }
          curve(10,.073,mid,thread,.61)
          thread(1,this.next)
          paint(this.next,.109*scale,bright,alpha)
          for(let arc=1;arc<=2;arc++) curve(9,.036,mid,(unit,out)=>{
            const around=angle+unit*turn/7
            const reach=.27+.31*arc-.13*sin(unit*Math.PI)
            point(out,reach*cos(around),.07,reach*sin(around))
          })
        }
        break
      }
      case 'hold': {
        const radius=.83-.33*open
        for(const side of [-1,1]) {
          const coil:Curve=(unit,out)=>{
            const angle=side*(unit*turn*1.34+time*2.1)
            point(out,cos(angle)*radius,.08+unit*.91,sin(angle)*radius)
          }
          curve(steps*2,.068,dark,coil)
          curve(steps*2,.031,mid,coil)
          for(let link=0;link<13;link++) {
            curve(8,.023,link%2?0xffdc94:bright,(unit,out)=>{
              coil((link+.5+.48*cos(unit*turn))/13,out)
              out.y+=scale*.07*sin(unit*turn)
            })
          }
        }
        dot(0,.51,radius,.155,0xf7b64a)
        dot(0,.52,radius+.11,.064,0x452449)
        break
      }
      case 'enchant': {
        for(const side of [-1,1]) {
          curve(steps,.067,0xffd472,(unit,out)=>point(out,side*.63*(1-unit),1.6-.74*unit**.65,.06),.49)
          curve(steps,.088,0xffc043,(unit,out)=>point(out,side*.37*sin(unit*Math.PI),.23+.79*unit,.19))
          curve(9,.112,0x7ee4ff,(unit,out)=>point(out,side*.13*sin(unit*Math.PI),.35+.56*unit,.25),.59)
          star(side*(.56+.12*sin(time*8)),.69+.29*side,.14,.134)
        }
        star(0,.65,.29,.16)
        return true
      }
      case 'ward': {
        const radius=.78
        for(let petal=0;petal<6;petal++) {
          const angle=petal*turn/6+time
          const arch:Curve=(unit,out)=>{
            const path=angle+unit*.8
            const width=radius*sin(.47+unit*2.66)
            point(out,width*cos(path),unit*1.5,width*sin(path))
          }
          curve(steps,.115,dark,arch,.84,.48)
          curve(steps,.039,mid,arch,.85)
        }
        for(const side of [-1,1]) {
          const rim:Curve=(unit,out)=>point(out,side*.4*pow(sin(Math.PI*unit),.62),.41+.84*unit,.64-.1*cos(unit*turn))
          curve(steps,.076,mid,rim,.55)
          curve(steps,.032,bright,rim,.6)
        }
        star(0,.9,.62,.22)
        break
      }
      case 'sleep': case 'moon': case 'light': case 'confuse': {
        const level=floor?.91:1.13+.16*sin(time*Math.PI)
        if(spell==='moon') {
          dot(0,level,.06,.38,0xb0dfff)
          dot(-.08,level+.05,.26,.26,bright)
          for(let ray=-2;ray<=2;ray++) curve(9,.032,mid,(unit,out)=>point(out,ray*(.1+.14*unit),level-.28-unit*.75,.08),.9)
        } else if(spell==='sleep') {
          const crescent:Curve=(unit,out)=>{
            const angle=.85+unit*4.34
            point(out,.29*cos(angle),level+.31*sin(angle),.06)
          }
          curve(steps,.132,mid,crescent,1)
          curve(steps,.087,0xfff5c0,crescent,1)
          curve(steps,.04,bright,(unit,out)=>point(out,(unit-.5)*.65,level-.47-.13*sin(unit*Math.PI),.2),.61)
          for(let lash=-1;lash<=1;lash++) curve(4,.03,bright,(unit,out)=>point(out,lash*(.14+.07*unit),level-.56-.18*unit,.2),.72)
        } else if(spell==='light') {
          dot(0,level,0,floor?.31:.53,mid,.35)
          dot(0,level,0,floor?.16:.29,bright)
          star(0,level,0,floor?.32:.5)
        }
        const confused=spell==='confuse'
        if(confused) {
          const spin:Curve=(unit,out)=>{
            const angle=turn*unit*1.57+time*5
            const radius=.08+.61*unit
            point(out,radius*cos(angle),level+.18*sin(angle),radius*sin(angle))
          }
          curve(steps*3,.048,mid,spin,.53)
          curve(steps*3,.019,bright,spin,.68)
        }
        for(let index=0;index<5;index++) {
          const angle=index*turn/5+time*(confused?7:2)
          star(.56*cos(angle),confused?level+.14*cos(angle):level-((time+.22*index)%1)*1.34,.51*sin(angle),confused?.13:.082)
        }
        if(spell==='moon') band(.06,.64,mid)
        break
      }
      case 'blink': {
        for(const side of [-1,1]) {
          curve(steps*2,.066,side>0?bright:mid,(unit,out)=>point(out,side*.69+.26*cos(turn*unit),.85+.71*sin(turn*unit),.05),.35)
          star(side*.69,1.36,.16,.135)
        }
        for(let dash=0;dash<5;dash++) star(((time+dash*.2)%1-.5)*1.41,.62+.08*sin(dash*1.7),.2,.084)
        return true
      }
      case 'raise': {
        for(const side of [-1,1]) {
          const level=.56+.74*time
          curve(steps,.099,0x84f6ce,(unit,out)=>point(out,side*(.62+.18*sin(6*unit+time*5)),level*unit,.19),.93)
          dot(side*.62,level,.21,.237,0x76d6c9)
          for(const eye of [-1,1]) dot(side*.62+.083*eye,level+.04,.39,.059,0x261536)
          curve(9,.055,bright,(unit,out)=>point(out,side*(.42+.54*unit),level-.34+.21*sin(unit*4),.12),.85)
        }
        return true
      }
      case 'portal': case 'shade': {
        const gate=spell==='portal'
        const vortex=spell==='shade'
        const height=1.36
        for(let arm=0;arm<3;arm++) {
          const spiral:Curve=(unit,out)=>{
            const angle=arm*turn/3+unit*turn*(gate?1.38:1.18)+time*(vortex?-3.4:4.5)
            const radius=gate?.76*(1-unit):.61+.12*cos(turn*unit)
            point(out,radius*cos(angle),gate?.83+sin(angle)*radius:unit*height,gate?-.2+unit*.24:radius*sin(angle))
          }
          curve(steps*2,vortex?.2:.114,dark,spiral,.96,.88)
          curve(steps*2,.055,mid,spiral,.96)
          curve(steps*2,.018,bright,spiral,1)
        }
        if(gate) {
          curve(steps*2,.035,0xffbd64,(unit,out)=>point(out,.77*cos(turn*unit),.83+.77*sin(turn*unit),-.2))
          star(0,.83,.12,.18)
        }
        break
      }
      case 'charm': case 'doom': case 'leech': {
        const level=floor?1.06:1.07+time*.31
        const heart:Curve=(unit,out)=>{
          const angle=turn*unit
          point(out,.39*pow(sin(angle),3),level+.026*(13*cos(angle)-5*cos(2*angle)-2*cos(3*angle)-cos(4*angle)),.18)
        }
        curve(steps*2,.112,dark,heart)
        curve(steps*2,.063,mid,heart)
        curve(steps*2,.023,bright,heart)
        if(spell==='doom') for(const side of [-1,1]) curve(9,.054,0xdf565d,(unit,out)=>point(out,side*(unit-.5),level+.42*sin((unit-.5)*2.6),.27),.84)
        if(spell==='leech') {
          for(const side of [-1,1]) curve(8,.073,0xffe2bb,(unit,out)=>point(out,side*(.21-.09*unit),level+.31-.43*unit,.31),.84)
          for(let index=0;index<7;index++) {
          if(floor||cast.field) {
            const drop=(time+index/7)%1
            dot(.37*sin(index*3.6),.69-drop*.62,.22,.115*(1-drop*.56),0xff6059)
            continue
          }
          const age=(time+index/7)%1
          this.local.lerpVectors(base,source,age)
          this.local.y+=.58*sin(age*Math.PI)
          paint(this.local,.098,0xff594b,alpha)
          }
        }
        break
      }
      default: return false
    }
    return true
  }
}