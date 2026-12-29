import { useState } from 'react'
import { apiPrefix } from '@vagabond/contracts/api'
import type { HeroSummary } from '@vagabond/contracts/heroes'
import './cloud.css'

export function heroPortraitPath(id: string) {
  return '/heroes/' + encodeURIComponent(id) + '/portrait'
}

type PortraitHero = Pick<HeroSummary, 'id' | 'name' | 'portraitVersion' | 'deletedAt'>

export function heroPortraitUrl(hero: PortraitHero, directory = false) {
  if (!hero.portraitVersion) return undefined
  const query = new URLSearchParams({ v: hero.portraitVersion })
  if (directory) query.set('scope', 'all')
  if (hero.deletedAt) query.set('trash', 'true')
  return apiPrefix + heroPortraitPath(hero.id) + '?' + query
}

export function HeroPortrait({ hero, source: localSource, directory = false, lazy = false, fallback }: {
  hero: PortraitHero; source?: string; directory?: boolean; lazy?: boolean; fallback?: string
}) {
  const [failedSource, setFailedSource] = useState<string>()
  const initials = hero.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase()
  const source = localSource ?? heroPortraitUrl(hero, directory)

  return <span className="hero-portrait" aria-hidden="true">
    <span>{initials || 'V'}</span>
    {(!source || source === failedSource) && fallback && <img src={fallback} alt="" loading="lazy" />}
    {source && source !== failedSource && <img src={source} alt="" decoding="async" loading={lazy ? 'lazy' : undefined}
      onError={() => setFailedSource(source)} />}
  </span>
}
