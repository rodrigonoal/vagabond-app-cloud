import { colorModeKey, legacyGmColorModeKey } from './theme-colors'
import type { ColorMode } from './theme-colors'

const changed = 'vagabond-color-mode-change'
let memory: ColorMode | undefined

function colorMode(): ColorMode {
  if (memory) return memory
  const defaultMode = import.meta.env?.DEV && document.documentElement.dataset.odysseyDefault ? 'dark' : 'light'
  try {
    const saved = localStorage.getItem(colorModeKey) ?? localStorage.getItem(legacyGmColorModeKey)
    return saved === null ? defaultMode : saved === 'dark' ? 'dark' : 'light'
  } catch { return defaultMode }
}

export function toggleColorMode() {
  const mode = colorMode() === 'dark' ? 'light' : 'dark'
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
