import { useMemo } from 'react'
import { monsterPose, mountedHeight } from '../art/monster-render'
import { gmTokenFacing } from '@vagabond/domain/gm-facing'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmSurface, GmToken } from '@vagabond/domain/gm-table'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { coversFigure, sceneDepth } from './gm-environment'
import { GmMaterialEdges, GmMasonry, masonryLayout } from './GmMasonry'
import { GmSceneryArt, furnishing } from './GmSceneryArt'

type Piece = Parameters<typeof masonryLayout>[0][number] &
  Pick<GmToken, 'mirrored' | 'facing'> & { sprite?: { id: string } | { portrait: unknown } }
export const scenePitch = (diorama: boolean) => (diorama ? 0.58 : 1)

// In floor units, before pitch and zoom. This also handles legacy rectangles
// without a footprint record, and asymmetric bases with missing cells.
export function figureAnchor(
  { width = 1, height = 1, footprint }: Pick<GmToken, 'width' | 'height' | 'footprint'>,
  pose?: ReturnType<typeof monsterPose>,
  shoulder?: number,
) {
  if (!pose && width === 1 && height === 1) return
  // Several mount and young dragon profiles have square rectangular bases.
  if (!pose && width === height && footprint?.archetype === 'compact' && footprint.count === width * height) return
  const cells = gmFootprintCells({ width, height, footprint, x: 0, y: 0 })
  if (!cells.length) return
  const x = 0.5 + cells.reduce((n, p) => n + p.x, 0) / cells.length
  const y = pose?.y ?? 0.5 + cells.reduce((n, p) => n + p.y, 0) / cells.length
  return {
    x,
    y,
    pose,
    style: {
      ...(shoulder && { '--art-width': `calc(var(--gm-cell) * ${shoulder} * var(--ink-aspect,1))` }),
      ...(pose && {
        '--pose-span': pose.span,
        '--pose-offset': (0.5 - pose.support) * pose.span,
        '--pose-shadow': pose.shadow,
        '--pose-overflow': Math.max(0, -pose.top),
        '--pose-shadow-y': pose.long ? (0.5 - pose.support) * pose.span : 0,
        '--pose-shadow-length': pose.long ? pose.span * 0.83 : 0.26,
      }),
      '--gm-anchor-x': (100 * x) / width + '%',
      '--gm-anchor-y': (100 * y) / height + '%',
    },
  }
}

// Derive joins, facing and occlusion from just the markers in this view.
// A secret pawn cannot leave a faded tree or a gap in the public wall.
export function useSceneArt(
  tokens: Piece[],
  hex: boolean,
  diorama: boolean,
  surface?: GmSurface,
  moving?: Map<number, GmPoint>,
  profiles?: Map<number, string | undefined>,
  columns = Infinity,
  ground?:import('./GmRelief').Ground,
) {
  return useMemo(() => {
    const pitch = scenePitch(diorama)
    const masonry = masonryLayout(hex ? [] : tokens, moving)
    const positioned = tokens.map((t) => ({ ...t, ...moving?.get(t.id) }))
    const profileOf = (t: Piece) => (t.sprite && 'id' in t.sprite ? t.sprite.id : profiles?.get(t.id))
    const poses = new Map<number, NonNullable<ReturnType<typeof monsterPose>>>()
    for (const t of positioned) {
      if (hex || t.kind === 'object') continue
      const profile = profileOf(t)
      const pose = monsterPose(profile, gmTokenFacing(t), t.height ?? 1, pitch)
      if (pose) poses.set(t.id, pose)
    }
    const gutter =
      diorama && positioned.some((t) => poses.has(t.id) && (t.x === 0 || t.x + (t.width ?? 1) === columns)) ? 1.2 : 0
    const furniture = positioned.filter((t) => t.scenery)
    const actors = diorama ? positioned.filter((t) => t.kind !== 'object') : []
    const focus = actors.flatMap((t) => gmFootprintCells(t))
    const bar =
      diorama &&
      surface === 'wood' &&
      !furniture.some((t) => t.scenery === 'grainHearth' || t.scenery === 'stage') &&
      furniture.some((t) => t.scenery === 'fireplace')
        ? furniture.find((t) => t.scenery === 'counter')
        : undefined
    const clearance = diorama
      ? Math.max(
          1.6,
          ...actors.map((t) => -(poses.get(t.id)?.top ?? 0) - (t.y-(ground?.base(t,t)??0)) * pitch + 0.2),
          ...furniture.map((t) =>
            t.scenery && gmScenery[t.scenery].layer !== 'floor'
              ? gmScenery[t.scenery].height - (t.y + (t.height ?? 1)-(ground?.base(t,t)??0)) * pitch + 0.2
              : 0,
          ),
        )
      : 0
    function piece(token: Piece, point: GmPoint, sprite: boolean, selected?: Piece) {
      const { id, scenery, width = 1, height = 1 } = token
      const prop = !hex && scenery ? gmScenery[scenery] : undefined
      const structure = masonry.pieces.get(id)
      const position = { ...token, ...point }
      const variant =
        prop && (diorama || height > width || scenery === 'chair') ? furnishing(position, furniture) : undefined
      const art = prop?.layer === 'floor' ? undefined : (variant ?? prop)
      const faded =
        art &&
        (diorama
          ? focus.some((cell) =>
              coversFigure(
                { ...position, x: point.x + (variant?.offset ?? 0) },
                { width: art.width, height: art.height / pitch },
                cell,
              ),
            )
          : selected &&
            selected.kind !== 'object' &&
            coversFigure(position, art, { ...selected, ...moving?.get(selected.id) }))
      const pose = poses.get(id)
      const anchor = sprite && !hex ? figureAnchor(token, pose, mountedHeight(profileOf(token))) : undefined
      // Retain a visible silhouette for a small neighbour behind an overhanging
      // body. Hit regions and the front-to-back order of the rest of the scene
      // still follow the floor.
      const obscured =
        sprite &&
        width === 1 &&
        height === 1 &&
        actors.some((other) => {
          const body = poses.get(other.id)
          return (
            body &&
            other.id !== id &&
            point.y < other.y + body.y &&
            point.y + 1 > other.y + body.top / pitch &&
            point.x >= other.x - 1 &&
            point.x <= other.x + (other.width ?? 1)
          )
        })
      const depth =
        diorama && faded
          ? 3
          : Math.round(
              sceneDepth(
                point.y - (ground?.base(point,token)??0),
                pose?.y ?? (anchor ? anchor.y + 0.5 : height),
                token.kind === 'object' ? 'object' : 'hero',
              ),
            )
      const drawing = structure ? (
        <GmMasonry bar={bar} focus={focus} pitch={pitch} layout={masonry} id={id} point={point} />
      ) : prop && scenery ? (
        <GmSceneryArt
          variant={variant}
          point={position}
          layout={masonry}
          id={scenery}
          mirrored={token.mirrored}
          faded={faded}
        />
      ) : null
      return { prop, structure, variant, drawing, anchor, depth, obscured }
    }
    function floor(columns: number, rows: number) {
      return (
        <>
          <GmMaterialEdges layout={masonry} board={{ columns, rows, surface }} pitch={pitch} />
          {bar && (
            <img
              className="gm-tavern-rug"
              alt=""
              draggable={false}
              src={bar.x < columns / 2 ? '/environment/rug-wine.png' : '/environment/rug-teal.png'}
            />
          )}
        </>
      )
    }
    return { actors, clearance, gutter, piece, floor }
  }, [tokens, hex, diorama, surface, moving, profiles, columns,ground])
}
