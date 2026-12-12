import { Leaf, MoonStar, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { colorMode, setColorMode, subscribeColorMode } from './color-mode'
import { HelperText } from './HelperText'
import { useT } from './language'

export function ThemeToggle() {
  const t = useT()
  const preference = useSyncExternalStore(subscribeColorMode, colorMode)
  const lightLabel = t('Tema claro', 'Light mode')
  const darkLabel = t('Tema escuro', 'Dark mode')
  const herbariumLabel = t('Tema Herbarium', 'Herbarium mode')
  return <div className="preference-switch" role="group" aria-label={t('Tema', 'Theme')}>
    <HelperText text={lightLabel} focusVisibleOnly hoverDelay={350}>
      <button type="button" aria-label={lightLabel} aria-pressed={preference === 'light'} onClick={() => setColorMode('light')}>
        <Sun size={18} aria-hidden="true" />
      </button>
    </HelperText>
    <HelperText text={darkLabel} focusVisibleOnly hoverDelay={350}>
      <button type="button" aria-label={darkLabel} aria-pressed={preference === 'dark'} onClick={() => setColorMode('dark')}>
        <MoonStar size={18} aria-hidden="true" />
      </button>
    </HelperText>
    <HelperText text={herbariumLabel} focusVisibleOnly hoverDelay={350}>
      <button type="button" aria-label={herbariumLabel} aria-pressed={preference === 'herbarium'} onClick={() => setColorMode('herbarium')}>
        <Leaf size={18} aria-hidden="true" />
      </button>
    </HelperText>
  </div>
}
