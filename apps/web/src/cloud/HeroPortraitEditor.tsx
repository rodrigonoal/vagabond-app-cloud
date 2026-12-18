import { Toast } from '../sheet/Toast'
import { useEffect, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { FlipVertical2, ImageUp, PersonStanding, Redo2, Trash2, Undo2 } from 'lucide-react'
import { heroPortraitMaxBytes, heroPortraitSize } from '@vagabond/contracts/heroes'
import type { HeroPortraitResult, HeroSummary } from '@vagabond/contracts/heroes'
import { AppearanceEditor } from '../art/AppearanceEditor'
import type { SheetProps } from '../sheet/PeopleSheet'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import { cloud, CloudError } from './api'
import { HeroPortrait, heroPortraitPath, heroPortraitUrl } from './HeroPortrait'
import { cacheCloudPortrait, centeredPortrait, framePortrait, maxPortraitZoom, portraitJpegPrefix, readCloudPortrait } from './portrait-draft'
import type { PortraitDraft, PortraitFrame, PortraitSource } from './portrait-draft'

const photoFormats = ['image/jpeg', 'image/png', 'image/webp']
const maxPhotoBytes = 15 * 1024 * 1024
const sourceSize = 1440
const maxLookUndos = 50

async function loadImage(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  if (!image.naturalWidth || !image.naturalHeight) throw new Error('Invalid portrait size')
  return image
}

function portraitCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const drawing = canvas.getContext('2d', { alpha: false })
  if (!drawing) throw new Error('A canvas context is required')
  drawing.fillStyle = '#f2eadc'
  drawing.fillRect(0, 0, width, height)
  return { canvas, drawing }
}

