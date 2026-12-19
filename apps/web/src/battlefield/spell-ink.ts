import type { SpellVisual } from '@vagabond/domain/gm-combat-effect'

export const spellPixels = 48
export const spellFrames = 12
const gold = '#ffcb62', ice = '#87eaff', rose = '#ff859d', leaf = '#8dde94', lilac = '#cba3ff'
const coal = '#312139', snow = '#fffce0', brass = '#dc7739', ink = '#241d38'
const { sin, cos, PI, round } = Math
const turn = 2 * PI

export function drawSpell(ctx: CanvasRenderingContext2D, id: SpellVisual, phase: number, compact = false) {
  const progress = Math.max(0, Math.min(1, phase))
  const rise = Math.min(1, progress * 2.8)
  const pulse = sin(PI * progress), angle = progress * turn
  const peak = progress > .21 && progress < .48 ? snow : gold
  const spread = 4 + 12 * rise
  const line = (color: string, ...points: number[]) => {
    ctx.beginPath()
    for (let index = 0; index < points.length; index += 2) {
      const left = round(points[index]) + .5, top = round(points[index + 1]) + .5
      if (!index) ctx.moveTo(left, top)
      else ctx.lineTo(left, top)
    }
    ctx.strokeStyle = ink
    ctx.lineWidth = compact ? 5 : 3
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = compact ? 2.5 : 1
    ctx.stroke()
  }
  const arc = (color: string, left: number, top: number, width: number, height: number, start = 0, end = turn) => {
    const path: number[] = []
    for (let step = 0; step <= 16; step++) {
      const at = start + (end - start) * step / 16
      path.push(left + cos(at) * width, top + sin(at) * height)
    }
    line(color, ...path)
  }
  const gem = (color: string, left: number, top: number, radius = 2) => {
    line(color, left, top-radius, left+radius*.65, top, left, top+radius, left-radius*.65, top, left, top-radius)
    ctx.fillStyle = color
    ctx.fill()
  }
  const repeat = (count: number, paint: (index: number, step: number, cycle: number) => void) => {
    for (let index = 0; index < count; index++) paint(index, index * turn / count, (progress + index * .37) % 1)
  }
  const sides = [-1, 1]
  ctx.save()
  ctx.translate(spellPixels / 2, spellPixels / 2)
  if (compact) ctx.scale(.93,.93)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'square'
  switch (id) {
    case 'burn':
    case 'frostburn': {
      const cold = id === 'frostburn'
      if (cold) ctx.scale(1, -1)
      const tip = -4 - 17 * rise + 6 * progress
      const bend = 4 * sin(angle) + 6
      line(cold ? ice : '#ff862f', -6,10, -11,0, -6,3, -5,tip+10, bend,tip, bend-3,tip+8, 3,2, 10,-5, 9,7, 0,13, -6,10)
      ctx.fillStyle = cold ? '#386abc' : '#ce3824'
      ctx.fill()
      ctx.fillStyle = cold ? ice : '#ffae38'
      ctx.beginPath(); ctx.moveTo(-5,7); ctx.lineTo(-2,tip+8); ctx.lineTo(3,5); ctx.lineTo(6,2); ctx.lineTo(3,10); ctx.fill()
      gem(cold ? snow : peak,0,5,3+3*pulse)
      if (cold) for (const side of sides) {
        const base=-3+progress*10
        line(ice,9*side,base,15*side,base+13*rise,13*side,base-6,9*side,base)
        ctx.fillStyle='#b6f7ff'; ctx.fill()
      }
      else repeat(3, (_,step,cycle)=>gem(gold,8*cos(step)+cycle*9,4-cycle*23,1.3))
      break
    }
    case 'zap':
      line(ice, -10,-17, 6,-6, 0,-3, 12,4, 5,5, 10,17, -5,2, 0,0, -9,-7, -2,-8, -10,-17)
      ctx.fillStyle = progress<.32 ? snow : ice
      ctx.fill()
      line(snow, 4,-6, 11,-9, 15,-15+5*pulse)
      line(ice, -4,1, -13,1, -10,4, -17,8+6*rise)
      break
    case 'raise': {
      repeat(6, (_, step) => gem(brass, cos(step)*(19-14*rise), 13+4*sin(step)-4*progress, 1))
      for (const side of sides) line(leaf, side*11,14, side*8,8, side*12,5-15*rise, side*8,7-25*rise)
      const jaw = round(10-13*rise)
      line(ink,-7,jaw,-7,jaw-6,-3,jaw-10,3,jaw-10,7,jaw-6,7,jaw,4,jaw+1,4,jaw+5,-4,jaw+5,-4,jaw+1,-7,jaw)
      ctx.fillStyle=progress<.45 ? snow : '#b6d694'
      ctx.fill()
      ctx.fillStyle=ink
      for (const side of sides) {
        ctx.fillRect(side*4-1,jaw-5,3,4)
        ctx.fillRect(side*2,jaw+3,1,3)
      }
      ctx.fillRect(0,jaw,1,2)
      break
    }
    case 'ward':
      for (const side of sides) {
        const edge = side*(20-5*rise)
        const gap = side*(1-rise)*6
        line(ice, gap,-17, edge,-11, edge*.8,5, gap,17, gap,-17)
        ctx.fillStyle = side<0 ? '#4173d697' : '#93d7ff59'
        ctx.fill()
        line(peak, edge,-11, gap,-3, edge*.8,5)
      }
      gem(snow, 0,-3, 2+3*pulse)
      break
    case 'portal':
      arc(lilac, 0,0, 3+9*rise,18)
      arc(ice, 0,0, 2+7*rise,15, -angle,3.6-angle)
      arc(snow, 0,0, 3+9*rise,18, angle,angle+1.65)
      repeat(6, (_, step) => gem(ice,(6+9*rise)*cos(step+angle),18*sin(step+angle),1.7))
      break
    case 'adhere':
      repeat(3, (index) => {
        const top = index*6-6, sag = (1-pulse)*(5+index*2)
        line('#ccefa1',-18,top,-8,top+sag*.75,2,top+sag,11,top+sag*.6,18,top-2)
        gem(snow,index*4-5,top+sag,1.5)
      })
      break
    case 'amplify':
      repeat(3, (_, __, cycle) => arc(gold, -9,0, 5+cycle*24,6+cycle*14,-1.1,1.1))
      gem(peak,-10,0)
      break
    case 'animate': {
      const pivot = 11-13*rise+2*sin(2*angle)*pulse
      const tilt = 6*sin(PI*rise)
      for (const side of sides) {
        line(gold,side*10,-19,side*10,pivot+side*tilt)
        gem(peak,side*10,pivot+side*tilt)
      }
      line(brass,-10,pivot-tilt,10,pivot+tilt,6,pivot+tilt+5,-7,pivot-tilt+5,-10,pivot-tilt)
      if (compact) { ctx.fillStyle=gold;ctx.fill() }
      break
    }
    case 'apoplex':
      for (const side of sides) {
        const bend=side*(11+4*sin(2*angle))
        line(compact ? '#ffac9c' : '#ff505d',side*4,-4,side*9,-10,bend,-3,side*18,-11)
        if (compact) {
          line(snow,side*18,-11,bend,-3,side*20,-4,side*18,-11)
          ctx.fillStyle=rose;ctx.fill()
        }
      }
      break
    case 'aqua':
      arc(ice,0,12-12*rise,17,5,0,PI)
      line(snow,-17,12,-8,9-5*rise,-4,7-15*rise,4,6-20*rise,12,8-18*rise,13,9-12*rise,8,6-11*rise,6,10-10*rise,12,12)
      ctx.fillStyle='#489ac8ae';ctx.fill()
      arc(ice,0,12,12*pulse+3,3,angle,angle+4)
      break
    case 'babble':
      repeat(compact ? 3 : 4, (index, step, cycle) => {
        const left = 13*cos(step+angle), top = 5-19*cycle
        line(compact ? snow : index%2 ? rose : lilac,left-3,top,left,top-4,left+4,top,left,top+1,left-2,top+4)
        if (compact) { ctx.fillStyle=lilac;ctx.fill() }
      })
      break
    case 'beast':
      repeat(4, (index) => {
        if (index > rise*4) return
        const left = index%2 ? 6 : -6, top = 14-index*8
        gem(brass,left,top,3)
        for (const side of sides) gem(gold,left+side*3,top-4,1)
      })
      break
    case 'bless':
      repeat(3, (_, step) => line(gold,cos(step)*15,13,8*sin(step+angle),0,-6*cos(step+angle),-6,0,-13))
      gem(peak,0,-13,4)
      break
    case 'blink':
      for (const side of sides) line(lilac,0,-19,side*7*pulse,0,0,19)
      break
    case 'charm':
      for (const side of sides) line(rose,0,12,side*13,-1,side*12,-9,side*6,-12,0,-6,side*4*pulse,0,0,5)
      break
    case 'color':
      ;[rose,gold,leaf,ice,lilac].forEach((color,index) => line(color,0,3,(index-2)*8,-6-8*pulse,(index-2)*6+3,-7,0,3))
      break
    case 'confuse':
      repeat(3,(index,step) => {
        const at = step+sin(angle+index)*1.4
        ctx.save(); ctx.rotate(at); arc(lilac,0,0,13,13,-.85,0); line(ice,9,-2,13,3,16,-3); ctx.restore()
      })
      break
    case 'cure':
      arc(leaf,0,15-29*progress,14,5,0,PI)
      repeat(5, (_,step,cycle) => gem(leaf,cos(step)*12,7-24*cycle,1.5))
      break
    case 'morph':
      line(lilac,-13,-16,1,-8+6*pulse,13,-16,8,10,0,17,-9,10,-13,-16)
      line(snow,-9,-4,-4,0,0,-3,5,0,9,-4)
      break
    case 'disintegrate':
      line(ice,-14,-16+32*progress,-4,-14+32*progress,1,-18+32*progress,12,-16+32*progress)
      repeat(5,(index,_,cycle) => gem(lilac,index*5-10,28*progress-11-cycle*8,1))
      break
    case 'dispel':
      repeat(5,index=>{
        const top=index*6-12, gap=-13+26*progress-top*.4
        if (gap>-10) line('#968fa5',-16,top,gap-6,top)
        if (gap<10) line('#dedee7',gap+6,top,16,top)
        gem(snow,gap,top,1.4)
      })
      break
    case 'doom':
      arc(rose,0,-8,8,8,angle,angle+5.3); ctx.fillStyle=coal; ctx.fill()
      repeat(9,(_,step) => line(rose,9*cos(step),-8+9*sin(step),spread*cos(step),-8+spread*.78*sin(step)))
      break
    case 'enchant':
      for (const side of sides) line(lilac,-12,14,side*4,side*3,12,-14)
      gem(peak,12,-14,2+4*pulse)
      break
    case 'enflesh':
      for (const side of sides) {
        const corner=side*(14-6*rise)
        line(rose,0,15,corner,6,side*5,1,side*10,-12*rise)
        line(peak,corner,6,side*16,3-10*rise)
        arc(rose,0,10-21*rise,12,4,side===1 ? 0 : PI*.5,side===1 ? PI*.5 : PI)
      }
      break
    case 'erupt':
      line(brass,-19,11,-10,6,-6,10,0,1,7,9,13,4,19,8)
      repeat(6,(_,step,cycle) => gem(gold,cos(step)*16*rise,7-24*sin(cycle*PI),2))
      break
    case 'fade':
      repeat(29,(index,step) => gem(lilac,cos(step)*(16-12*progress),sin(step)*17,1+(index%2)*.6))
      break
    case 'fear':
      for (const side of sides) line('#dc90ff',side*4,-4,side*19,-16*rise,side*10,-2,side*18,4,side*7,5)
      break
    case 'fog':
      for (const side of sides) {
        const drift=side*6*cos(angle), base=9+side*4
        arc('#d3deea',drift,base,13,4,PI,turn+.6)
        ctx.fillStyle='#b4cee665';ctx.fill()
        line(snow,drift-10,base+1,drift+4,base+1)
      }
      break
    case 'forge':
      line(brass,-14,-8,15,-8,11,-2,5,0,4,7,10,12,-12,12,-6,7,-6,0,-12,-2,-14,-8)
      repeat(4,index=>{
        if (rise*4<=index) return
        const width=[9,4,5,11][index], top=10-index*5
        line(peak,-width,top,width,top)
      })
      for (const side of sides) gem(gold,7+side*8*rise,-9-9*pulse,2)
      break
    case 'freeze':
      repeat(6,(_,step) => {
        ctx.save();ctx.rotate(step);line(ice,0,0,0,spread,-4,spread-5);line(snow,0,spread-4,5,spread-8);ctx.restore()
      })
      break
    case 'gas':
      repeat(5,(_,step,cycle) => { arc('#cbdf63',11*cos(step),11-cycle*23,3+cycle*5,3+cycle*5);ctx.fillStyle='#93a94958';ctx.fill() })
      break
    case 'goop':
      repeat(5,(index,_,cycle) => { gem('#c7ef52',index*7-14,cycle*24-13,3);arc(leaf,index*7-14,12,5,2,0,PI) })
      break
    case 'guide':
      repeat(4,(index,step) => {
        const tip=10+(6-index)*(1-rise)
        ctx.save();ctx.rotate(step)
        line(gold,20,0,tip,0,tip+4,4,tip,0,tip+4,-4)
        ctx.restore()
      })
      break
    case 'gust':
      repeat(3,(index,_,cycle) => {line(ice,-19+cycle*10,index*8-6,10,index*8-8);arc(snow,10,index*8-11,4,3,-PI,PI*.5)})
      break
    case 'hand':
      line(gold,-8,8,-15,-4,-12,-6,-6,0,-7,-7,8,-7,8,8,3,14,-5,13,-8,8)
      ctx.fillStyle='#ad713ab0';ctx.fill()
      repeat(4,index=>{
        const joint=(index-1.5)*(4+3*pulse), tip=-14-4*pulse+index%2*3
        line(peak,index*4-6,-7,joint,tip+4,joint*(1.2-.42*progress),tip+5*progress**2)
      })
      break
    case 'hold':
      for (const side of sides) for (const end of sides) line(ice,side*6,end*13,side*(19-9*rise),end*13,side*(19-9*rise),end*5)
      break
    case 'hymn':
      repeat(3,(index,step) => {
        const top=index*8-8, wave=sin(angle+step)*6*(1-progress)
        line(gold,-17,top,-9,top-wave,0,top,9,top+wave,17,top)
        gem(peak,9,top+wave,2.4)
      })
      break
    case 'junk':
      repeat(6,(_,step,cycle) => { const left=cos(step)*13,top=cycle*26-12;line(brass,left-3,top,left,top+3,left+3,top-2) })
      break
    case 'kinesis':
      repeat(3,(index) => { const left = index*7+rise*14-18;line(lilac,left,-9,left+5,0,left,9) })
      break
    case 'knock':
      arc(gold,0,0,15,15,-1.4+angle,2.8+angle)
      repeat(3,(index) => { const top = (index-1)*8*(1-rise);line(brass,index*7-7,top-7,index*7-7,top+4);gem(peak,index*7-7,top,2) })
      break
    case 'leech':
      repeat(5,(_,step,cycle) => gem('#d84c74',cos(step)*spread,9-cycle*24,3))
      break
    case 'levitate':
      for (const side of sides) line(lilac,side*8,14,side*8,3-19*rise,side*5,8-19*rise)
      arc(ice,0,15,spread,3)
      break
    case 'life': {
      const beat = Math.abs(sin(angle)) ** 2
      const tip = -3-11*beat
      line(leaf,-18,0,-8,0,-5,6,0,tip,5,8,8,0,18,0)
      ctx.strokeStyle = ink
      ctx.lineWidth = 7
      ctx.stroke()
      ctx.strokeStyle = beat > .58 ? snow : leaf
      ctx.lineWidth = 3
      ctx.stroke()
      if (beat > .38) gem(gold,0,tip,4)
      break
    }
    case 'light':
      repeat(8,(index,step) => line(peak,4*cos(step),4*sin(step),spread*cos(step)*(index%2?.6:1),spread*sin(step)*(index%2?.6:1)))
      gem(snow,0,0,5)
      break
    case 'mend':
      for (const side of sides) {
        const gap=side*(3+10*(1-rise))
        line(brass,gap,-15,gap+3,-6,gap-2,3,gap+2,13)
      }
      repeat(5,index=>{
        if (progress*7<index) return
        const top=index*6-14
        line(peak,-4,top,5,top+4)
      })
      gem(snow,0,progress*30-15,3)
      break
    case 'mirage':
      repeat(7,(index,step) => {
        const left=6*cos(angle+step)*(1-progress), width=[4,7,6,12,9,8,11][index]
        const top=index*5-15
        line(ice,left-width,top,left-width*.4,top-1)
        line(lilac,left+width*.4,top,left+width,top+1)
      })
      break
    case 'missile':
      line(lilac,-16,11,0,-3,15,-13,5,1,-16,11);gem(snow,6+8*rise,-6-6*rise,3)
      break
    case 'moon':
      arc(ice,0,-3,12,12,.7+progress,5+progress);arc(snow,5,-5,10,9,1+progress,4.4+progress);arc(ice,0,13,spread,3)
      break
    case 'mute':
      repeat(3,(index) => arc('#d4cdea',0,0,7+index*5,(1-rise)*(6+index*4)+1))
      for (const side of sides) line(lilac,side*17,-5*rise,side*17,5*rise)
      break
    case 'polymorph':
      repeat(4,(_,step) => arc(leaf,cos(step+angle)*9,sin(step+angle)*9,10-7*pulse,9-6*pulse))
      break
    case 'rust':
      repeat(5,(index,step,cycle) => {
        const left=14*cos(step)*rise, top=10*sin(step)*rise
        line(brass,0,0,left*.4,top*.7,left,top)
        arc('#ed9945',left,top,2+index%3,2+index%2)
        ctx.fillStyle='#713124';ctx.fill()
        gem(brass,left+cycle*3,top+cycle*8,1.4)
      })
      break
    case 'shade':
      repeat(9,(_,step) => line('#937da9',18*cos(step),18*sin(step),(18-14*rise)*cos(step+.5),(18-14*rise)*sin(step+.5)))
      break
    case 'shrink': {
      const width = 17-3*Math.floor(progress*4)
      for (const side of sides) line(lilac,side*width,16,side*width,16-width*2,0,16-width*2)
      break
    }
    case 'sleep':
      arc(lilac,0,-6,13,7,0,PI)
      arc(snow,0,-6,13,7*(2*progress-1),0,PI)
      for (const side of sides) line(compact ? snow : lilac,side*8,0,side*11,(compact ? 8 : 5)*rise)
      gem(ice,9,2-14*progress);gem(lilac,-12,6-14*progress,1)
      break
    case 'speak':
      for (const side of sides) {arc(ice,side*10,side*7*(1-rise),7,6);line(snow,side*10,6,side*6,11,side*6,5)}
      break
    case 'sprout':
      for (const side of sides) {line(leaf,0,16,side*3,6,side*11,8-20*rise,side*6,12-19*rise);gem(leaf,side*12,8-20*rise,3)}
      break
    case 'tempo':
      repeat(12,(_,step) => {
        const at=step+.48*sin(step-angle*progress)
        line(gold,14*cos(at),14*sin(at),18*cos(at),18*sin(at))
      })
      line(peak,-7,-5,0,0,12*sin(angle*progress),-12*cos(angle*progress))
      gem(gold,0,0,2)
      break
    case 'terraform':
      repeat(4,(index) => {const top=13-index*8*rise;line(brass,-18,top,-9,top-4,4,top-4,13,top,18,top)})
      break
    case 'truth':
      line(ice,-18,0,-9,10*(1-rise),0,-12*(1-rise),9,6*(1-rise),18,0);gem(snow,0,0,5)
      break
    default: id satisfies never
  }
  ctx.restore()
}