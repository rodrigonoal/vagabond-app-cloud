
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { SheetTheme } from '../../../apps/web/src/sheet/theme'
import { PublicMap } from '../../../apps/web/src/sheet/GmPresentation'
import '../../../apps/web/src/index.css'
import './baseline.css'
import { loadStudy, studyOptions, studies } from './studies'

const query=new URLSearchParams(location.search)
const options=studyOptions(query)
const key=options.key==='sanctuary'?'iceCave':options.key
const {scene:initial}=await loadStudy(key,options.light,options.dense,options.grid)
if(query.has('compare')) document.documentElement.dataset.compare=''

function artUrls(map){
  const urls=new Set()
  for(const image of map.querySelectorAll('img,svg image')){
    const value=image.currentSrc || image.getAttribute('src') || image.getAttribute('href')
    if(value) urls.add(value)
  }
  for(const node of [map,...map.querySelectorAll('*')]){
    for(const pseudo of [null,'::before','::after']){
      const style=getComputedStyle(node,pseudo)
      for(const rule of [style.backgroundImage,style.maskImage]){
        for(const [_,url] of rule.matchAll(/url\(["']?(.*?)["']?\)/g)) if(!url.startsWith('#')) urls.add(url)
      }
    }
  }
  return [...urls].filter(url=>!url.startsWith('data:'))
}

async function settleLegacy(map,expected){
  const rendered=()=>{
    const element=map()
    return element && expected.every(id=>element.querySelector('[data-token="'+id+'"] canvas.pixel-sprite'))
  }
  for(let n=0;n<600 && !rendered();n++) await new Promise(resolve=>requestAnimationFrame(resolve))
  if(!rendered()) throw Error('Legacy renderer skipped an expected participant')
  const root=map()
  const urls=artUrls(root.parentElement.parentElement)
  await Promise.all(urls.map(async url=>{
    const image=new Image()
    image.src=url
    try { await image.decode() }
    catch { throw Error('Legacy artwork did not decode: '+url) }
  }))
  const ids=[...root.querySelectorAll('[data-token][data-prop]')].map(e=>Number(e.dataset.token))
  for(const token of initial.tokens.filter(t=>t.scenery)){
    if(!ids.includes(token.id)) throw Error('Legacy map omitted scenery '+token.scenery)
  }
  return {urls:urls.length,scenery:ids.length,participants:expected.length}
}

function Baseline() {
  const [scene,setScene]=useState(initial)
  const [zoom,setZoom]=useState(1)
  const currentZoom=useRef(1)
  useEffect(()=>{
    const map=()=>document.querySelector('.gm-public-map')
    const viewport=()=>document.querySelector('.gm-public-viewport')
    const torch=initial.tokens.find(t=>t.lights?.some(source=>source.id==='torch-basic'))
    const move=(x,y)=>flushSync(()=>setScene({...initial,tokens:initial.tokens.map(t=>t===torch?{...t,x,y}:t)}))
    const cell=()=>map().getBoundingClientRect().width/initial.grid.columns
    const resetZoom=value=>{currentZoom.current=value;flushSync(()=>setZoom(value))}
    let complete, failure
    void settleLegacy(map,initial.tokens.filter(t=>t.sprite).map(t=>t.id)).then(value=>{
      complete={...value,ready:performance.now()}
    },error=>{failure=error.message})
    window.study={
      ready:()=>!!complete,
      failure:()=>failure,
      art:()=>complete,
      zoom:resetZoom,
      setScale:value=>resetZoom(value/(cell()/currentZoom.current)),
      scale:cell,
      pan:(x,y)=>{
        const view=viewport()
        view.scrollBy(-x,-y)
      },
      center:()=>{
        const view=viewport(),board=map()
        view.scrollTo(board.offsetLeft+board.offsetWidth/2-view.clientWidth/2,board.offsetTop+board.offsetHeight/2-view.clientHeight/2)
      },
      move,point:()=>torch,board:()=>initial,
    }
  },[])
  return <SheetTheme mode="dark">
    <article className="legacy-study gm-public-view">
      <header><h1>{studies[key].title} · Current renderer</h1><a href={'./?scene='+key}>Illustrated Diorama Renderer</a></header>
      <PublicMap scene={scene} zoom={zoom} centerRequest={0} />
    </article>
  </SheetTheme>
}
createRoot(document.querySelector('#root')).render(<Baseline />)
