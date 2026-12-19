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

export function projectile(event: CombatEffect, from: Pick<Pose, 'cast' | 'id'>, to: Pick<Pose, 'chest' | 'height' | 'id'>, cell: number) {
  const shot = event.gesture === 'cast' ? 'missile' : event.gesture
  if (shot!=='bow' && shot!=='bolt' && shot!=='card' && shot!=='bullet' && shot!=='missile') return
  const dx = to.chest.x-from.cast.x, dy = to.chest.y-from.cast.y-(event.result==='miss' ? .58*to.height : 0)
  const angle = Math.atan2(dy,dx)
  const touch = shot === 'missile' && (event.delivery === 'touch' || from.id === to.id)
  const duration = touch ? 140 : shot==='bullet' ? 150 : Math.min(345,150+Math.hypot(dx,dy)/cell*22)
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
  const flash = shot === 'bullet' ? document.createElement('canvas') : undefined
  if (flash) magicFrame(flash, 'fire', true)
  return { canvas: c, flash, span, angle, dx, dy, touch, duration, spin: shot === 'card' ? 3 * Math.PI : 0 }
}

export function launch(grid:HTMLElement, event:CombatEffect, from:Pose, to:Pose, release:number) {
  const cell = unit(grid)
  const plan = projectile(event, from, to, cell)
  if (!plan) return release
  const { canvas: c, flash, span, angle, dx, dy, touch, spin } = plan
  const duration = plan.duration * tempo(grid)
  Object.assign(c.style, {left:from.cast.x+'px', top:from.cast.y+'px', width:Math.max(7,cell*span)+'px'})
  transient(grid,c,duration+release)
  c.animate([{transform:'rotate('+angle+'rad)'},{transform:'translate('+(touch ? 0 : dx)+'px,'+(touch ? 0 : dy)+'px) rotate('+(angle+spin)+'rad)'}],
    {duration,delay:release,fill:'both'}).onfinish=()=>c.remove()
  c.animate([{opacity:0},{opacity:1}],{duration:1,delay:release,fill:'backwards'})
  if (flash) {
    flash.className = 'gm-projectile'
    flash.dataset.prop = 'flash'
    Object.assign(flash.style,{left:c.style.left,top:c.style.top,width:cell*.4+'px'})
    transient(grid,flash,release+duration)
    flash.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0}],{duration,delay:release,fill:'both'})
  }
  return touch ? release : duration + release
}
