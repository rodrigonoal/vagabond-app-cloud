import { paletteByMode } from './theme-colors'
import type { ColorMode, SheetPalette } from './theme-colors'

export const neutralOwlParam = 'neutral-owl'
export const neutralOwlCandidates = ['baseline', 'soft', 'clarity'] as const
export type NeutralOwlCandidate = typeof neutralOwlCandidates[number]

export function isNeutralOwlCandidate(value: string | null): value is NeutralOwlCandidate {
  return neutralOwlCandidates.some(candidate => candidate === value)
}

export const neutralOwlPalettes: Record<NeutralOwlCandidate, Record<ColorMode, SheetPalette>> = {
  baseline: paletteByMode,
  soft: {
    light: {
      ...paletteByMode.light,
      background: '#dce1e4', paper: '#e5e9ec', ink: '#314351', evergreen: '#314351', coverInk: '#314351',
      secondary: '#4b5e6d', muted: '#4b5b69', cover: '#e0e5e8', panel: '#dce3e8', recess: '#d9e0e5',
      input: '#e1e6e9', elevation: '#e5eaed', dialogHeader: '#dbe2e7', warm: '#d9e2e8',
      rule: '#c4ccd2', border: '#667480', hover: '#d5dfe6', selection: '#c8d3dd',
      action: '#ccd7df', mapSurface: '#d8e0e5', mapGrid: '#6f7e8a',
    },
    dark: {
      ...paletteByMode.dark,
      background: '#0b1925', paper: '#112331', ink: '#b8c7d3', evergreen: '#b8c7d3', coverInk: '#b8c7d3',
      secondary: '#a3b6c6', muted: '#8fa4b6', cover: '#0f1e2b', panel: '#162a39', recess: '#0e1e2b',
      input: '#0d1d2a', elevation: '#1a3040', dialogHeader: '#1c3243', warm: '#172c3c',
      rule: '#263b4b', border: '#647b8e', accent: '#9db1c5', hover: '#1a3040', selection: '#26394a',
      action: '#283e50', actionInk: '#bfcdda', mapSurface: '#132631', mapGrid: '#5d7282',
    },
  },
  clarity: {
    light: {
      ...paletteByMode.light,
      background: '#e7eaed', paper: '#f0f2f4', ink: '#233747', evergreen: '#233747', coverInk: '#233747',
      secondary: '#405666', muted: '#475a6a', cover: '#edf0f2', panel: '#e1e7ec', recess: '#e0e5e9',
      input: '#edf0f3', elevation: '#f1f3f5', dialogHeader: '#dfe6ec', warm: '#e0e8ee',
      border: '#637483', accent: '#3e566c', hover: '#d9e2ea', selection: '#c7d5e0',
      action: '#cbd9e4', mapSurface: '#e1e8ed',
    },
    dark: {
      ...paletteByMode.dark,
      background: '#041320', paper: '#0c2234', ink: '#d1dce6', evergreen: '#d1dce6', coverInk: '#d1dce6',
      secondary: '#b2c4d5', muted: '#9ab0c3', cover: '#091b2b', panel: '#142c40', recess: '#091d2d',
      input: '#081927', elevation: '#1d354a', dialogHeader: '#213b50', warm: '#192f42',
      rule: '#293f50', border: '#74899b', accent: '#adc2d7', hover: '#193448', selection: '#2c4154',
      action: '#30495f', actionInk: '#d1dce6', mapSurface: '#102736', mapGrid: '#5d7485',
      error: '#e9979b', metricHp: '#e9979b',
    },
  },
}
