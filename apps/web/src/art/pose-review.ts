import type { Gesture } from '@vagabond/domain/gm-combat-effect'
import { registerGesture } from './gesture'
import { miniature,nativeSize } from './miniature'
import { pixels,portraitHeight } from './pixels'
import { impactPose } from '../sheet/gm-impact-pose'
import { performGesture } from '../sheet/gm-gesture'
import { actors, variants, views, originalGear, paintPose, studyWidth, studyHeight,
  type Actor, type Study, type Compact, type View, type Variant } from './body-poses'

const subjects = import.meta.glob<Study>('./atlas/pose-*.json',{import:'default',eager:true})
const wardrobes = import.meta.glob<Compact>('./atlas/compact-*.json',{import:'default',eager:true})
const available = actors.filter(id=>wardrobes['./atlas/compact-'+id+'.json'])
const names:Record<Actor,string>={human:'Human',orc:'Orc',dwarf:'Dwarf',harpy:'Harpy'}
const options={a:'A · Original height',b:'B · 2 px shorter',c:'C · 4 px shorter'}
const titles:Record<View,string>={unarmed:'Unarmed', sword:'Sword',shield:'Sword & shield',axe:'Two-handed axe',strike:'Sword strike',punch:'Punch',cast:'Spellcasting'}
const gestures:Partial<Record<View,Gesture>>={strike:'swing',punch:'fist',cast:'cast'}
const root=document.querySelector<HTMLElement>('#proof')!
const template=document.querySelector<HTMLTemplateElement>('#pair')!.content.firstElementChild!
const nav=document.querySelector('nav')!
const aside=document.querySelector('aside')!
const query=new URLSearchParams(location.search)
let actor=available.find(id=>id===query.get('actor'))??available[0]
let east=query.has('east')
let scale=query.get('scale')==='2'?2:1
let speed=query.get('speed')==='1'?1:query.get('speed')==='0.25'?.25:0
let choice:Variant|'all'=variants.find(v=>v===query.get('variant'))??(innerWidth<720?'a':'all')
const cache=new Map<string,HTMLCanvasElement>()
let timers:number[]=[]
const delay=(callback:()=>void,time:number)=>timers.push(window.setTimeout(callback,time))

function canvas(width:number,height:number){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  c.style.width=width*scale+'px'
  c.style.height=height*scale+'px'
  return c
}
function group(label:string){
  const field=document.createElement('fieldset')
  field.setAttribute('aria-label',label)
  const text=document.createElement('span')
  text.textContent=label
  field.append(text)
  aside.append(field)
  return field
}
function control(parent:HTMLElement,label:string,pressed:boolean,action:()=>void) {
  const button=document.createElement('button')
  button.textContent=label
  button.setAttribute('aria-pressed',String(pressed))
  button.onclick=()=>{
    action()
    const url=new URL(location.href)
    url.search=new URLSearchParams({actor,scale:String(scale),speed:String(speed),variant:choice,...(east?{east:'1'}:{})}).toString()
    history.replaceState(null,'',url)
    render()
    Array.from(document.querySelectorAll('button')).find(b=>b.textContent===label)?.focus({preventScroll:true})
  }
  parent.append(button)
}
function controls(){
  nav.replaceChildren()
  aside.replaceChildren()
  for(const id of available)control(nav,names[id],actor===id,()=>{actor=id})
  const alternatives=group('Compare')
  for(const key of ['all',...variants] as const)control(alternatives,key==='all'?'All':key.toUpperCase(),choice===key,()=>{choice=key})
  const size=group('Scale')
  control(size,'Native',scale===1,()=>{scale=1})
  control(size,'2×',scale===2,()=>{scale=2})
  control(size,'Face east',east,()=>{east=!east})
  const motion=group('Actions')
  for(const [label,value] of [['Contact',0],['Play',1],['Slow',.25]] as const)control(motion,label,speed===value,()=>{speed=value})
}

