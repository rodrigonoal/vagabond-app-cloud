import { Toast } from '../sheet/Toast'
import { ChoiceField, ChoiceOption, Selection } from '../sheet/Selection'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Archive, Download, FolderOpen, RotateCcw, Trash2 } from 'lucide-react'
import type { Page } from '@vagabond/contracts/api'
import type { CampaignImage } from '@vagabond/contracts/assets'
import type { CampaignMember, CampaignSummary } from '@vagabond/contracts/campaigns'
import type { HeroSummary } from '@vagabond/contracts/heroes'
import { useT } from '../sheet/language'
import { CloudError, cloud } from './api'
import { connectCampaign } from './campaign-desk'
import type { CampaignConnection } from './campaign-desk'

export default function CampaignLibrary({ account, active, onOpen, onLeave, canManage }: {
  account: string; active?: CampaignConnection; canManage: boolean
  onOpen: (connection: CampaignConnection) => void; onLeave: () => void
}) {
  const t = useT()
  const [list, setList] = useState<{ items: CampaignSummary[] } | { failed: number }>()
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
    const { signal } = controller
    setList(undefined)
    // Let an immediate remount cancel the pending read before it goes on the wire.
    queueMicrotask(async () => {
      if (signal.aborted) return
      try {
        const { items } = await cloud<Page<CampaignSummary>>('/campaigns?limit=100&trash=' + archived, { account, signal })
        if (!signal.aborted) setList(Array.isArray(items) ? { items } : { failed: 0 })
      } catch (error) {
        if (!signal.aborted) setList({ failed: error instanceof CloudError ? error.status : 0 })
      }
    })
    return () => controller.abort()
  }, [account, archived, reload])
  useEffect(() => () => connectionRequest.current?.abort(), [])

  const openCampaign = async (id: string) => {
    connectionRequest.current?.abort()
    const controller = new AbortController()
    connectionRequest.current = controller
    setBusy(true)
    setError(false)
    try {
      const connection = await connectCampaign(account, id, controller.signal)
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
      const created = await cloud<CampaignSummary>('/campaigns', { account, key: attempt.key, method: 'POST', data: { name: label } })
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
      await cloud(archived ? path + '/restore' : path + '?revision=' + campaign.revision, { account, key: crypto.randomUUID(),
        method: archived ? 'POST' : 'DELETE', data: archived ? { revision: campaign.revision } : undefined })
      if (active?.id === campaign.id) onLeave()
      setManage(undefined)
    } catch { setError(true) }
    finally { setBusy(false); setReload((value) => value + 1) }
  }

  return <div className="cloud-library">
    {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('Não foi possível carregar ou salvar a campanha. Tente novamente.', 'Could not load or save the campaign. Try again.')}</Toast>}
    {canManage && <><form className="cloud-library-actions" onSubmit={(event) => void create(event)}>
      <label className="field">{t('Nome da campanha', 'Campaign name')}
        <input value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={200} required />
      </label>
      <button type="submit" className="button" disabled={busy || !name.trim()}>{t('Criar campanha', 'Create campaign')}</button>
      {active && <button type="button" className="button" onClick={() => onLeave()}>{t('Voltar à mesa local', 'Return to the local table')}</button>}
    </form>
    <div className="cloud-library-actions">
      <button type="button" className="button" aria-pressed={!archived} onClick={() => setArchived(false)}>{t('Ativas', 'Active')}</button>
      <button type="button" className="button" aria-pressed={archived} onClick={() => setArchived(true)}>{t('Lixeira', 'Trash')}</button>
    </div></>}
    {!canManage && active && <button type="button" className="button" onClick={() => onLeave()}>{t('Fechar mesa da campanha', 'Close campaign table')}</button>}
    {!list && <p className="quiet" role="status">{t('Carregando campanhas…', 'Loading campaigns…')}</p>}
    {list && 'failed' in list && <>
      <p role="alert">{list.failed === 401 ? t('Sua sessão expirou. Entre novamente.', 'Your session expired. Sign in again.')
        : list.failed === 403 ? t('Sua conta não tem permissão para consultar as campanhas.', 'Your account does not have permission to list campaigns.')
        : t('Não foi possível consultar a lista de campanhas.', 'Could not fetch the campaign list.')}</p>
      <button type="button" className="button" onClick={() => setReload(value => value + 1)}>{t('Tentar novamente', 'Try again')}</button>
    </>}
    {list && 'items' in list && !list.items.length && !busy && <p className="quiet">{t('Nenhuma campanha encontrada.', 'No campaigns found.')}</p>}
    {list && 'items' in list && <ul className="cloud-hero-list">{list.items.map((item) => <li key={item.id}>
      <div><strong>{item.name}</strong> {item.description && <small>{item.description}</small>}</div>
      <div className="cloud-library-actions">
        {!archived && (item.role === 'gm' || (canManage && item.role === 'owner')) && <button type="button" className="button" onClick={() => void openCampaign(item.id)} disabled={busy}>
          <FolderOpen size={16} aria-hidden="true" />{t('Abrir mesa', 'Open table')}
        </button>}
        {!archived && <button type="button" className="button" disabled={busy} onClick={() => setManage(manage?.id === item.id ? undefined : item)}>
          {t('Participantes', 'Participants')}
        </button>}
        {canManage && !archived && item.role !== 'player' && <button type="button" className="button" disabled={busy}
          onClick={() => setImages(images === item.id ? undefined : item.id)}>{t('Imagens', 'Images')}</button>}
        {canManage && item.role === 'owner' && <button className="icon-action" type="button" disabled={busy}
          aria-label={(archived ? t('Restaurar', 'Restore') : t('Arquivar', 'Archive')) + ' ' + item.name}
          onClick={() => void changeArchive(item)}>{archived ? <RotateCcw size={17} /> : <Archive size={17} />}</button>}
      </div>
      {canManage && images === item.id && <CampaignImages account={account} campaign={item.id} />}
      {manage?.id === item.id && <CampaignParticipants key={item.id} account={account} campaign={item} canManage={canManage} />}
    </li>)}</ul>}
  </div>
}

