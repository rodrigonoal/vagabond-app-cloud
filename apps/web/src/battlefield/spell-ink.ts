import type { SpellVisual } from '@vagabond/domain/gm-combat-effect'

export const spellPixels = 48
export const spellFrames = 12
const gold = '#ffcb62', ice = '#87eaff', rose = '#ff859d', leaf = '#8dde94', lilac = '#cba3ff'
const coal = '#312139', snow = '#fffce0', brass = '#dc7739', ink = '#241d38'
const { sin, cos, PI, round } = Math
const turn = 2 * PI

export function drawSpell(ctx: CanvasRenderingContext2D, id: SpellVisual, phase: number) {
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
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = 1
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
  ctx.lineJoin = 'round'
  ctx.lineCap = 'square'
  switch (id) {
    case 'burn':
    case 'frostburn': {
      const cold = id === 'frostburn'
      if (cold) ctx.scale(1, -1)
      const tip = 7 - 28 * rise + 6 * progress
      const bend = 4 * sin(angle) + 5
      line(cold ? ice : '#ff862f', -6,10, -10,1, -4,6, -6,tip+8, bend,tip, bend-4,tip+9, 5,3, 10,-4, 8,8, 0,13, -6,10)
      ctx.fillStyle = cold ? '#386abc' : '#ce3824'
      ctx.fill()
      ctx.fillStyle = cold ? ice : '#ffae38'
      ctx.beginPath(); ctx.moveTo(-5,7); ctx.lineTo(-2,tip+8); ctx.lineTo(3,5); ctx.lineTo(6,2); ctx.lineTo(3,10); ctx.fill()
      line(cold ? snow : peak,-2,8,0,tip+14,2,7,0,10)
      if (cold) for (const side of sides) {
        const base=1+progress*7
        line(ice,8*side,base,15*side,base+11*rise,12*side,base-4,8*side,base)
        ctx.fillStyle='#b6f7ff'; ctx.fill()
      }
      else repeat(3, (_,step,cycle)=>gem(gold,8*cos(step)+cycle*9,4-cycle*23,1.3))
      break
    }
    case 'zap':
      line(ice, -8,-17, 4,-8, -3,-4, 8,2, 2,5, 10,17)
      line(snow, 4,-8, 11,-9, 15,-15+5*pulse)
      line(ice, -3,-4, -13,1, -10,4, -17,8+6*rise)
      gem(snow, 7,2, 1+pulse*3)
      break
    case 'raise':
      repeat(6, (_, step) => gem(brass, cos(step)*(19-14*rise), 13+4*sin(step)-4*progress, 1))
      for (const side of sides) line(leaf, side*11,14, side*8,8, side*12,5-15*rise, side*8,7-25*rise)
      line('#d1f0ba', -5,9-16*rise, -4,4-16*rise, 0,2-16*rise, 5,5-16*rise, 5,10-16*rise, 2,9-16*rise, 0,13-16*rise, -2,9-16*rise, -5,9-16*rise)
      break
    case 'ward':
      for (const side of sides) {
        const edge = side*(20-6*rise)
        line(ice, 0,-16, edge,-10, edge*.8,5, 0,17, 0,-16)
        ctx.fillStyle = '#608bfa4a'
        ctx.fill()
        line(peak, edge,-10, 0,-3, edge*.8,5)
      }
      gem(snow, 0,-3, 2+3*pulse)
      break
    case 'portal':
      arc(lilac, 0,0, 3+8*rise,18)
      arc(ice, 0,0, 2+6*rise,15, -angle,4-angle)
      repeat(8, (_, step) => line(snow, 12*cos(step+angle),19*sin(step+angle),15*cos(step+angle),20*sin(step+angle)))
      break
    case 'adhere':
      repeat(4, (index, _, cycle) => line('#ccefa1', -17,index*4-8, -4,cycle*6+index*4-9, 5,index*4-7+pulse*5, 17,index*4-10))
      break
    case 'amplify':
      repeat(3, (_, __, cycle) => arc(gold, -9,0, 5+cycle*24,6+cycle*14,-1.1,1.1))
      gem(peak,-10,0)
      break
    case 'animate':
      for (const side of sides) line(gold,side*9,-19,side*8,9-12*rise+side*4*pulse,0,12-12*rise)
      break
    case 'apoplex':
      for (const side of sides) line('#ff505d',side*4,-4,side*9,-10,side*(11+4*sin(2*angle)),-3,side*18,-11)
      break
    case 'aqua':
      repeat(3, (index, _, cycle) => arc(ice,0,9-19*rise+index*4,16-cycle*4,4,0,PI))
      line(snow,-14,6-12*rise,-3,-9*rise,4,-13*rise,10,-8*rise,6,-6*rise)
      break
    case 'babble':
      repeat(4, (index, step, cycle) => {
        const left = 13*cos(step+angle), top = 5-19*cycle
        line(index%2 ? rose : lilac,left-3,top,left,top-4,left+4,top,left,top+1,left-2,top+4)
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
      repeat(6,(index) => line('#dedee7',-15+20*progress,index*5-13,16-10*progress,index*5-15))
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
      repeat(4,(index,_,cycle) => line(rose,index*7-12,12,index*7-8,-12*rise,index*7-11,-12*rise-5*cycle))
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
      repeat(4,(index,step) => arc('#d3deea',8*cos(angle+step),6+index*3,11,3,PI,turn+.8))
      break
    case 'forge':
      repeat(4,(index) => line(brass,-11,12-index*6*rise,8,12-index*6*rise,14,9-index*6*rise))
      gem(peak,13,-11,3)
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
      repeat(4,(_,step) => line(gold,(20-6*rise)*cos(step),(20-6*rise)*sin(step),9*cos(step),9*sin(step)))
      break
    case 'gust':
      repeat(3,(index,_,cycle) => {line(ice,-19+cycle*10,index*8-6,10,index*8-8);arc(snow,10,index*8-11,4,3,-PI,PI*.5)})
      break
    case 'hand':
      line(gold,-8,8,-15,-4,-12,-6,-6,0,-7,-7,8,-7,8,8,3,14,-5,13,-8,8)
      repeat(4,(index) => line(peak,index*4-6,-7,(index-1.5)*(4+3*pulse),-14-4*pulse+index%2*3))
      break
    case 'hold':
      for (const side of sides) for (const end of sides) line(ice,side*6,end*13,side*(19-9*rise),end*13,side*(19-9*rise),end*5)
      break
    case 'hymn':
      repeat(4,(index,step) => line(gold,-15,index*6-8,0,index*6-8+sin(angle+step)*6*(1-progress),15,index*6-8))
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
      repeat(6,(index) => line(peak,-10+6*rise,index*5-15,10-6*rise,index*5-11))
      break
    case 'mirage':
      repeat(8,(index,step) => {const left = 6*cos(angle+step)*(1-progress);line(ice,left-11,index*4-14,left+11,index*4-14)})
      break
    case 'missile':
      line(lilac,-16,11,0,-3,15,-13,5,1,-16,11);gem(snow,6+8*rise,-6-6*rise,3)
      break
    case 'moon':
      arc(ice,0,-3,12,12,.7+progress,5+progress);arc(snow,5,-5,10,9,1+progress,4.4+progress);arc(ice,0,13,spread,3)
      break
    case 'mute':
      repeat(3,(index) => arc('#d4cdea',0,0,7+index*5,(1-rise)*(6+index*4)+1))
      break
    case 'polymorph':
      repeat(4,(_,step) => arc(leaf,cos(step+angle)*9,sin(step+angle)*9,10-7*pulse,9-6*pulse))
      break
    case 'rust':
      repeat(6,(index,step,cycle) => {const left=cos(step)*12;line(brass,left,-9,left+4,index-5,left-1,cycle*15);gem('#c66834',left+4,cycle*17,1)})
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
      arc(lilac,0,-6,13,7,0,PI);arc(snow,0,-6,13,7,-PI*(1-rise),PI*rise)
      gem(ice,9,2-14*progress);gem(lilac,-12,6-14*progress,1)
      break
    case 'speak':
      for (const side of sides) {arc(ice,side*10,side*7*(1-rise),7,6);line(snow,side*10,6,side*6,11,side*6,5)}
      break
    case 'sprout':
      for (const side of sides) {line(leaf,0,16,side*3,6,side*11,8-20*rise,side*6,12-19*rise);gem(leaf,side*12,8-20*rise,3)}
      break
    case 'tempo':
      repeat(12,(_,step) => line(gold,13*cos(step),13*sin(step),16*cos(step),16*sin(step)))
      line(peak,-6,0,0,0,10*sin(angle*progress),-10*cos(angle*progress))
      break
    case 'terraform':
      repeat(4,(index) => {const top=13-index*8*rise;line(brass,-18,top,-9,top-4,4,top-4,13,top,18,top)})
      break
    case 'truth':
      line(ice,-18,0,-9,10*(1-rise),0,-12*(1-rise),9,6*(1-rise),18,0);gem(snow,0,0,3)
      break
    default: id satisfies never
  }
  ctx.restore()
}