function original(old:HTMLElement,study:Study,view:View){
  const portrait={...study.look,...originalGear(view)}
  const current=canvas(nativeSize(portrait),portraitHeight)
  current.className='pixel-sprite'
  current.dataset.mirrored=String(east)
  current.dataset.grounded='true'
  const ink=pixels(current.getContext('2d')!)
  miniature(ink,portrait)
  ink.finish(east)
  registerGesture(current,{portrait,east})
  old.append(current)
}

function render(){
  timers.forEach(clearTimeout)
  timers=[]
  root.replaceChildren()
  if(!actor){root.textContent='Preparing the illustrated poses.';return}
  controls()
  document.title=names[actor]+' · Compact proportions'
  const study=subjects['./atlas/pose-'+actor+'.json']
  const wardrobe=wardrobes['./atlas/compact-'+actor+'.json']
  const shown=choice==='all'?variants:[choice]
  root.style.setProperty('--count',String(shown.length))
  root.style.setProperty('--scale',String(scale))
  root.dataset.actor=actor
  root.dataset.ready='false'
  document.documentElement.style.setProperty('--gm-tempo',String(speed?1/speed:1))
  const play:(()=>void)[]=[]
  const name=document.createElement('h2')
  name.textContent=names[actor]
  root.append(name)
  for(const key of shown){
    const header=document.createElement('section')
    header.className='heading'
    const label=document.createElement('span')
    label.textContent='Original'
    const title=document.createElement('b')
    title.textContent=options[key]
    header.append(label,title)
    root.append(header)
  }
  for(const view of views){
    const title=document.createElement('h3')
    title.textContent=titles[view]
    root.append(title)
    for(const key of shown){
      const pair=template.cloneNode(true) as HTMLElement
      const [old,next]=Array.from(pair.querySelectorAll('figure'))
      pair.dataset.view=view
      pair.dataset.variant=key
      next.setAttribute('aria-label',options[key]+' · '+titles[view])
      original(old,study,view)
      const preview=canvas(studyWidth,studyHeight)
      next.append(preview)
      const ctx=preview.getContext('2d')!
      const paint=(pose:View,prepare=false)=>{
        const id=[actor,key,pose,east,prepare].join('/')
        let frame=cache.get(id)
        if(!frame){
          frame=canvas(studyWidth,studyHeight)
          const box=paintPose(frame.getContext('2d')!,study,wardrobe,key,pose,east,prepare)
          if(box.left===0||box.right===studyWidth||box.bottom===studyHeight||box.top===0)
            console.error('Clipped artwork',id,box)
          cache.set(id,frame)
        }
        ctx.clearRect(0,0,studyWidth,studyHeight)
        ctx.drawImage(frame,0,0)
        preview.dataset.phase=prepare?'prepare':pose
      }
      const gesture=gestures[view]
      const rest:View=view==='strike'?'sword':'unarmed'
      paint(gesture && speed?rest:view)
      root.append(pair)
      if(!gesture)continue
      play.push(()=>{
        const pose=impactPose(old,root.getBoundingClientRect(),'untyped')
        performGesture(root,pose,{attacker:1,targets:[],damageType:'untyped',gesture,result:'contact'})
        if(!speed){
          // Hold a copy of the running game gesture at contact, including
          // concealed layers and the game's own rotation and release timing.
          delay(()=>{
            const frozen=old.cloneNode(true) as HTMLElement
            const layers=old.querySelectorAll('canvas')
            frozen.querySelectorAll('canvas').forEach((c,i)=>c.getContext('2d')!.drawImage(layers[i],0,0))
            old.replaceWith(frozen)
          },140)
          return
        }
        paint(view,true)
        delay(()=>paint(view),100/speed)
        delay(()=>paint(rest),260/speed)
      })
    }
  }
  function cycle(){
    for(const run of play)run()
    if(speed)delay(cycle,1250/speed)
  }
  cycle()
  delay(()=>{root.dataset.ready='true'},165)
}
render()
