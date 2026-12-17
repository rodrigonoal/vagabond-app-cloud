import { illustration, miniature, nativeSize } from './miniature'
import { figures } from './creature-catalog'
import { palette } from '@vagabond/domain/appearance'
import { portraitHeight, type Brush } from './pixels'

export function creatureCanvas(id: string, airborne = false) {
  const figure = figures.get(id)
  if (!figure) return [32, 32]
  return 'portrait' in figure ? [nativeSize(airborne ? { ...figure.portrait, airborne } : figure.portrait, true), portraitHeight] : [96, 96]
}

export function creature(brush: Brush, id: string, airborne = false) {
  const figure = figures.get(id)
  if (!figure) {
    // A neutral rune for unknown homebrew profiles.
    const rows =
      '.....2/....212/...21112/..2100012/.210121012/21012221012/.210121012/..2100012/...21112/....212/.....2'
    rows.split('/').forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c !== '.') brush.box(5 + 2 * i, 5 + 2 * j, 2, 2, palette.sun[Number(c)])
      })
    )
  } else if ('portrait' in figure) miniature({ ...brush, bestiary: true }, airborne ? { ...figure.portrait, airborne } : figure.portrait, figure.helm)
  else illustration(brush, figure.tile)
}
