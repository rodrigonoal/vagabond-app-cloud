import { MoonStar } from 'lucide-react'
import { useTheme } from '@mui/material/styles'
import { toggleColorMode } from './color-mode'
import { HelperText } from './HelperText'

export function ThemeToggle({ label }: { label: string }) {
  const dark = useTheme().palette.mode === 'dark'
  return <HelperText text={label} focusVisibleOnly hoverDelay={350}>
    <button className="theme-toggle" type="button" aria-label={label} aria-pressed={dark} onClick={toggleColorMode}>
      <MoonStar size={18} aria-hidden="true" />
      <span>{label}</span>
    </button>
  </HelperText>
}