async function prepareSource(url: string): Promise<PortraitSource> {
  const image = await loadImage(url)
  const scale = Math.min(1, sourceSize / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const { canvas, drawing } = portraitCanvas(width, height)
  drawing.drawImage(image, 0, 0, width, height)
  const source = canvas.toDataURL('image/jpeg', 0.88)
  if (!source.startsWith(portraitJpegPrefix)) throw new Error('Could not prepare the portrait')
  return { url: source, width, height }
}

async function finishPortrait(source: PortraitSource, frame: PortraitFrame): Promise<PortraitDraft> {
  const image = await loadImage(source.url)
  const { canvas, drawing } = portraitCanvas(heroPortraitSize, heroPortraitSize)
  const { x, y, width, height } = framePortrait(source, frame)
  drawing.drawImage(image, (0.5 + x - width / 2) * heroPortraitSize, (0.5 + y - height / 2) * heroPortraitSize,
    width * heroPortraitSize, height * heroPortraitSize)
  for (const quality of [0.86, 0.72, 0.56]) {
    const preview = canvas.toDataURL('image/jpeg', quality)
    if (preview.startsWith(portraitJpegPrefix) && preview.length - portraitJpegPrefix.length <= Math.ceil(heroPortraitMaxBytes / 3) * 4) {
      return { source, frame, preview }
    }
  }
  throw new Error('The portrait is too large')
}

type Target = { kind: 'local'; portrait?: PortraitDraft; onSave: (portrait: PortraitDraft | null) => boolean }
  | { kind: 'cloud'; owner: string; onSaved: (version: string | null) => void; onConflict: () => void }

export default function HeroPortraitEditor({ hero, close, target, editor }: {
  editor: SheetProps
  hero: Pick<HeroSummary, 'id' | 'name' | 'deletedAt' | 'portraitVersion'>; close: () => void; target: Target
}) {
  const t = useT()
  const [miniature, setMiniature] = useState(true)
  const initialAppearance = useRef(editor.state.appearance)
  const [looks, setLooks] = useState(() => [initialAppearance.current])
  const [step, setStep] = useState(0)
  const [east, setEast] = useState(false)
  const appearance = looks[step]
  const editLook: SheetProps['change'] = ({ appearance: next }) => {
    if (next === appearance) return
    const updated = [...looks.slice(Math.max(0, step + 1 - maxLookUndos), step + 1), next]
    setLooks(updated)
    setStep(updated.length - 1)
  }
  const editedSprite = initialAppearance.current !== appearance
  const input = useRef<HTMLInputElement>(null)
  const pending = useRef(false)
  const drag = useRef<{ pointer: number; left: number; top: number; size: number; frame: PortraitFrame }>(undefined)
  const local = target.kind === 'local' ? target.portrait : undefined
  const owner = target.kind === 'cloud' ? target.owner : undefined
  const version = hero.portraitVersion
  const serverSource = heroPortraitUrl(hero)
  const [source, setSource] = useState(local?.source)
  const [frame, setFrame] = useState(local?.frame ?? centeredPortrait)
  const [changed, setChanged] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState(false)
  const originalVersion = useRef(version)
  const [loading, setLoading] = useState(!!serverSource)

  useEffect(() => {
    if (!owner || !version || !serverSource || originalVersion.current !== version) return
    let active = true
    const load = async () => {
      try {
        const existing = await readCloudPortrait(owner, hero.id, version).catch(() => undefined)
        const loaded = existing?.source ?? await prepareSource(serverSource)
        if (active) { setSource(loaded); setFrame(existing?.frame ?? centeredPortrait) }
      } catch { /* The user can choose another image if this one cannot be read. */ }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [owner, hero.id, version, serverSource])

  const select = async (file?: File) => {
    if (!file || pending.current || loading) return
    pending.current = true
    setBusy(true)
    setMessage('')
    let url: string | undefined
    try {
      if (!photoFormats.includes(file.type) || file.size > maxPhotoBytes) throw new Error('Unsupported portrait file')
      url = URL.createObjectURL(file)
      setSource(await prepareSource(url))
      setFrame(centeredPortrait)
      setChanged(true)
    } catch { setMessage(t('Escolha uma imagem JPG, PNG ou WebP de até 15 MB.', 'Choose a JPG, PNG or WebP image up to 15 MB.')) }
    finally {
      if (url) URL.revokeObjectURL(url)
      pending.current = false
      setBusy(false)
    }
  }

  const adjust = (next: PortraitFrame) => {
    if (!source || busy || conflict) return
    const { zoom, x, y } = framePortrait(source, next)
    if (zoom === frame.zoom && x === frame.x && y === frame.y) return
    setFrame({ zoom, x, y })
    setChanged(true)
  }

  const save = async (remove = false) => {
    if (pending.current || loading || conflict || (!remove && !editedSprite && !(changed && source))) return
    pending.current = true
    setBusy(true)
    setMessage('')
    const apply = () => {
      if (editedSprite) editor.change({ appearance })
      close()
    }
    try {
      if (!remove && !changed) return apply()
      const portrait = !remove && source ? await finishPortrait(source, frame) : null
      if (target.kind === 'local') {
        if (!target.onSave(portrait)) throw new Error('Local portrait storage is unavailable')
      } else {
        const { version } = await cloud<HeroPortraitResult>(heroPortraitPath(hero.id), {
          account: target.owner, method: portrait ? 'PUT' : 'DELETE',
          data: { expectedVersion: originalVersion.current ?? null,
            ...(portrait && { image: portrait.preview.slice(portraitJpegPrefix.length) }) },
        })
        await cacheCloudPortrait(target.owner, hero.id, version, portrait).catch(() => undefined)
        target.onSaved(version)
      }
      apply()
    } catch (error) {
      if (target.kind === 'cloud' && error instanceof CloudError && error.status === 409) {
        setConflict(true)
        target.onConflict()
        setMessage(t('O retrato mudou em outra sessão. Feche e abra de novo para ver a versão atual.',
          'The portrait changed in another session. Close and reopen to see the current version.'))
      } else setMessage(t('Não foi possível salvar o retrato. Tente novamente.', 'Could not save the portrait. Try again.'))
    } finally { pending.current = false; setBusy(false) }
  }

  const bounds = source && framePortrait(source, frame)
  const disabled = busy || loading || conflict
  const canPan = !!bounds && (bounds.width > 1 || bounds.height > 1)
  const hint = t('Arraste a imagem ou use as setas para mover.', 'Drag the image or use the arrow keys to move it.')
  const modes = <div className="portrait-modes">
    <Button aria-pressed={miniature} variant={miniature ? 'contained' : 'outlined'} onClick={() => setMiniature(true)}
      startIcon={<PersonStanding size={17} aria-hidden="true" />}>
      {t('Editar miniatura', 'Edit miniature')}
    </Button>
    <Button aria-pressed={!miniature} variant={!miniature ? 'contained' : 'outlined'} onClick={() => setMiniature(false)}
      startIcon={<ImageUp size={17} aria-hidden="true" />}>
      {t('Imagem', 'Image')}
    </Button>
  </div>
  return <PlayDialog title={t('Retrato do personagem', 'Character portrait')} open wide={!miniature || !!editor.state.ancestry} headingActions={modes}
    className={miniature && editor.state.ancestry ? 'portrait-dialog portrait-miniature' : 'portrait-dialog'}
    onClose={() => { if (!pending.current) close() }} footer={<>
    {miniature && editor.state.ancestry && <div className="portrait-history">
      <button type="button" className="icon-action" disabled={!step || busy} onClick={() => setStep(step - 1)}
        aria-label={t('Desfazer alteração', 'Undo change')} title={t('Desfazer alteração', 'Undo change')}><Undo2 size={19} aria-hidden="true" /></button>
      <button type="button" className="icon-action" disabled={step === looks.length - 1 || busy} onClick={() => setStep(step + 1)}
        aria-label={t('Refazer alteração', 'Redo change')} title={t('Refazer alteração', 'Redo change')}><Redo2 size={19} aria-hidden="true" /></button>
      <button type="button" className="icon-action" aria-pressed={east} onClick={() => setEast(!east)}
        aria-label={t('Inverter prévia', 'Flip preview')} title={t('Inverter prévia', 'Flip preview')}><FlipVertical2 size={19} aria-hidden="true" /></button>
    </div>}
    {!miniature && (version || local) && <Button disabled={disabled} onClick={() => void save(true)} startIcon={<Trash2 size={16} aria-hidden="true" />}>
      {t('Remover retrato', 'Remove portrait')}
    </Button>}
    <Button variant="contained" disabled={disabled || (!editedSprite && (!source || !changed))} onClick={() => void save()}>{t('Salvar retrato', 'Save portrait')}</Button>
  </>}>
    {miniature ? editor.state.ancestry
      ? <AppearanceEditor state={{ ...editor.state, appearance }} sheet={editor.sheet} change={editLook} east={east} />
      : <p>{t('Escolha uma ancestralidade na ficha para editar a miniatura.', 'Choose an ancestry on your sheet to edit the miniature.')}</p>
    : <div className="hero-portrait-editor" aria-busy={busy || loading}>
      {source && bounds ? <div className="hero-portrait-crop" role="group" tabIndex={disabled ? -1 : 0} aria-label={hint}
        data-pannable={canPan || undefined}
        onPointerDown={(event) => {
          if (disabled || !canPan || !event.isPrimary || event.button !== 0) return
          const size = event.currentTarget.getBoundingClientRect().width
          drag.current = { pointer: event.pointerId, left: event.clientX, top: event.clientY, size, frame }
          event.currentTarget.setPointerCapture(event.pointerId)
        }} onPointerMove={(event) => {
          const start = drag.current
          if (start?.pointer !== event.pointerId) return
          adjust({ ...start.frame, x: start.frame.x + (event.clientX - start.left) / start.size,
            y: start.frame.y + (event.clientY - start.top) / start.size })
        }} onLostPointerCapture={() => { drag.current = undefined }}
        onKeyDown={(event) => {
          const shifts: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
          const shift = shifts[event.key]
          if (!shift || disabled) return
          event.preventDefault()
          adjust({ ...frame, x: frame.x + 0.025 * shift[0], y: frame.y + 0.025 * shift[1] })
        }}>
        <img src={source.url} alt={t('Prévia do retrato', 'Portrait preview')} draggable={false}
          style={{ width: `${bounds.width * 100}%`, height: `${bounds.height * 100}%`,
            left: `${(0.5 + bounds.x - bounds.width / 2) * 100}%`, top: `${(0.5 + bounds.y - bounds.height / 2) * 100}%` }} />
      </div> : <HeroPortrait hero={hero} source={local?.preview} />}
      <div className="hero-portrait-controls">
        <input ref={input} hidden disabled={disabled} type="file" accept={photoFormats.join(',')}
          aria-label={t('Arquivo de retrato', 'Portrait file')} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void select(file)
          }} />
        <Button variant="outlined" disabled={disabled} onClick={() => input.current?.click()} startIcon={<ImageUp size={16} aria-hidden="true" />}>
          {source || version || local ? t('Trocar imagem', 'Replace image') : t('Escolher imagem', 'Choose image')}
        </Button>
        {source && <>
          <label className="field hero-portrait-zoom">
            <span>Zoom <span aria-hidden="true">{Math.round(frame.zoom * 100)}%</span></span>
            <input type="range" min={1} max={maxPortraitZoom} step={0.05} value={frame.zoom} disabled={disabled}
              aria-valuetext={`${Math.round(frame.zoom * 100)}%`}
              onChange={(event) => adjust({ ...frame, zoom: Number(event.currentTarget.value) })} />
          </label>
          <p className="quiet">{hint}</p>
        </>}
        {target.kind === 'local' && <p className="quiet">{t('A imagem será enviada ao salvar a ficha na nuvem.', 'The image will upload when you save the sheet to the cloud.')}</p>}
      </div>
    </div>}
    {message && <Toast severity="error" onDismiss={() => setMessage('')}>{message}</Toast>}
  </PlayDialog>
}
