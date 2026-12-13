import { useState } from 'react'
import { apiPrefix } from '@vagabond/contracts/api'
import { heroPortraitPath } from '../cloud/HeroPortrait'
import './gm-map-portrait.css'

export function GmMapPortrait({ id, name }: { id: string; name: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  if (status === 'unavailable') return null
  return <span className="gm-map-portrait" data-ready={status === 'ready' || undefined} aria-hidden="true">
    <img src={apiPrefix + heroPortraitPath(id) + '?scope=table'} alt="" loading="lazy" decoding="async" draggable={false}
      onLoad={() => setStatus('ready')} onError={() => setStatus('unavailable')} />
    <span className="gm-map-portrait-name">{name}</span>
  </span>
}
