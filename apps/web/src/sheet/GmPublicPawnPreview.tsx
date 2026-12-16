import { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { createPortal } from 'react-dom'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import type { PublicToken } from '@vagabond/domain/gm-presentation'
import { Sprite } from '../art/Sprite'
import { GmFootprintBody } from './GmFootprintBody'
import { gmMapCells } from './gm-map-geometry'
import { initials, markerIcons } from './gm-marker-icons'
import { translate } from './language'

type PawnAppearance = Omit<PublicToken, 'id'>
export type GmPawnDrop = { distance: number; remaining?: number; excess?: number; fit: 'within' | 'budget' | 'bounds' | 'blocked'; cost?: number }
type Frame = GmPawnDrop & { token: PawnAppearance; at: GmPoint; host: HTMLElement }
export type GmPawnPreviewHandle = { show: (frame: Frame) => void; clear: () => void; displayed: () => Frame | undefined }

export function GmPublicPawnBody({ token, number, health, hex }: {
  token: PawnAppearance; number?: number; health?: ReactNode; hex?: boolean
}) {
  const Icon = markerIcons[token.symbol]
  const { width = 1, height = 1, footprint, facing, name } = token
  return footprint && !hex ? <GmFootprintBody footprint={footprint} width={width} height={height} facing={facing}>{health}</GmFootprintBody>
    : <div className="gm-public-marker-icon">
      {token.sprite ? <Sprite portrait={token.sprite} east={facing === 'east'} /> : Icon ? <Icon aria-hidden="true" /> : <b aria-hidden="true">{name ? initials(name) : number}</b>}
      {health}
    </div>
}

export function GmPublicPawnPreview({ ref, language }: { ref: Ref<GmPawnPreviewHandle>; language: 'pt' | 'en' }) {
  const [frame, setFrame] = useState<Frame>()
  const displayed = useRef<Frame>(undefined)
  useLayoutEffect(() => { displayed.current = frame }, [frame])
  useImperativeHandle(ref, () => ({
    show: (next) => setFrame((current) => current && current.at.x === next.at.x && current.at.y === next.at.y
      && current.fit === next.fit ? current : next),
    clear: () => { displayed.current = undefined; setFrame(undefined) },
    displayed: () => displayed.current,
  }), [])
  if (!frame) return null
  const { token, at, fit, distance, cost, remaining, excess, host } = frame
  const t = translate(language)
  const format = (feet: number) => gmFormatMovement(feet, language === 'en')
  const description = fit === 'bounds' ? t('O peão não cabe nesse destino.', 'The pawn does not fit at this destination.')
    : fit === 'blocked' ? t('Passagem bloqueada.', 'Passage blocked.')
      : fit === 'budget' ? t('Movimento restante insuficiente.', 'Not enough movement remaining.') : undefined
  return <>
    <div className="gm-public-marker live-pawn-preview" data-drag-preview={fit} data-x={at.x} data-y={at.y} aria-hidden="true"
      data-color={token.color} data-kind={token.kind} data-shape={token.footprint ? undefined : token.shape}
      data-footprint={(token.width ?? 1) > 1 || (token.height ?? 1) > 1 ? 'large' : undefined}
      data-silhouette={!!token.footprint || undefined}
      style={{ left: gmMapCells(at.x), top: gmMapCells(at.y), width: gmMapCells(token.width ?? 1), height: gmMapCells(token.height ?? 1) }}>
      <GmPublicPawnBody token={token} />
    </div>
    {createPortal(<div className="live-map-message live-drag-meter" data-fit={fit} aria-live="off">
      <strong>{format(cost ?? distance)}</strong>
      {cost !== undefined && Math.abs(distance - cost) > .01 && <span> {t('de movimento', 'of movement')}</span>}
      {remaining !== undefined && fit === 'within' && <span> · {t('Restariam ', 'Would leave ')}{format(remaining)}</span>}
      {description && <span> · {description}{fit === 'budget' && excess !== undefined
        && <> {t('Faltam ', 'Short by ')}{format(excess)}.</>}</span>}
    </div>, host)}
  </>
}
