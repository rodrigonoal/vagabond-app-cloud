import { MoonStar, Sun } from 'lucide-react'
import { useTheme } from '@mui/material/styles'
import { setColorMode } from './color-mode'
import { HelperText } from './HelperText'
import { useT } from './language'

export function ThemeToggle() {
  const t = useT()
  const dark = useTheme().palette.mode === 'dark'
  const lightLabel = t('Tema claro', 'Light mode')
  const darkLabel = t('Tema escuro', 'Dark mode')
  return <div className="preference-switch" role="group" aria-label={t('Tema', 'Theme')}>
    <HelperText text={lightLabel} focusVisibleOnly hoverDelay={350}>
      <button type="button" aria-label={lightLabel} aria-pressed={!dark} onClick={() => setColorMode('light')}>
        <Sun size={18} aria-hidden="true" />
      </button>
    </HelperText>
    <HelperText text={darkLabel} focusVisibleOnly hoverDelay={350}>
      <button type="button" aria-label={darkLabel} aria-pressed={dark} onClick={() => setColorMode('dark')}>
        <MoonStar size={18} aria-hidden="true" />
      </button>
    </HelperText>
  </div>
}
