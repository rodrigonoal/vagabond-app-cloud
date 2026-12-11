import { getOdysseyCandidate } from './odyssey-preview'

/** Development-only: section identity icons belong to the Night RPG preview and stay out of the product markup. */
export const nightRpgPreview = typeof window !== 'undefined' && (import.meta.env?.DEV
  ? (getOdysseyCandidate(window.location.search) ?? document.documentElement.dataset.odysseyDefault) === 'night'
  : true)
