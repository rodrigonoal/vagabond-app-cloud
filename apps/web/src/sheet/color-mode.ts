import { colorModeKey, legacyGmColorModeKey } from './theme-colors'
import type { ThemePreference } from './theme-colors'

const changed = 'vagabond-color-mode-change'
let memory: ThemePreference | undefined

function colorMode(): ThemePreference {
  if (memory) return memory
  try {
    const saved = localStorage.getItem(colorModeKey) ?? localStorage.getItem(legacyGmColorModeKey)
    return saved === 'dark' || saved === 'herbarium' ? saved : 'light'
  } catch { return 'light' }
}

export function setColorMode(mode: ThemePreference) {
  if (mode === colorMode()) return
  try { localStorage.setItem(colorModeKey, mode); memory = undefined }
  catch (error) {
    memory = mode
    console.warn('Vagabond could not save the color mode preference.', error)
  }
  window.dispatchEvent(new Event(changed))
}

function subscribeColorMode(listener: () => void) {
  const storageChanged = (event: StorageEvent) => {
    if (event.storageArea === localStorage && (event.key === colorModeKey || event.key === legacyGmColorModeKey || event.key === null)) {
      memory = undefined
      listener()
    }
  }
  window.addEventListener(changed, listener)
  window.addEventListener('storage', storageChanged)
  return () => { window.removeEventListener(changed, listener); window.removeEventListener('storage', storageChanged) }
}

export { colorMode, subscribeColorMode }
