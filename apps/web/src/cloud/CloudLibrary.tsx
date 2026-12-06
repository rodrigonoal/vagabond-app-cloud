import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { Archive, Cloud, Copy, Download, FolderOpen, LogOut, RotateCcw } from 'lucide-react'
import type { Page } from '@vagabond/contracts/api'
import type { HeroRecord, HeroSummary } from '@vagabond/contracts/heroes'
import type { Decisions } from '@vagabond/domain/choices'
import { advanceLevel } from '@vagabond/domain/advance'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import { deleteAccountCampaignDrafts } from './campaign-draft'
import CampaignLibrary from './CampaignLibrary'
import type { CampaignConnection } from './campaign-desk'
import { CloudError, cloud } from './api'
import { clearCloudHeroDrafts, cloudHeroDraft, removeCloudHeroDraft } from './hero-draft'
import type { CloudHero } from './hero-draft'
import './cloud.css'

type Config = { enabled: false } | { enabled: true; url: string; publishableKey: string; provider: 'github' | 'google' }
type CloudSave = { key: string; state: Decisions; id?: string; revision?: number; path: string; method: string; data: unknown }
type Status = 'saving' | 'saved' | 'error' | 'conflict'
type Props = {
  open: boolean
  mode: 'heroes' | 'campaigns'
  campaign?: CampaignConnection
  onOpenCampaign: (campaign: CampaignConnection) => void
  onLeaveCampaign: (keepDraft?: boolean) => void
  onClose: () => void
  active?: CloudHero
  state: Decisions
  saveReady: boolean
  autosave: boolean
  onOpenHero: (hero: CloudHero, state: Decisions, editingBaseline?: Decisions) => void
  onLeaveHero: (keepDraft?: boolean) => void
  onSaveHero: (hero: CloudHero, snapshot: Decisions) => void
}

