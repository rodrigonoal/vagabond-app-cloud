import type { Emission } from './gm-emission'
import { useMemo } from 'react'
import { monsterPose, mountedHeight } from '../art/monster-render'
import { gmTokenFacing } from '@vagabond/domain/gm-facing'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmSurface, GmToken } from '@vagabond/domain/gm-table'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { coversFigure, sceneDepth } from './gm-environment'
import { GmMaterialEdges, GmMasonry, masonryLayout, wallWindows } from './GmMasonry'
import { GmSceneryArt } from './GmSceneryArt'
import { furnishing } from './gm-furnishing'
import { bodyContact, materialField, shadowTone, shadowInks } from './gm-contact'
import { GmGrounding } from './GmGrounding'

type Piece = Parameters<typeof masonryLayout>[0][number] &
  Pick<GmToken, 'mirrored' | 'facing' | 'movementMode'> & { remains?: string; sprite?: { id: string } | { portrait: unknown } }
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
        '--pose-shadow-length': pose.long ? pose.span * 0.76 : 0.17,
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
  ground?: import('./GmRelief').Ground,
  stoneWalls = false,
) {
  return useMemo(() => {
    const pitch = scenePitch(diorama)
    const masonry = masonryLayout(hex ? [] : tokens, moving, stoneWalls, !!surface)
    const positioned = tokens.map((t) => ({ ...t, ...moving?.get(t.id) }))
    const fallen = new Set(positioned.filter(t => t.remains).map(t => t.id))
    const profileOf = (t: Piece) => fallen.has(t.id) ? undefined : (t.sprite && 'id' in t.sprite ? t.sprite.id : profiles?.get(t.id))
    const poses = new Map<number, NonNullable<ReturnType<typeof monsterPose>>>()
    for (const t of positioned) {
      if (hex || t.kind === 'object' || t.remains) continue
      const profile = profileOf(t)
      const pose = monsterPose(profile, gmTokenFacing(t), t.height ?? 1, pitch)
      if (pose) poses.set(t.id, pose)
    }
    // Share the illustrated support line with the directional cast.
    const contacts = new Map<number, { y: number; dx?: number; span?: number }>()
    for (const [id, pose] of poses)
      contacts.set(id, { y: pose.y + (pose.long ? ((0.5 - pose.support) * pose.span) / pitch : 0) })
    const gutter =
      diorama && positioned.some((t) => poses.has(t.id) && (t.x === 0 || t.x + (t.width ?? 1) === columns)) ? 1.2 : 0
    const furniture = positioned.filter((t) => t.scenery)
    const variants = new Map<number, ReturnType<typeof furnishing>>()
    for (const t of furniture) {
      const height = t.height ?? 1
      if (hex || (!diorama && height <= (t.width ?? 1) && t.scenery !== 'chair')) continue
      const variant = furnishing(t, furniture, masonry.occupied)
      if (!variant) continue
      variants.set(t.id, variant)
      contacts.set(t.id, {
        dx: variant.offset,
        span: variant.width,
        y: t.scenery === 'ledge' && height > 1 ? 1 - 0.1 / pitch : height * 0.91,
      })
    }
    const figures = positioned.filter(t => t.kind !== 'object')
    const actors = diorama ? figures : []
    const terrain=materialField(positioned,surface,ground?.at)
    const bodies=new Map(actors.map(a=>[a.id,hex||a.remains?undefined:bodyContact(a,profileOf(a),terrain,ground)]))
    const focus = figures.flatMap((t) => {
      const shift = ground?.base(t, t) ?? 0
      return gmFootprintCells(t).map((p) => ({ ...p, y: p.y - shift, id:t.id }))
    })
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
          ...actors.map((t) => -(poses.get(t.id)?.top ?? 0) - (t.y - (ground?.base(t, t) ?? 0)) * pitch + 0.2),
          ...furniture.map((t) =>
            t.scenery && gmScenery[t.scenery].layer !== 'floor'
              ? gmScenery[t.scenery].height - (t.y + (t.height ?? 1) - (ground?.base(t, t) ?? 0)) * pitch + 0.2
              : 0,
          ),
        )
      : 0
    const highlights = (selected?: number) => focus.map(cell => ({
      ...cell, selected: cell.id === selected || !!moving?.has(cell.id),
    }))
    function piece(
      token: Piece,
      point: GmPoint,
      sprite: boolean,
      highlighted: ReturnType<typeof highlights>,
      emission?: ReadonlyMap<number, Emission>,
      panels?: ReadonlyMap<string, string>,
    ) {
      const { id, scenery, width = 1, height = 1 } = token
      const prop = !hex && scenery ? gmScenery[scenery] : undefined
      const structure = masonry.pieces.get(id)
      const position = { ...token, ...point }
      const variant = variants.get(id)
      const lift = ground?.base(point, token) ?? 0
      const art = prop?.layer === 'floor' ? undefined : (variant ?? prop)
      const foreground = art && highlighted.filter(cell =>
        Math.abs(position.x + width / 2 + (variant?.offset ?? 0) - cell.x - .5) < art.width / 2 + .24 &&
        coversFigure({ ...position, x: point.x + (variant?.offset ?? 0), y: point.y - lift },
          { width: art.width, height: art.height / pitch }, cell))
      const faded = foreground?.length ? foreground.some(cell => cell.selected) ? .35 : .52 : undefined
      const sectionFocus = structure || (prop && (width > 1 || height > 1)) ? highlighted : focus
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
            point.y - lift < other.y + body.y - (ground?.base(other, other) ?? 0) &&
            point.y - lift + 1 > other.y + body.top / pitch - (ground?.base(other, other) ?? 0) &&
            point.x >= other.x - 1 &&
            point.x <= other.x + (other.width ?? 1)
          )
        })
      const depth = Math.round(sceneDepth(
        point.y - lift,
        pose?.y ?? (anchor ? anchor.y + 0.5 : height),
        token.kind === 'object' ? 'object' : 'hero',
      ))
      const drawing = structure ? (
        <GmMasonry panels={panels} emission={emission} bar={bar} focus={sectionFocus} pitch={pitch} layout={masonry} id={id} point={point} />
      ) : prop && scenery ? (
        <GmSceneryArt
          emission={emission?.get(id)}
          woodland={surface === 'grass'}
          pitch={pitch}
          focus={sectionFocus}
          lift={lift}
          variant={variant}
          point={position}
          layout={masonry}
          id={scenery}
          mirrored={token.mirrored}
          faded={faded}
        />
      ) : null
      const ink = diorama && (sprite || prop) ? shadowInks[shadowTone(terrain(
        point.x + Math.floor((width - 1) / 2), point.y + height - 1,
      ))] : undefined
      return { ink, prop, structure, variant, drawing, anchor, depth, obscured, contact:sprite?bodies.get(id):undefined }
    }
    function floor(columns: number, rows: number, extended = false, background = false) {
      return (
        <>
          {diorama && !hex && <GmGrounding actors={actors} ground={ground} bodies={bodies} contacts={contacts} />}
          {!background && <GmMaterialEdges layout={masonry} board={{ columns, rows, surface, extended }} pitch={pitch} />}
          {!background && bar && (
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
    const panes = diorama && !hex ? wallWindows(masonry, positioned, bar) : []
    if (diorama && !hex)
      for (const t of furniture)
        if (variants.get(t.id)?.clutter)
          panes.push({ id: t.id, x: t.x + (t.width ?? 1) * 0.65, y: t.y + (t.height ?? 1) - 0.35, fixture: 'lantern' })
    function prepare(emission: ReadonlyMap<number, Emission>, panels: ReadonlyMap<string, string>, selected?: number) {
      const highlighted = highlights(selected)
      const scenery = new Map<number, ReturnType<typeof piece>>()
      for (const token of positioned) {
        if (token.kind === 'object') scenery.set(token.id, piece(token, token, false, highlighted, emission, panels))
      }
      return (token: Piece, point: GmPoint, sprite: boolean) =>
        (!sprite && scenery.get(token.id)) || piece(token, point, sprite, highlighted, emission, panels)
    }
    return { placement: { masonry, positioned, variants, bar, focus, poses, terrain }, actors, clearance, gutter, prepare, floor, contacts, panes, bodies }
  }, [tokens, hex, diorama, surface, moving, profiles, columns, ground, stoneWalls])
}
