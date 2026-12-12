import { useLayoutEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import CssBaseline from '@mui/material/CssBaseline'
import GlobalStyles from '@mui/material/GlobalStyles'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { paletteByMode } from './theme-colors'
import type { ColorMode, SheetPalette, ThemePreference } from './theme-colors'

const typeface = '"Source Sans 3", "Segoe UI", system-ui, sans-serif'
function globalColors(palette: SheetPalette) {
  return Object.fromEntries(Object.entries(palette).map(([token, value]) => [`--${token}`, value]))
}

function makeTheme(mode: ColorMode, c: SheetPalette) {
  const elevated = { backgroundColor: c.elevation, backgroundImage: 'none' }
  const alertTone = (tone: string) => ({
    color: c.ink,
    backgroundColor: `color-mix(in srgb, ${tone} ${mode === 'dark' ? 9 : 11}%, ${c.elevation})`,
    border: `1px solid ${c.rule}`,
    borderInlineStart: `3px solid ${tone}`,
    '& .MuiAlert-icon': { color: tone, opacity: 1 },
    '& .MuiAlert-message': { minWidth: 0, overflowWrap: 'anywhere' },
  })

  return createTheme({
    palette: {
      mode,
      primary: { main: c.accent }, secondary: { main: c.accent },
      error: { main: c.error }, warning: { main: c.warning }, success: { main: c.success }, info: { main: c.info },
      background: { default: c.background, paper: c.paper },
      text: { primary: c.ink, secondary: c.secondary, disabled: c.disabledInk },
      divider: c.rule,
      action: { active: c.ink, hover: c.hover, selected: c.selection, disabled: c.disabledInk, disabledBackground: c.disabledSurface },
    },
    shape: { borderRadius: 5 },
    typography: { fontFamily: typeface, button: { textTransform: 'none', fontWeight: 700 } },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: {
          minHeight: 40,
          '&.Mui-focusVisible, &:focus-visible': { outline: `2px solid ${c.focus}`, outlineOffset: 3 },
          '&.MuiButton-containedPrimary:not(.Mui-disabled)': {
            color: c.actionInk, backgroundColor: c.action, boxShadow: `inset 0 0 0 1px ${c.border}`,
            '&:hover': { backgroundColor: `color-mix(in srgb, ${c.action} 90%, ${c.actionInk})` },
            '&:active': { backgroundColor: `color-mix(in srgb, ${c.action} 79%, ${c.actionInk})` },
          },
          '&.MuiButton-contained.Mui-disabled': { outline: `1px dashed ${c.border}`, outlineOffset: -1 },
          '&.MuiButton-outlinedPrimary:not(.Mui-disabled)': { borderColor: c.border },
        } },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiDialog: { styleOverrides: { paper: elevated } },
      MuiPopover: { styleOverrides: { paper: elevated } },
      MuiMenu: { styleOverrides: { paper: elevated } },
      MuiBackdrop: { styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: c.overlay } } } },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            '&:hover, &.Mui-focusVisible': { backgroundColor: c.hover },
            '&.Mui-selected': {
              backgroundColor: c.selection,
              boxShadow: `inset 3px 0 0 ${c.accent}`,
              '&:hover, &.Mui-focusVisible': { backgroundColor: `color-mix(in srgb, ${c.selection}, ${c.hover})` },
            },
            '&.Mui-focusVisible': { outline: `2px solid ${c.focus}`, outlineOffset: -2 },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            minHeight: '2.75rem',
            backgroundColor: c.input,
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: c.ink },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: c.focus },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: c.error },
            '&.Mui-disabled': {
              backgroundColor: c.disabledSurface,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: c.border, borderStyle: 'dashed' },
            },
          },
          input: { '&::placeholder': { color: c.muted, opacity: 1 } },
          notchedOutline: { borderColor: c.border },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            '&.MuiAlert-standard.MuiAlert-colorError': alertTone(c.error),
            '&.MuiAlert-standard.MuiAlert-colorWarning': alertTone(c.warning),
            '&.MuiAlert-standard.MuiAlert-colorSuccess': alertTone(c.success),
            '&.MuiAlert-standard.MuiAlert-colorInfo': alertTone(c.info),
          },
        },
      },
    },
  })
}

export function SheetTheme({ children, mode = 'light', preference = mode, palette = paletteByMode[mode] }: {
  children: ReactNode; mode?: ColorMode; preference?: ThemePreference; palette?: SheetPalette
}) {
  const theme = useMemo(() => makeTheme(mode, palette), [mode, palette])
  const colors = useMemo(() => globalColors(palette), [palette])
  useLayoutEffect(() => {
    document.documentElement.dataset.colorMode = mode
    document.documentElement.dataset.sheetTheme = preference
    document.documentElement.style.backgroundColor = palette.background
    document.documentElement.style.colorScheme = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.background)
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', mode)
  }, [mode, palette, preference])
  return <ThemeProvider theme={theme}>
    <CssBaseline />
    <GlobalStyles styles={{ ':root': { ...colors, colorScheme: mode, background: palette.background } }} />
    {children}
  </ThemeProvider>
}