export default function CloudLibrary({ open, mode, campaign, onOpenCampaign, onLeaveCampaign, onClose, active, state, saveReady, autosave, onOpenHero, onLeaveHero, onSaveHero }: Props) {
  const t = useT()
  const [config, setConfig] = useState<Config>()
  const [client, setClient] = useState<SupabaseClient>()
  const [session, setSession] = useState<Session | null>()
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState<Status>()
  const [trash, setTrash] = useState(false)
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState<Page<HeroSummary>>()
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const owner = session?.user.id
  const token = session?.access_token
  const previouslySignedIn = useRef<string>(undefined)
  const manualSignOut = useRef<{ owner: string; observed: boolean }>(undefined)
  const saved = useRef<{ id: string; state: Decisions }>(undefined)
  const pending = useRef<CloudSave>(undefined)
  const writing = useRef(false)
  const remoteCampaign = useRef(campaign)
  remoteCampaign.current = campaign
  const remoteSelection = useRef(active)
  const principal = useRef(owner)
  remoteSelection.current = active
  principal.current = owner
  const changed = Boolean(active && (saved.current?.id !== active.record.id || saved.current.state !== state))
  const recoveringDraft = active?.draftRevision !== undefined

  useEffect(() => {
    const controller = new AbortController()
    void cloud<Config>('/auth/config', { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return
      setConfig(result)
      if (result.enabled) setClient(createClient(result.url, result.publishableKey, { auth: { flowType: 'pkce' } }))
    }).catch(() => { if (!controller.signal.aborted) setStatus('error') })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!client) return
    const { data: { subscription } } = client.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT' && manualSignOut.current) manualSignOut.current.observed = true
      setSession(next)
    })
    return () => subscription.unsubscribe()
  }, [client])

  useEffect(() => {
    const before = previouslySignedIn.current
    previouslySignedIn.current = owner
    if (before && before !== owner) {
      const discardDrafts = manualSignOut.current?.observed && manualSignOut.current.owner === before
      manualSignOut.current = undefined
      if (remoteSelection.current?.owner === before) onLeaveHero(!discardDrafts)
      if (remoteCampaign.current?.owner === before) onLeaveCampaign(!discardDrafts)
      if (discardDrafts) {
        clearCloudHeroDrafts(before)
        void deleteAccountCampaignDrafts(before).catch(() => undefined)
      }
      saved.current = undefined
      pending.current = undefined
      setPage(undefined)
      setNotice(!owner && !discardDrafts
        ? t('Sua sessão terminou. Entre novamente para retomar seus rascunhos.', 'Your session ended. Sign in again to resume your drafts.')
        : '')
      setStatus(undefined)
    } else if (owner && !before) setNotice('')
  }, [owner, onLeaveHero, onLeaveCampaign, t])

  useEffect(() => {
    if (!open || mode !== 'heroes' || !token) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams({ q: search.trim(), offset: String(offset), limit: '20', trash: String(trash) })
      void cloud<Page<HeroSummary>>('/heroes?' + query, { token, signal: controller.signal }).then(setPage)
        .catch(() => { if (!controller.signal.aborted) { setPage(undefined); setStatus('error') } })
    }, search ? 180 : 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [open, mode, token, offset, search, trash, refresh])

  const save = async (copy = false) => {
    if (!token || !owner || !saveReady || writing.current || (active && active.owner !== owner)) return
    if (recoveringDraft && (!copy || !autosave)) return
    const current = copy ? undefined : active
    const previous = pending.current
    const id = current?.record.id
    const revision = current?.record.revision
    const base = id ? '/heroes/' + id : '/heroes'
    let attempt = previous
    if (!attempt || attempt.state !== state || attempt.id !== id || attempt.revision !== revision) {
      let path = base
      let method = id ? 'PATCH' : 'POST'
      let data: unknown = { estado: state, ...(id && { revision }) }
      const advance = state.progress?.advances?.at(-1)
      if (current && advance?.method === 'manual' && state.progress?.advances?.length === current.record.level
        && JSON.stringify(advanceLevel(current.record.estado, current.record.level + 1, advance.choices)) === JSON.stringify(state)) {
        path += '/level-up'
        method = 'POST'
        data = { revision, level: current.record.level + 1, choices: advance.choices, method: 'manual' }
      }
      attempt = { key: crypto.randomUUID(), state, id, revision, path, method, data }
    }
    pending.current = attempt
    writing.current = true
    setStatus('saving')
    try {
      const record = await cloud<HeroRecord>(attempt.path, {
        token, key: attempt.key, method: attempt.method, data: attempt.data,
      })
      if (record.revision !== (attempt.revision ?? 0) + 1 || record.deletedAt) throw new CloudError(409)
      if (principal.current !== owner || remoteSelection.current?.record.id !== active?.record.id) return
      const next = { record, owner }
      saved.current = { id: record.id, state: attempt.state }
      onSaveHero(next, attempt.state)
      pending.current = undefined
      setStatus('saved')
      setRefresh((value) => value + 1)
    } catch (error) {
      if (principal.current === owner) setStatus(error instanceof CloudError && error.status === 409 ? 'conflict' : 'error')
    } finally { writing.current = false }
  }

  useEffect(() => {
    if (!active || recoveringDraft || !changed || !autosave || !saveReady || !token || status === 'saving' || status === 'error' || status === 'conflict') return
    const timer = window.setTimeout(() => { void save() }, 1200)
    return () => window.clearTimeout(timer)
  })

  const openHero = async (id: string, discard = false) => {
    if (!owner || !token || writing.current) return
    if (active && changed && !discard && !window.confirm(t('Abrir outra ficha? As alterações locais ficam guardadas neste navegador.',
      'Open another hero? Local changes stay in this browser.'))) return
    setBusy(true)
    try {
      const record = await cloud<HeroRecord>('/heroes/' + id, { token })
      if (principal.current !== owner) return
      const hero = { owner, record }
      const cached = cloudHeroDraft(hero)
      if (discard) {
        if ((cached || active?.record.id === id && changed) && !window.confirm(t(
          'Descartar o rascunho local e abrir a ficha da nuvem?', 'Discard the local draft and open the cloud hero?'))) return
        removeCloudHeroDraft(hero)
      }
      saved.current = { id, state: record.estado }
      pending.current = undefined
      const recovered = discard ? undefined : cached
      const draftRevision = recovered && recovered.revision !== record.revision ? recovered.revision : undefined
      onOpenHero({ ...hero, draftRevision }, recovered?.state ?? record.estado, recovered?.editingBaseline)
      setNotice('')
      setStatus(draftRevision !== undefined ? 'conflict' : 'saved')
      onClose()
    } catch {
      if (principal.current === owner) setStatus('error')
    } finally { setBusy(false) }
  }

  const manage = async (item: HeroSummary, operation: 'archive' | 'restore' | 'duplicate' | 'export') => {
    if (!owner || !token || writing.current) return
    if (operation === 'archive' && !window.confirm(t('Mover esta ficha para a lixeira?', 'Move this hero to the trash?'))) return
    setBusy(true)
    try {
      const path = '/heroes/' + item.id
      if (operation === 'export') {
        const backup = await cloud(path + '/export', { token })
        if (principal.current !== owner) return
        const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2) + '\n'], { type: 'application/json' }))
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'vagabond-' + item.id + '.json'
        anchor.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      } else {
        const key = crypto.randomUUID()
        await cloud<HeroRecord>(operation === 'archive' ? path + '?revision=' + item.revision : path + '/' + operation, {
          token, key, method: operation === 'archive' ? 'DELETE' : 'POST',
          data: operation === 'restore' ? { revision: item.revision } : operation === 'duplicate' ? {} : undefined,
        })
        if (principal.current !== owner) return
        if (operation === 'archive' && active?.record.id === item.id) onLeaveHero()
        setRefresh((value) => value + 1)
        setNotice(t('Biblioteca atualizada.', 'Library updated.'))
      }
    } catch (error) {
      if (principal.current === owner) setStatus(error instanceof CloudError && error.status === 409 ? 'conflict' : 'error')
    } finally { setBusy(false) }
  }

  const signIn = async () => {
    if (!client || !config?.enabled) return
    const address = new URL(location.href)
    address.hash = mode === 'campaigns' ? 'gm' : 'ficha'
    address.searchParams.set('cloud', '1')
    const { error } = await client.auth.signInWithOAuth({ provider: config.provider, options: { redirectTo: address.href } })
    if (error) setStatus('error')
  }

  const signOut = async () => {
    if (!client || !owner || writing.current || manualSignOut.current) return
    if (!window.confirm(t('Sair e apagar os rascunhos locais da conta? Exporte antes as alterações que quiser guardar.',
      'Sign out and clear this account’s local drafts? Export any changes you want to keep first.'))) return
    const request = { owner, observed: false }
    manualSignOut.current = request
    try {
      const result = await client.auth.signOut({ scope: 'local' })
      if (result.error && !request.observed) setStatus('error')
    } catch { if (!request.observed) setStatus('error') }
    finally { if (!request.observed && manualSignOut.current === request) manualSignOut.current = undefined }
  }

  const copyAccountId = () => {
    if (!owner) return
    void navigator.clipboard.writeText(owner).then(() => setNotice(t('ID copiado.', 'ID copied.')))
      .catch(() => setNotice(owner))
  }
  const statusText = status === 'saving' ? t('Salvando na nuvem…', 'Saving to the cloud…')
    : status === 'error' ? t('A operação na nuvem falhou. Confira a conexão e tente novamente.', 'The cloud operation failed. Check your connection and try again.')
    : recoveringDraft ? t('A ficha na nuvem mudou. Você está com o rascunho local aberto.', 'The cloud hero changed. You have the local draft open.')
    : status === 'conflict' ? t('A ficha mudou em outra sessão ou a operação foi recusada. Seu rascunho continua disponível.',
      'The hero changed in another session or the operation was refused. Your draft is still available.')
    : changed ? t('Há alterações locais.', 'There are local changes.')
    : active ? t('Ficha salva na nuvem.', 'Hero saved in the cloud.') : notice

  return <>
    {active && <p className="cloud-save-status quiet" role="status">{statusText}</p>}
    <PlayDialog title={mode === 'campaigns' ? t('Campanhas', 'Campaigns') : t('Biblioteca de heróis', 'Hero library')} open={open} onClose={onClose} wide>
      {statusText && <p className="quiet" role="status">{statusText}</p>}
      {!config && !status && <p role="status">{t('Conectando…', 'Connecting…')}</p>}
      {config?.enabled === false && <p>{t('A biblioteca na nuvem está indisponível neste ambiente. Sua ficha local continua disponível.',
        'The cloud library is unavailable in this environment. Your local sheet is still available.')}</p>}
      {config?.enabled && !session && <button className="button" type="button" onClick={() => void signIn()}>
        {config.provider === 'google' ? t('Entrar com Google', 'Sign in with Google') : t('Entrar com GitHub', 'Sign in with GitHub')}
      </button>}
      {session && owner && token && client && mode === 'campaigns' && <div className="cloud-library">
        <div className="cloud-library-actions">
          <button type="button" className="button" onClick={() => void signOut()} disabled={status === 'saving'}>
            <LogOut size={15} aria-hidden="true" />{t('Sair', 'Sign out')}
          </button>
          <button type="button" className="button" onClick={copyAccountId}>{t('Copiar meu ID', 'Copy my ID')}</button>
        </div>
        <CampaignLibrary key={owner} client={client} owner={owner} token={token} active={campaign}
          onOpen={onOpenCampaign} onLeave={onLeaveCampaign} />
      </div>}
      {session && mode === 'heroes' && <div className="cloud-library">
        <div className="cloud-library-actions">
          <span>{session.user.email}</span>
          <button type="button" className="button" onClick={copyAccountId}>{t('Copiar meu ID', 'Copy my ID')}</button>
          <button type="button" className="button" onClick={() => void signOut()} disabled={status === 'saving'}>
            <LogOut size={15} aria-hidden="true" />{t('Sair', 'Sign out')}
          </button>
        </div>
        <div className="cloud-library-actions">
          <button type="button" className="button" disabled={!saveReady || busy || status === 'saving' || recoveringDraft && !autosave}
            onClick={() => void save(!active || recoveringDraft)}>
            <Cloud size={16} aria-hidden="true" />{recoveringDraft ? t('Salvar como nova ficha', 'Save as a new hero')
              : active ? t('Salvar alterações', 'Save changes') : t('Guardar ficha atual na nuvem', 'Save current hero to the cloud')}
          </button>
          {active && (recoveringDraft || status === 'conflict') && <button type="button" className="button" disabled={busy || status === 'saving'}
            onClick={() => void openHero(active.record.id, true)}>
            <RotateCcw size={15} aria-hidden="true" />{t('Reabrir versão da nuvem', 'Reopen cloud version')}
          </button>}
          {active && <button type="button" className="button" disabled={status === 'saving'} onClick={() => onLeaveHero()}>
            {t('Voltar à ficha local', 'Return to local sheet')}
          </button>}
        </div>
        <label className="field">{t('Buscar heróis', 'Search heroes')}
          <input type="search" value={search} maxLength={100} onChange={(event) => { setOffset(0); setSearch(event.currentTarget.value) }} />
        </label>
        <div className="cloud-library-actions">
          <button type="button" className="button" aria-pressed={!trash} onClick={() => { setOffset(0); setTrash(false) }}>{t('Ativos', 'Active')}</button>
          <button type="button" className="button" aria-pressed={trash} onClick={() => { setOffset(0); setTrash(true) }}>{t('Lixeira', 'Trash')}</button>
        </div>
        {page && !page.total && <p className="quiet">{t('Nenhuma ficha encontrada.', 'No heroes found.')}</p>}
        <ul className="cloud-hero-list">
          {page?.items.map((item) => <li key={item.id}>
            <div><strong>{item.name}</strong> <small>{t('Nível', 'Level')} {item.level}</small></div>
            <div className="cloud-library-actions">
              {!trash && <button className="button" type="button" disabled={busy || status === 'saving'} onClick={() => void openHero(item.id)}>
                <FolderOpen size={15} aria-hidden="true" />{t('Abrir', 'Open')}
              </button>}
              {!trash && <button className="icon-action" type="button" disabled={busy || status === 'saving'} onClick={() => void manage(item, 'duplicate')}
                aria-label={t('Duplicar', 'Duplicate') + ' ' + item.name}><Copy size={17} aria-hidden="true" /></button>}
              <button className="icon-action" type="button" disabled={busy || status === 'saving'} onClick={() => void manage(item, 'export')}
                aria-label={t('Exportar', 'Export') + ' ' + item.name}><Download size={17} aria-hidden="true" /></button>
              <button className="icon-action" type="button" disabled={busy || status === 'saving'} onClick={() => void manage(item, trash ? 'restore' : 'archive')}
                aria-label={(trash ? t('Restaurar', 'Restore') : t('Arquivar', 'Archive')) + ' ' + item.name}>
                {trash ? <RotateCcw size={17} aria-hidden="true" /> : <Archive size={17} aria-hidden="true" />}
              </button>
            </div>
          </li>)}
        </ul>
        {page && page.total > page.limit && <div className="cloud-library-actions">
          <button type="button" className="button" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - page.limit))}>{t('Anteriores', 'Previous')}</button>
          <button type="button" className="button" disabled={offset + page.limit >= page.total}
            onClick={() => setOffset(offset + page.limit)}>{t('Próximas', 'Next')}</button>
        </div>}
      </div>}
    </PlayDialog>
  </>
}