type SharedHero = Pick<HeroSummary, 'id' | 'name' | 'level' | 'ancestry' | 'heroClass'>

function CampaignParticipants({ account, campaign, canManage }: { account: string; campaign: CampaignSummary; canManage: boolean }) {
  const t = useT()
  const path = '/campaigns/' + campaign.id
  const canManageMembers = canManage && campaign.role === 'owner'
  const [members, setMembers] = useState<CampaignMember[]>([])
  const [heroes, setHeroes] = useState<SharedHero[]>([])
  const [mine, setMine] = useState<HeroSummary[]>([])
  const [accountName, setAccountName] = useState('')
  const memberName = accountName.trim()
  const memberIsUuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(memberName)
  const validMember = memberIsUuid || /^[a-z0-9._]{3,32}$/i.test(memberName)
  const [heroId, setHeroId] = useState('')
  const [role, setRole] = useState<CampaignMember['role']>('player')
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const options = { account, signal: controller.signal }
    void Promise.all([
      cloud<SharedHero[]>(path + '/heroes', options),
      cloud<Page<HeroSummary>>('/heroes?limit=100', options),
      canManageMembers ? cloud<CampaignMember[]>(path + '/members', options) : Promise.resolve([]),
    ]).then(([shared, own, members]) => {
      if (controller.signal.aborted) return
      setHeroes(shared); setMine(own.items); setMembers(members)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [path, account, canManageMembers, reload])

  const update = async (resource: string, method: 'POST' | 'PATCH' | 'DELETE', data?: unknown) => {
    setPending(true)
    setFailed(false)
    try {
      await cloud(path + resource, { account, method, data })
      setReload((value) => value + 1)
      if (resource === '/members') setAccountName('')
      if (resource === '/heroes') setHeroId('')
    } catch { setFailed(true) }
    finally { setPending(false) }
  }

  return <section className="cloud-library cloud-campaign-participants">
    {failed && <Toast severity="error" onDismiss={() => setFailed(false)}>{t('A lista de participantes não pôde ser atualizada.', 'The participant list could not be updated.')}</Toast>}
    <ul>{heroes.map((hero) => <li key={hero.id}>{hero.name} · {t('Nível', 'Level')} {hero.level}
      {(canManage && campaign.role !== 'player' || mine.some((item) => item.id === hero.id)) && <button type="button" className="button" disabled={pending}
        onClick={() => void update('/heroes/' + hero.id, 'DELETE')}>{t('Desvincular', 'Unlink')}</button>}
    </li>)}</ul>
    <ChoiceField className="field" label={t('Vincular meu herói', 'Link my hero')}><Selection searchable value={heroId}
      onChange={(selectedValue) => setHeroId(selectedValue)}>
      <ChoiceOption value="">{t('Escolha uma ficha', 'Choose a hero')}</ChoiceOption>
      {mine.map((hero) => <ChoiceOption value={hero.id} key={hero.id}>{hero.name}</ChoiceOption>)}
    </Selection></ChoiceField>
    <button className="button" type="button" disabled={!heroId || pending} onClick={() => void update('/heroes', 'POST', { heroId })}>
      {t('Vincular ficha', 'Link hero')}
    </button>
    {canManageMembers && <>
      <label className="field">{t('Usuário ou ID da conta', 'Username or account ID')}
        <input value={accountName} onChange={(event) => setAccountName(event.currentTarget.value)} maxLength={36} autoCapitalize="none" spellCheck={false} />
      </label>
      <ChoiceField className="field" label={t('Papel na campanha', 'Campaign role')}><Selection value={role}
        onChange={(selectedValue) => setRole(selectedValue === 'gm' ? 'gm' : 'player')}>
        <ChoiceOption value="player">{t('Jogador', 'Player')}</ChoiceOption><ChoiceOption value="gm">{t('Mestre', 'GM')}</ChoiceOption>
      </Selection></ChoiceField>
      <button className="button" type="button" disabled={!validMember || pending}
        onClick={() => void update('/members', 'POST', { ...(memberIsUuid ? { userId: memberName } : { username: memberName }), role })}>
        {t('Adicionar conta', 'Add account')}</button>
      <ul>{members.map((entry) => <li key={entry.userId}>
        <span>{entry.username ?? entry.userId}</span>
        <Selection aria-label={t('Papel da conta', 'Account role')} value={entry.role} disabled={pending}
          onChange={(selectedValue) => void update('/members/' + entry.userId, 'PATCH', { role: selectedValue })}>
          <ChoiceOption value="player">{t('Jogador', 'Player')}</ChoiceOption><ChoiceOption value="gm">{t('Mestre', 'GM')}</ChoiceOption>
        </Selection>
        <button type="button" className="button" disabled={pending} onClick={() => void update('/members/' + entry.userId, 'DELETE')}>{t('Remover', 'Remove')}</button>
      </li>)}</ul>
    </>}
  </section>
}

function CampaignImages({ account, campaign }: { account: string; campaign: string }) {
  const t = useT()
  const path = '/campaigns/' + campaign + '/assets'
  const [usage, setUsage] = useState<{ items: CampaignImage[]; bytes: number; limitBytes: number }>()
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    void cloud<typeof usage>(path, { account, signal: controller.signal }).then(setUsage)
      .catch(() => { if (!controller.signal.aborted) setUsage(undefined) })
    return () => controller.abort()
  }, [path, account, reload])

  const download = async (item: CampaignImage) => {
    setBusy(true)
    setNotice('')
    try {
      const result = await cloud<{ items: { url: string }[] }>(path + '?' + new URLSearchParams({ urls: item.id }), { account })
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
      await cloud(path + '/' + item.id, { method: 'DELETE', account })
      setReload((value) => value + 1)
    } catch { setNotice(t('A imagem continua disponível. Remova os vínculos ou aguarde a expiração do envio.',
      'The image is still available. Remove its references or wait for the upload to expire.')) }
    finally { setBusy(false) }
  }
  const mb = (size: number) => (size / 1e6).toFixed(2) + ' MB'
  return <section className="cloud-library cloud-campaign-participants">
    {notice && <Toast severity="error" onDismiss={() => setNotice('')}>{notice}</Toast>}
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
