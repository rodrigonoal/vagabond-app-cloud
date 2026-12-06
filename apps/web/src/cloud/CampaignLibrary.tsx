import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Archive, Download, FolderOpen, RotateCcw, Trash2 } from 'lucide-react'
import type { Page } from '@vagabond/contracts/api'
import type { CampaignImage } from '@vagabond/contracts/assets'
import type { CampaignMember, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroSummary } from '@vagabond/contracts/heroes'
import { useT } from '../sheet/language'
import { cloud } from './api'
import { connectCampaign } from './campaign-desk'
import type { CampaignConnection } from './campaign-desk'

export default function CampaignLibrary({ client, owner, token, active, onOpen, onLeave }: {
  client: SupabaseClient; owner: string; token: string; active?: CampaignConnection
  onOpen: (connection: CampaignConnection) => void; onLeave: () => void
}) {
  const t = useT()
  const [results, setResults] = useState<CampaignSummary[]>([])
  const [name, setName] = useState('')
  const [archived, setArchived] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState(false)
  const [manage, setManage] = useState<CampaignSummary>()
  const [images, setImages] = useState<string>()
  const connectionRequest = useRef<AbortController>(undefined)
  const creation = useRef<{ name: string; key: string }>(undefined)
  useEffect(() => {
    const controller = new AbortController()
    void cloud<Page<CampaignSummary>>('/campaigns?limit=100&trash=' + archived, { token, signal: controller.signal })
      .then(({ items }) => { if (!controller.signal.aborted) setResults(items) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [token, archived, reload])
  useEffect(() => () => connectionRequest.current?.abort(), [])

  const openCampaign = async (id: string) => {
    connectionRequest.current?.abort()
    const controller = new AbortController()
    connectionRequest.current = controller
    setBusy(true)
    setError(false)
    try {
      const connection = await connectCampaign(client, owner, id, controller.signal)
      if (!controller.signal.aborted) onOpen(connection)
    } catch { if (!controller.signal.aborted) setError(true) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  const create = async (event: FormEvent) => {
    event.preventDefault()
    const label = name.trim()
    if (busy || !label) return
    const attempt = creation.current?.name === label ? creation.current : { name: label, key: crypto.randomUUID() }
    creation.current = attempt
    setBusy(true)
    setError(false)
    try {
      const created = await cloud<CampaignSummary>('/campaigns', { token, key: attempt.key, method: 'POST', data: { name: label } })
      creation.current = undefined
      setName('')
      setReload((value) => value + 1)
      await openCampaign(created.id)
    } catch { setError(true) }
    finally { setBusy(false) }
  }
  const changeArchive = async (campaign: CampaignSummary) => {
    if (busy || (!archived && !window.confirm(t('Arquivar esta campanha?', 'Archive this campaign?')))) return
    setBusy(true)
    setError(false)
    try {
      const path = '/campaigns/' + campaign.id
      await cloud(archived ? path + '/restore' : path + '?revision=' + campaign.revision, { token, key: crypto.randomUUID(),
        method: archived ? 'POST' : 'DELETE', data: archived ? { revision: campaign.revision } : undefined })
      if (active?.id === campaign.id) onLeave()
      setManage(undefined)
    } catch { setError(true) }
    finally { setBusy(false); setReload((value) => value + 1) }
  }

  return <div className="cloud-library">
    {error && <p role="alert">{t('Não foi possível carregar ou salvar a campanha. Tente novamente.', 'Could not load or save the campaign. Try again.')}</p>}
    <form className="cloud-library-actions" onSubmit={(event) => void create(event)}>
      <label className="field">{t('Nome da campanha', 'Campaign name')}
        <input value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={200} required />
      </label>
      <button type="submit" className="button" disabled={busy || !name.trim()}>{t('Criar campanha', 'Create campaign')}</button>
      {active && <button type="button" className="button" onClick={onLeave}>{t('Voltar à mesa local', 'Return to the local table')}</button>}
    </form>
    <div className="cloud-library-actions">
      <button type="button" className="button" aria-pressed={!archived} onClick={() => setArchived(false)}>{t('Ativas', 'Active')}</button>
      <button type="button" className="button" aria-pressed={archived} onClick={() => setArchived(true)}>{t('Lixeira', 'Trash')}</button>
    </div>
    {!results.length && !busy && <p className="quiet">{t('Nenhuma campanha encontrada.', 'No campaigns found.')}</p>}
    <ul className="cloud-hero-list">{results.map((item) => <li key={item.id}>
      <div><strong>{item.name}</strong> {item.description && <small>{item.description}</small>}</div>
      <div className="cloud-library-actions">
        {!archived && item.role !== 'player' && <button type="button" className="button" onClick={() => void openCampaign(item.id)} disabled={busy}>
          <FolderOpen size={16} aria-hidden="true" />{t('Abrir mesa', 'Open table')}
        </button>}
        {!archived && <button type="button" className="button" disabled={busy} onClick={() => setManage(manage?.id === item.id ? undefined : item)}>
          {t('Participantes', 'Participants')}
        </button>}
        {!archived && item.role !== 'player' && <button type="button" className="button" disabled={busy}
          onClick={() => setImages(images === item.id ? undefined : item.id)}>{t('Imagens', 'Images')}</button>}
        {item.role === 'owner' && <button className="icon-action" type="button" disabled={busy}
          aria-label={(archived ? t('Restaurar', 'Restore') : t('Arquivar', 'Archive')) + ' ' + item.name}
          onClick={() => void changeArchive(item)}>{archived ? <RotateCcw size={17} /> : <Archive size={17} />}</button>}
      </div>
      {images === item.id && <CampaignImages token={token} campaign={item.id} />}
      {manage?.id === item.id && <CampaignParticipants key={item.id} token={token} campaign={item} />}
    </li>)}</ul>
  </div>
}

type SharedHero = Pick<HeroSummary, 'id' | 'name' | 'level' | 'ancestry' | 'heroClass'>

function CampaignParticipants({ token, campaign }: { token: string; campaign: CampaignSummary }) {
  const t = useT()
  const path = '/campaigns/' + campaign.id
  const [members, setMembers] = useState<CampaignMember[]>([])
  const [heroes, setHeroes] = useState<SharedHero[]>([])
  const [mine, setMine] = useState<HeroSummary[]>([])
  const [userId, setUserId] = useState('')
  const [heroId, setHeroId] = useState('')
  const [role, setRole] = useState<CampaignMember['role']>('player')
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const options = { token, signal: controller.signal }
    void Promise.all([
      cloud<SharedHero[]>(path + '/heroes', options),
      cloud<Page<HeroSummary>>('/heroes?limit=100', options),
      campaign.role === 'owner' ? cloud<CampaignMember[]>(path + '/members', options) : Promise.resolve([]),
    ]).then(([shared, own, members]) => {
      if (controller.signal.aborted) return
      setHeroes(shared); setMine(own.items); setMembers(members)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [path, token, campaign.role, reload])

  const update = async (resource: string, method: 'POST' | 'PATCH' | 'DELETE', data?: unknown) => {
    setPending(true)
    setFailed(false)
    try {
      await cloud(path + resource, { token, method, data })
      setReload((value) => value + 1)
      if (resource === '/members') setUserId('')
      if (resource === '/heroes') setHeroId('')
    } catch { setFailed(true) }
    finally { setPending(false) }
  }

  return <section className="cloud-library cloud-campaign-participants">
    {failed && <p role="alert">{t('A lista de participantes não pôde ser atualizada.', 'The participant list could not be updated.')}</p>}
    <ul>{heroes.map((hero) => <li key={hero.id}>{hero.name} · {t('Nível', 'Level')} {hero.level}
      {(campaign.role !== 'player' || mine.some((item) => item.id === hero.id)) && <button type="button" className="button" disabled={pending}
        onClick={() => void update('/heroes/' + hero.id, 'DELETE')}>{t('Desvincular', 'Unlink')}</button>}
    </li>)}</ul>
    <label className="field">{t('Vincular meu herói', 'Link my hero')}<select value={heroId}
      onChange={(event) => setHeroId(event.currentTarget.value)}>
      <option value="">{t('Escolha uma ficha', 'Choose a hero')}</option>
      {mine.map((hero) => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
    </select></label>
    <button className="button" type="button" disabled={!heroId || pending} onClick={() => void update('/heroes', 'POST', { heroId })}>
      {t('Vincular ficha', 'Link hero')}
    </button>
    {campaign.role === 'owner' && <>
      <label className="field">{t('ID da conta a adicionar', 'Account ID to add')}
        <input value={userId} onChange={(event) => setUserId(event.currentTarget.value)} maxLength={36} />
      </label>
      <label className="field">{t('Papel na campanha', 'Campaign role')}<select value={role}
        onChange={(event) => setRole(event.currentTarget.value === 'gm' ? 'gm' : 'player')}>
        <option value="player">{t('Jogador', 'Player')}</option><option value="gm">{t('Mestre', 'GM')}</option>
      </select></label>
      <button className="button" type="button" disabled={userId.trim().length !== 36 || pending}
        onClick={() => void update('/members', 'POST', { userId: userId.trim(), role })}>{t('Adicionar conta', 'Add account')}</button>
      <ul>{members.map((entry) => <li key={entry.userId}>
        <code>{entry.userId}</code>
        <select aria-label={t('Papel da conta', 'Account role')} value={entry.role} disabled={pending}
          onChange={(event) => void update('/members/' + entry.userId, 'PATCH', { role: event.currentTarget.value })}>
          <option value="player">{t('Jogador', 'Player')}</option><option value="gm">{t('Mestre', 'GM')}</option>
        </select>
        <button type="button" className="button" disabled={pending} onClick={() => void update('/members/' + entry.userId, 'DELETE')}>{t('Remover', 'Remove')}</button>
      </li>)}</ul>
    </>}
  </section>
}

function CampaignImages({ token, campaign }: { token: string; campaign: string }) {
  const t = useT()
  const path = '/campaigns/' + campaign + '/assets'
  const [usage, setUsage] = useState<{ items: CampaignImage[]; bytes: number; limitBytes: number }>()
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    void cloud<typeof usage>(path, { token, signal: controller.signal }).then(setUsage)
      .catch(() => { if (!controller.signal.aborted) setUsage(undefined) })
    return () => controller.abort()
  }, [path, token, reload])

  const download = async (item: CampaignImage) => {
    setBusy(true)
    setNotice('')
    try {
      const result = await cloud<{ items: { url: string }[] }>(path + '?' + new URLSearchParams({ urls: item.id }), { token })
      const response = await fetch(result.items[0].url, { cache: 'no-store', credentials: 'omit' })
      if (!response.ok) throw new Error('Image fetch failed')
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = item.filename
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch { setNotice(t('A imagem não pôde ser baixada.', 'The image could not be downloaded.')) }
    finally { setBusy(false) }
  }
  const remove = async (item: CampaignImage) => {
    if (!window.confirm(t('Excluir esta imagem da nuvem?', 'Remove this image from cloud storage?'))) return
    setBusy(true)
    setNotice('')
    try {
      await cloud(path + '/' + item.id, { method: 'DELETE', token })
      setReload((value) => value + 1)
    } catch { setNotice(t('A imagem continua disponível. Remova os vínculos ou aguarde a expiração do envio.',
      'The image is still available. Remove its references or wait for the upload to expire.')) }
    finally { setBusy(false) }
  }
  const mb = (size: number) => (size / 1e6).toFixed(2) + ' MB'
  return <section className="cloud-library cloud-campaign-participants">
    {notice && <p role="status">{notice}</p>}
    {usage && <p>{t('Armazenamento da campanha', 'Campaign storage')} · {mb(usage.bytes)} / {mb(usage.limitBytes)}</p>}
    <ul className="cloud-hero-list">{usage?.items.map((item) => <li key={item.id}>
      <span>{item.filename} <small>{item.originalOf ? t('Original', 'Original') : t('Mapa', 'Map')} · {mb(item.bytes)}
        {item.status !== 'ready' && ' · ' + t('Envio pendente', 'Pending upload')}</small></span>
      <div className="cloud-library-actions">
        {item.status === 'ready' && <button className="icon-action" type="button" disabled={busy} onClick={() => void download(item)}
          aria-label={t('Baixar imagem', 'Download image') + ' ' + item.filename}><Download size={16} aria-hidden="true" /></button>}
        <button className="icon-action" type="button" disabled={busy} onClick={() => void remove(item)}
          aria-label={t('Excluir imagem', 'Delete image') + ' ' + item.filename}><Trash2 size={16} aria-hidden="true" /></button>
      </div>
    </li>)}</ul>
  </section>
}
