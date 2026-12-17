import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import type { Pose } from './gm-impact-pose'
import { tempo, transient, unit } from './gm-living'
import { magicFrame } from './gm-vfx'

const shots = {
  bow: [
    'abbb...............aa...',
    '.abbb..............aca..',
    'adddddddddddddddddcceca.',
    '.abbb..............aca..',
    'abbb...............aa...',
  ],
  bolt: [
    'aba..........aa...',
    'abba........acca..',
    'addddddddddacccca.',
    'abba........acca..',
    'aba..........aa...',
  ],
  card: ['aaaaaaa','aeeeeea','abeeeea','aeebeea','aebbbea','aeebeea','aeeeeba','aeeeeea','aaaaaaa'],
  bullet: ['...ddddddddccce','eeeeeeeeeeeeeee','...ddddddddccce'],
}
const palette:Record<string,string> = {a:'#211829',b:'#d83b40',c:'#adcddd',d:'#d29550',e:'#ffefbc'}

export function launch(grid:HTMLElement, event:CombatEffect, from:Pose, to:Pose, release:number) {
  const shot = event.gesture === 'cast' ? 'missile' : event.gesture
  if (shot!=='bow' && shot!=='bolt' && shot!=='card' && shot!=='bullet' && shot!=='missile') return release
  const factor = tempo(grid), cell = unit(grid)
  const dx = to.chest.x-from.cast.x, dy = to.chest.y-from.cast.y-(event.result==='miss' ? .58*to.height : 0)
  const angle = Math.atan2(dy,dx)
  const touch = shot === 'missile' && (event.delivery === 'touch' || from.id === to.id)
  const duration = (touch ? 140 : shot==='bullet' ? 150 : Math.min(345,150+Math.hypot(dx,dy)/cell*22))*factor
  const c = document.createElement('canvas')
  c.className = 'gm-projectile'
  c.dataset.prop = shot==='bow' ? 'arrow' : shot
  if (event.visual) c.dataset.visual=event.visual
  if (shot==='missile') magicFrame(c,event.visual==='frostburn'?'fire':event.damageType)
  else {
    const ink = shots[shot]
    c.width = ink[0].length
    c.height = ink.length
    const ctx = c.getContext('2d')!
    ink.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if (ch!=='.') {ctx.fillStyle=palette[ch];ctx.fillRect(x,y,1,1)}
    }))
  }
  const span = shot==='card' ? .2 : shot==='bolt' ? .43 : shot==='bullet' ? .35 : .64
  Object.assign(c.style, {left:from.cast.x+'px', top:from.cast.y+'px', width:Math.max(7,cell*span)+'px'})
  transient(grid,c,duration+release)
  const spin = shot==='card' ? 540 : 0
  c.animate([{transform:'rotate('+angle+'rad)'},{transform:'translate('+(touch ? 0 : dx)+'px,'+(touch ? 0 : dy)+'px) rotate('+(angle+spin*Math.PI/180)+'rad)'}],
    {duration,delay:release,fill:'both'}).onfinish=()=>c.remove()
  c.animate([{opacity:0},{opacity:1}],{duration:1,delay:release,fill:'backwards'})
  if (shot==='bullet') {
    const flash = document.createElement('canvas')
    magicFrame(flash,'fire',true)
    flash.className = 'gm-projectile'
    flash.dataset.prop = 'flash'
    Object.assign(flash.style,{left:c.style.left,top:c.style.top,width:cell*.4+'px'})
    transient(grid,flash,release+duration)
    flash.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0}],{duration,delay:release,fill:'both'})
  }
  return touch ? release : duration + release
}
