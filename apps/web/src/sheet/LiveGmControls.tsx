
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Heart, Image, Link2, Pause, Play, Radio, Settings2, Square, Users } from 'lucide-react'
import type { LiveOperatorState, LivePublication } from '@vagabond/contracts/live-table'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { cloud } from '../cloud/api'
import type { CampaignConnection } from '../cloud/campaign-desk'
import { useLivePoll, useLivePresence } from '../cloud/live-table'
import { PlayDialog } from './PlayDialog'
import { ChoiceOption, Selection } from './Selection'
import { GmAvatar } from './GmAvatar'
import { useT } from './language'
import { deliveryIcons, useCastingDeliveries } from './SpellSelection'
import './live-table.css'

type PublicationDraft = LivePublication & { version?: number }

export function LiveGmControls({ connection, encounter, session, sessionName, heroes, ready, prepareEncounter, onRemoteMotion, onLiveEditing, goToEncounter }: {
  connection: CampaignConnection; encounter: GmEncounter; session: number; sessionName: string; heroes: readonly GmHero[]; ready: boolean
  prepareEncounter: () => void
  onRemoteMotion: (signal: AbortSignal) => Promise<void>
  onLiveEditing: (value: boolean) => void; goToEncounter: (sessionId: number, encounterId: number) => void
}) {
  const t = useT()
  const deliveries = useCastingDeliveries()
  const path = '/live/campaigns/' + connection.id
  const { owner } = connection
  const table = useLivePoll<LiveOperatorState>(`${path}?session=${session}&encounter=${encounter.id}`, owner)
  const room = table.data?.room
  const roomPath = room && '/live/' + room.id
  const sameEncounter = room?.sessionKey === session && room.encounterKey === encounter.id
  const editingLive = sameEncounter && !!room.operator
  useEffect(() => {
    onLiveEditing(editingLive)
    return () => onLiveEditing(false)
  }, [editingLive, onLiveEditing])
  const [draft, setDraft] = useState<PublicationDraft>()
  const [ending, setEnding] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const request = useRef<AbortController>(undefined)
  const seenMotion = useRef<string>(undefined)
  useLivePresence(room?.operator ? room.id : undefined, owner)
  useEffect(() => () => request.current?.abort(), [])
  const motion = room && room.id + ':' + room.motion
  useEffect(() => {
    if (!motion) { seenMotion.current = undefined; return }
    if (!ready || motion === seenMotion.current) return
    const refresh = new AbortController()
    void onRemoteMotion(refresh.signal).then(() => {
      if (!refresh.signal.aborted) seenMotion.current = motion
    }).catch(() => undefined)
    return () => refresh.abort()
  }, [motion, ready, onRemoteMotion])

  const run = async (target: string, data?: object) => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setMessage('')
    setFailed(false)
    try {
      await cloud(target, { account: owner, method: 'POST', data, signal: controller.signal })
      if (ready && target.endsWith('/end')) await onRemoteMotion(controller.signal).catch(() => undefined)
      setDraft(undefined)
      setEnding(false)
    } catch (error) {
      if (controller.signal.aborted) return
      setFailed(true)
      setMessage(t('Não foi possível aplicar a alteração. Confira o encontro salvo e tente novamente.',
        'Could not apply the change. Check the saved encounter and try again.'))
    } finally {
      if (!controller.signal.aborted) {
        setPending(false)
        table.refresh()
      }
      request.current = undefined
    }
  }

  const title = draft?.version === undefined ? t('Abrir Mesa ao Vivo', 'Start Live Table') : t('Publicação e controle', 'Publication and control')
  const manage = () => {
    prepareEncounter()
    setFailed(false)
    setMessage('')
    setDraft(room ? { version: room.version, background: room.background, pawns: room.pawns, areas: room.areas }
      : { background: false, pawns: [], areas: [] })
  }
  const categories = { hero: t('Protagonista', 'Hero'), enemy: t('Inimigo', 'Enemy'), npc: t('Criatura', 'Creature'), object: t('Objeto', 'Object') }
  const appearance = (token: GmToken) => {
    const hero = heroes.find(({ id }) => token.heroId === id)
    const creature = encounter.enemies.find(({ id }) => token.enemyId === id)
    const name = token.publication?.name || hero?.name || creature?.name || token.name || t('Marcador ' + token.id, 'Marker ' + token.id)
    return { name, color: hero?.color ?? creature?.color ?? token.color, symbol: hero?.symbol ?? creature?.symbol ?? token.symbol,
      category: categories[hero ? 'hero' : creature?.kind ?? token.kind], cloudHeroId: hero?.cloudHeroId }
  }
  const visibility = (label: string, shown: boolean, toggle: () => void, disabled = false) =>
    <button className="icon-action live-visibility" type="button" aria-pressed={shown} aria-label={t('Publicar · ', 'Publish · ') + label}
      title={shown ? t('Publicado', 'Published') : t('Oculto', 'Hidden')} disabled={disabled} onClick={toggle}>
      {shown ? <Eye size={18} aria-hidden="true" /> : <EyeOff size={18} aria-hidden="true" />}
    </button>
  const publishedAreas = (encounter.overlays ?? []).filter(({ public: visible }) => visible)
  const previous = table.data?.previous
  const linked = new Set(table.data?.heroes.map(({ id }) => id))
  const suggestions = encounter.tokens.flatMap((token) => {
    const heroId = token.heroId === undefined ? undefined : heroes.find(({ id }) => id === token.heroId)?.cloudHeroId
    return heroId && linked.has(heroId) ? [{ tokenId: token.id, heroId }] : []
  })

  return <section className="live-gm-controls" aria-label={t('Mesa ao Vivo', 'Live Table')}>
    {!room ? <>
      <button type="button" className="gm-button" onClick={manage}
        disabled={pending || !ready || !table.data || encounter.grid?.mode === 'hex'}>
        <Radio size={16} aria-hidden="true" />{t('Abrir Mesa ao Vivo', 'Start Live Table')}
      </button>
      {encounter.grid?.mode === 'hex' && <small>{t('Disponível em grades quadradas.', 'Available on square grids.')}</small>}
      {table.failure !== undefined && <small>{t('Mesa ao vivo indisponível.', 'Live Table unavailable.')}</small>}
    </> : <>
      <span className="live-room-summary" role="status"><Radio size={16} aria-hidden="true" />
        <strong>{t('Mesa ao Vivo', 'Live Table')}</strong>
        <span>{room.movement ? t('Movimento liberado', 'Movement enabled') : t('Movimento pausado', 'Movement paused')}</span>
        {!table.online && <span>{t('Reconectando…', 'Reconnecting…')}</span>}
        {room.away && table.online && <span>{t('Controle do Mestre ausente', 'GM operator away')}</span>}
      </span>
      <button type="button" className="gm-button" onClick={() => {
        const url = new URL(location.href)
        url.hash = 'mesa/' + room.id
        void navigator.clipboard.writeText(url.href).then(() => {
          setFailed(false); setMessage(t('Link copiado.', 'Link copied.'))
        }).catch(() => { setFailed(false); setMessage(url.href) })
      }}><Link2 size={16} aria-hidden="true" />{t('Copiar link', 'Copy link')}</button>
      {!sameEncounter && <button type="button" className="gm-button" onClick={() => goToEncounter(room.sessionKey, room.encounterKey)}>
        <ArrowRight size={16} aria-hidden="true" />{room.title || t('Ir ao encontro ao vivo', 'Go to live encounter')}
      </button>}
      {room.operator && <>
        <button type="button" className="gm-button" disabled={!sameEncounter || !ready || pending || !table.online} onClick={manage}>
          <Settings2 size={16} aria-hidden="true" />{t('Publicação e controle', 'Publication and control')}
        </button>
        <button type="button" className="gm-button" disabled={pending || !table.online} onClick={() =>
          void run(roomPath + '/movement', { enabled: !room.movement, version: room.version })}>
          {room.movement ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {room.movement ? t('Pausar movimento', 'Pause movement') : t('Liberar movimento', 'Enable movement')}
        </button>
        <button type="button" className="gm-button" disabled={pending || !table.online} onClick={() => setEnding(true)}>
          <Square size={14} aria-hidden="true" />{t('Encerrar', 'End session')}
        </button>
      </>}
      <span className="live-room-players" title={room.activePlayers.join(', ')}>
        <Users size={15} aria-hidden="true" />
        {room.activePlayers.length ? room.activePlayers.map((username) =>
          table.data?.heroes.find((hero) => hero.username === username)?.name || username).join(', ')
          : t('Nenhum jogador ativo', 'No active players')}
      </span>
    </>}
    {message && !draft && !ending && <small role={failed ? 'alert' : 'status'}>{message}</small>}

    <PlayDialog title={title} open={!!draft} onClose={() => { if (!pending) setDraft(undefined) }} wide className="live-publication-dialog"
      footer={draft && <div className="live-publication-footer">
        <span><strong>{draft.pawns.length}</strong> {draft.pawns.length === 1 ? t('peão publicado', 'pawn published') : t('peões publicados', 'pawns published')}
          {draft.version === undefined && <> · <Pause size={13} aria-hidden="true" />{t('Movimento pausado', 'Movement paused')}</>}
        </span>
        <button type="button" className="button primary" disabled={!ready || pending} onClick={() => {
          const publication = { background: draft.background, pawns: draft.pawns, areas: draft.areas, revision: connection.revision() }
          if (draft.version === undefined) void run(path, { ...publication, sessionKey: session, encounterKey: encounter.id })
          else if (roomPath) void run(roomPath + '/publication', { ...publication, version: draft.version })
        }}>{draft.version === undefined ? t('Abrir mesa', 'Start table') : t('Salvar publicação', 'Save publication')}</button>
      </div>}>
      {draft && <div className="live-publication">
        <div className="live-publication-intro">
          <h3>{encounter.name || t('Encontro', 'Encounter')}</h3>
          {sessionName && <small>{sessionName}</small>}
          <small>{t('Publique pelo olho. O coração compartilha PV e Armadura da criatura com seu controlador.',
            'Publish with the eye. The heart shares a creature’s HP and Armor with its controller.')}</small>
          {draft.version === undefined && (previous || suggestions.length > 0) && <button type="button" className="gm-button"
            disabled={!ready || pending || !table.online} onClick={() => setDraft(previous ?? { background: false, pawns: suggestions, areas: [] })}>
            {previous ? t('Reutilizar publicação anterior', 'Reuse previous publication') : t('Sugerir protagonistas vinculados', 'Suggest linked heroes')}
          </button>}
          {!ready && <small role="status">{t('Aguardando salvar o encontro…', 'Waiting for the encounter to save…')}</small>}
        </div>
        <section className="live-publication-group" aria-label={t('Peões', 'Pawns')}>
          <div className="live-pawn-setting live-pawn-head" aria-hidden="true">
            <span>{t('Peão', 'Pawn')}</span><span>{t('Controle', 'Controller')}</span><span className="live-vitals-label">{t('PV', 'HP')}</span><Eye size={16} />
          </div>
          <ul className="live-publication-list">
            {encounter.tokens.map((token) => {
              const pin = draft.pawns.find(({ tokenId }) => tokenId === token.id)
              const pawn = appearance(token)
              const options = table.data?.heroes.filter(({ id }) => token.heroId === undefined || id === pawn.cloudHeroId) ?? []
              return <li key={token.id} className="live-pawn-setting" data-published={!!pin}>
                <span className="live-pawn-identity">
                  <GmAvatar {...pawn} />
                  <span><strong>{pawn.name}</strong><small>{pawn.category}</small></span>
                </span>
                {token.kind !== 'object' && options.length ? <Selection aria-label={t('Controle · ', 'Control · ') + pawn.name}
                  disabled={!pin || pending} value={pin?.heroId ?? ''} onChange={(heroId) => setDraft({
                    ...draft, pawns: draft.pawns.map((item) => item === pin ? { ...pin, heroId: heroId || undefined, vitals: undefined } : item),
                  })}>
                  <ChoiceOption value="">{t('Somente Mestre', 'GM only')}</ChoiceOption>
                  {options.map(({ id, name, username }) => <ChoiceOption key={id} value={id}>{name} · {username}</ChoiceOption>)}
                </Selection> : <small className="quiet">{t('Somente Mestre', 'GM only')}</small>}
                {token.enemyId !== undefined && pin?.heroId ? <button className="icon-action live-visibility" type="button"
                  aria-pressed={!!pin.vitals} aria-label={t('Compartilhar PV e Armadura · ', 'Share HP and Armor · ') + pawn.name}
                  title={t('Compartilhar PV e Armadura com o controlador', 'Share HP and Armor with the controller')}
                  disabled={pending} onClick={() => setDraft({
                    ...draft, pawns: draft.pawns.map((item) => item === pin ? { ...pin, vitals: pin.vitals ? undefined : true } : item),
                  })}><Heart size={16} aria-hidden="true" /></button> : <span aria-hidden="true" />}
                {visibility(pawn.name, !!pin, () => {
                  const rest = draft.pawns.filter(({ tokenId }) => tokenId !== token.id)
                  setDraft({ ...draft, pawns: pin ? rest : [...rest, { tokenId: token.id }] })
                }, pending)}
              </li>
            })}
            {!encounter.tokens.length && <li className="live-publication-item quiet">{t('Nenhum peão neste encontro.', 'No pawns in this encounter.')}</li>}
          </ul>
        </section>
        <section className="live-publication-group" aria-label={t('Mapa e áreas', 'Map and areas')}>
          <div className="live-publication-item">
            <Image size={17} aria-hidden="true" />
            <span><strong>{t('Imagem de fundo', 'Map background')}</strong>
              <small>{encounter.underlay ? t('O arquivo inteiro fica visível aos jogadores.', 'Players will see the entire image.')
                : t('Este encontro usa a grade sem imagem.', 'This encounter uses the grid without an image.')}</small></span>
            {visibility(t('Imagem de fundo', 'Map background'), draft.background,
              () => setDraft({ ...draft, background: !draft.background }), !encounter.underlay || pending)}
          </div>
          {publishedAreas.map(({ id, name, tool }) => {
            const Icon = deliveryIcons[tool]
            const shape = deliveries.find(({ id }) => id === tool)?.name ?? tool
            return <div key={id} className="live-publication-item">
            <Icon size={17} aria-hidden="true" />
            <span><strong>{name || shape}</strong><small>{shape}</small></span>
            {visibility(name || shape, draft.areas.includes(id), () => {
              const areas = draft.areas.includes(id) ? draft.areas.filter((area) => area !== id) : [...draft.areas, id]
              setDraft({ ...draft, areas })
            }, pending)}
          </div>})}
        </section>
        {message && <small role="alert">{message}</small>}
      </div>}
    </PlayDialog>
    <PlayDialog title={t('Encerrar Mesa ao Vivo?', 'End Live Table?')} open={ending} onClose={() => { if (!pending) setEnding(false) }}
      footer={<button type="button" className="button primary" disabled={pending || !roomPath}
        onClick={() => void run(roomPath + '/end')}>{t('Encerrar sessão', 'End session')}</button>}>
      <p>{t('Os peões permanecem nas posições atuais. Os jogadores perdem o acesso a esta sessão.',
        'Pawns remain in their current positions. Players lose access to this session.')}</p>
      {message && failed && <small role="alert">{message}</small>}
    </PlayDialog>
  </section>
}
