import { useLayoutEffect } from 'react'
import type { OdysseyCandidate } from './odyssey-preview'
import './odyssey-preview.css'
import './night-rpg.css'

export default function OdysseyPreview({ candidate }: { candidate: OdysseyCandidate }) {
  useLayoutEffect(() => {
    const root = document.documentElement
    // Night RPG uses its own attribute so the Odyssey candidate rules never apply to it.
    const attribute = candidate === 'night' ? 'nightRpg' : 'odyssey'
    root.dataset[attribute] = candidate
    return () => { delete root.dataset[attribute] }
  }, [candidate])
  return null
}
