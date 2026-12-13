import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Archive, ArrowLeft, ChevronDown, CircleUserRound, CloudUpload, Copy, KeyRound, LoaderCircle, RotateCcw, Save, Search, UsersRound } from 'lucide-react'
import type { AccountIdentity, Page } from '@vagabond/contracts/api'
import type { HeroRecord, HeroSummary } from '@vagabond/contracts/heroes'
import type { Decisions } from '@vagabond/domain/choices'
import { advanceLevel } from '@vagabond/domain/advance'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import { clearGmOriginalDrafts } from '../storage/gm-image-store'
import { deleteAccountCampaignDrafts } from './campaign-draft'
import AccountForms from './AccountForms'
import HeroCard, { heroIdentity } from './HeroCards'
import type { HeroOperation, LibraryHero } from './HeroCards'
import { HeroSharingDialog } from './HeroSharingDialog'
import { HeroPortrait } from './HeroPortrait'
import { cacheCloudPortrait, clearAccountPortraits, portraitJpegPrefix } from './portrait-draft'
import type { PortraitDraft } from './portrait-draft'
import { useLanguage } from '../sheet/language'
import type { CampaignConnection } from './campaign-desk'
import { CloudError, cloud, cloudSessionCheck } from './api'
import { clearCloudHeroDrafts, cloudHeroDraft, removeCloudHeroDraft } from './hero-draft'
import type { CloudHero } from './hero-draft'

const CampaignLibrary = lazy(() => import('./CampaignLibrary'))
const HeroPortraitEditor = lazy(() => import('./HeroPortraitEditor'))

type Config = { enabled: boolean }
type CloudSave = { key: string; state: Decisions; id?: string; revision?: number; path: string; method: string; data: unknown; portrait?: PortraitDraft }
type Status = 'saving' | 'saved' | 'error' | 'conflict'
export type AccountAccess = { owner?: string; gm?: boolean }
type Props = {
  campaignsOpen: boolean
  heroesVisible: boolean
  sheetVisible: boolean
  campaign?: CampaignConnection
  onOpenCampaign: (campaign: CampaignConnection) => void
  onLeaveCampaign: (keepDraft?: boolean) => void
  onClose: () => void
  accountDialog: boolean
  closeAccountDialog: () => void
  onSessionChange: (access: AccountAccess) => void
  sheetSaveSlot: HTMLSpanElement | null
  sheetSyncSlot: HTMLDivElement | null
  playSaveRequest: number
  renderHero: (hero: HeroRecord) => ReactNode
  editingSheetPortrait: boolean
  onCloseSheetPortrait: () => void
  onPortraitChange: (id: string, version: string | null, owner: string) => void
  localPortrait?: PortraitDraft
  active?: CloudHero
  state: Decisions
  saveReady: boolean
  canCopyDraft: boolean
  tableHero?: { id: string; account: string; signal: AbortSignal; done: (opened: boolean) => void }
  onOpenHero: (hero: CloudHero, state: Decisions, editingBaseline?: Decisions) => void
  onLeaveHero: (keepDraft?: boolean) => void
  onSaveHero: (hero: CloudHero, snapshot: Decisions) => void
}

export default function CloudLibrary({ campaignsOpen, heroesVisible, sheetVisible, campaign, onOpenCampaign, onLeaveCampaign,
  onClose, accountDialog, closeAccountDialog, onSessionChange, sheetSaveSlot, sheetSyncSlot, playSaveRequest, renderHero, editingSheetPortrait, onCloseSheetPortrait, onPortraitChange,
  localPortrait, active, state, saveReady, canCopyDraft, tableHero, onOpenHero, onLeaveHero, onSaveHero }: Props) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [config, setConfig] = useState<Config>()
  const [session, setSession] = useState<AccountIdentity | null>()
  const [directoryAccess, setDirectoryAccess] = useState<{ account: string; allowed: boolean; gm: boolean }>()
  const [sharing, setSharing] = useState<{ account: string; hero: HeroSummary }>()
  const [scope, setScope] = useState<'all' | 'mine'>()
  const [inspection, setInspection] = useState<{ account: string; card: LibraryHero; record: HeroRecord }>()
  const [accountMenu, setAccountMenu] = useState<HTMLElement | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState(false)
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState<Status>()
  const [trash, setTrash] = useState(false)
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [listing, setListing] = useState<{ request: string; page: Page<LibraryHero> }>()
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const owner = session?.id
  const accessChecked = !!owner && directoryAccess?.account === owner
  const directoryAllowed = accessChecked && directoryAccess?.allowed === true
  const gmAllowed = accessChecked && directoryAccess?.gm === true
  const directory = directoryAllowed && scope !== 'mine'
  const query = new URLSearchParams({ q: search.trim(), offset: String(offset), limit: '20', trash: String(trash) })
  if (directory) query.set('scope', 'all')
  const request = '/heroes?' + query
  const listKey = owner ? owner + request : ''
  const page = listing?.request === listKey ? listing.page : undefined
  const inspected = directoryAllowed && inspection?.account === owner ? inspection : undefined
  const portraitTarget = sheetVisible && editingSheetPortrait && active?.owner === owner ? active?.record : undefined
  const detailRequest = useRef<AbortController>(undefined)
  const heroHeading = useRef<HTMLHeadingElement>(null)
  const previouslySignedIn = useRef<string>(undefined)
  const manualSignOut = useRef<{ owner: string; observed: boolean }>(undefined)
  const sessionChanges = useRef(0)
  const saved = useRef<{ id: string; state: Decisions }>(undefined)
  const pending = useRef<CloudSave>(undefined)
  const writing = useRef(false)
  const handledPlaySave = useRef(0)
  const remoteCampaign = useRef(campaign)
  remoteCampaign.current = campaign
  const remoteSelection = useRef(active)
  const principal = useRef(owner)
  remoteSelection.current = active
  principal.current = owner
  const changed = Boolean(active && (saved.current?.id !== active.record.id
    || (saved.current.state !== state && JSON.stringify(saved.current.state) !== JSON.stringify(state))))
  const recoveringDraft = active?.draftRevision !== undefined

  useEffect(() => {
    const controller = new AbortController()
    void cloud<Config>('/auth/config', { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return
      setConfig(result)
    }).catch(() => {
      if (!controller.signal.aborted) { setConfig({ enabled: false }); setStatus('error') }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!config?.enabled) return
    let activeCheck: AbortController | undefined
    const check = () => {
      activeCheck?.abort()
      const request = new AbortController()
      activeCheck = request
      const version = sessionChanges.current
      void cloud<{ user: AccountIdentity | null }>('/auth/get-session', { signal: request.signal }).then(({ user }) => {
        if (!request.signal.aborted && version === sessionChanges.current) setSession(user)
      }).catch(() => {
        if (!request.signal.aborted && version === sessionChanges.current) { setSession(null); setStatus('error') }
      })
    }
    check()
    window.addEventListener('focus', check)
    window.addEventListener(cloudSessionCheck, check)
    return () => {
      activeCheck?.abort()
      window.removeEventListener('focus', check)
      window.removeEventListener(cloudSessionCheck, check)
    }
  }, [config?.enabled])

  useEffect(() => {
    if (config?.enabled === false || session !== undefined) {
      onSessionChange({ owner, gm: owner && !accessChecked ? undefined : gmAllowed })
    }
  }, [config?.enabled, session, owner, accessChecked, gmAllowed, onSessionChange])

  useEffect(() => {
    if (!owner) return
    let activeCheck: AbortController | undefined
    const check = () => {
      activeCheck?.abort()
      const request = new AbortController()
      activeCheck = request
      void cloud<{ canReadAllHeroes: boolean; canUseGmTools: boolean }>('/account/hero-directory', { account: owner, signal: request.signal }).then((result) => {
        if (!request.signal.aborted) setDirectoryAccess({ account: owner, allowed: result.canReadAllHeroes === true, gm: result.canUseGmTools === true })
      }).catch(() => {
        if (!request.signal.aborted) setDirectoryAccess({ account: owner, allowed: false, gm: false })
      })
    }
    check()
    window.addEventListener('focus', check)
    return () => { activeCheck?.abort(); window.removeEventListener('focus', check) }
  }, [owner])

  useEffect(() => {
    if (!heroesVisible || !directoryAllowed) setInspection(undefined)
    return () => detailRequest.current?.abort()
  }, [heroesVisible, directoryAllowed, owner])

  useEffect(() => {
    if (inspected) heroHeading.current?.focus()
  }, [inspected])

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
        void clearAccountPortraits(before).catch(() => undefined)
        void deleteAccountCampaignDrafts(before).catch(() => undefined)
        void clearGmOriginalDrafts(before).catch(() => undefined)
      }
      saved.current = undefined
      pending.current = undefined
      setListing(undefined)
      setDirectoryAccess(undefined)
      setInspection(undefined)
      setScope(undefined)
      setTrash(false)
      setSearch('')
      setOffset(0)
      setAccountMenu(null)
      setChangingPassword(false)
      setNotice(!owner && !discardDrafts
        ? t('Sua sessão terminou. Entre novamente para retomar seus rascunhos.', 'Your session ended. Sign in again to resume your drafts.')
        : '')
      setStatus(undefined)
    } else if (owner && !before) setNotice('')
  }, [owner, onLeaveHero, onLeaveCampaign, t])

  useEffect(() => {
    if (!heroesVisible || !owner || !accessChecked) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void cloud<Page<LibraryHero>>(request, { account: owner, signal: controller.signal }).then((results) => {
        if (!controller.signal.aborted) setListing({ request: listKey, page: results })
      }).catch((error) => {
        if (controller.signal.aborted) return
        setListing(undefined)
        if (directory && error instanceof CloudError && error.status === 403) setDirectoryAccess({ account: owner, allowed: false, gm: false })
        else setStatus('error')
      })
    }, search ? 180 : 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [heroesVisible, owner, accessChecked, request, listKey, directory, search, refresh])

  const save = async (copy = false) => {
    if (!owner || !saveReady || writing.current || (active && active.owner !== owner)) return
    if (recoveringDraft && (!copy || !canCopyDraft)) return
    const current = copy ? undefined : active
    const previous = pending.current
    const id = current?.record.id
    const revision = current?.record.revision
    const portrait = active ? undefined : localPortrait
    const base = id ? '/heroes/' + id : '/heroes'
    let attempt = previous
    if (!attempt || attempt.state !== state || attempt.id !== id || attempt.revision !== revision || attempt.portrait !== portrait) {
      let path = base
      let method = id ? 'PATCH' : 'POST'
      let data: unknown = { estado: state, ...(id && { revision }),
        ...(portrait && { portrait: portrait.preview.slice(portraitJpegPrefix.length) }),
      }
      const advance = state.progress?.advances?.at(-1)
      if (current && advance?.method === 'manual' && state.progress?.advances?.length === current.record.level
        && JSON.stringify(advanceLevel(current.record.estado, current.record.level + 1, advance.choices)) === JSON.stringify(state)) {
        path += '/level-up'
        method = 'POST'
        data = { revision, level: current.record.level + 1, choices: advance.choices, method: 'manual' }
      }
      attempt = { key: crypto.randomUUID(), state, id, revision, path, method, data, portrait }
    }
    pending.current = attempt
    writing.current = true
    setStatus('saving')
    try {
      const record = await cloud<HeroRecord>(attempt.path, {
        account: owner, key: attempt.key, method: attempt.method, data: attempt.data,
      })
      if (record.revision !== (attempt.revision ?? 0) + 1 || record.deletedAt) throw new CloudError(409)
      if (principal.current !== owner || remoteSelection.current?.record.id !== active?.record.id) return
      if (attempt.portrait && record.portraitVersion) {
        await cacheCloudPortrait(owner, record.id, record.portraitVersion, attempt.portrait).catch(() => undefined)
        if (principal.current !== owner || remoteSelection.current?.record.id !== active?.record.id) return
      }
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
    if (handledPlaySave.current === playSaveRequest || writing.current) return
    handledPlaySave.current = playSaveRequest
    if (owner && saveReady && !recoveringDraft && status !== 'conflict' && (!active || changed)) void save()
  })

  const openHero = async (id: string, discard = false, fromTable?: Props['tableHero']) => {
    if (!owner || writing.current) { fromTable?.done(false); return }
    if (!fromTable && active && changed && !discard && !window.confirm(t('Abrir outra ficha? As alterações locais ficam guardadas neste navegador.',
      'Open another hero? Local changes stay in this browser.'))) return
    setBusy(true)
    try {
      const record = await cloud<HeroRecord>('/heroes/' + id, { account: owner, signal: fromTable?.signal })
      if (principal.current !== owner || fromTable?.signal.aborted) return
      if (fromTable && active?.record.id === id && active.owner === owner) {
        location.hash = 'ficha'
        fromTable.done(true)
        return
      }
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
      location.hash = 'ficha'
      fromTable?.done(true)
    } catch {
      if (fromTable?.signal.aborted) return
      if (fromTable) fromTable.done(false)
      else if (principal.current === owner) setStatus('error')
    } finally { setBusy(false) }
  }
  useEffect(() => {
    if (tableHero && !tableHero.signal.aborted && owner === tableHero.account) void openHero(tableHero.id, false, tableHero)
  }, [tableHero, owner])

  const inspectHero = async (item: LibraryHero) => {
    if (!owner || !directoryAllowed || writing.current) return
    detailRequest.current?.abort()
    const controller = new AbortController()
    detailRequest.current = controller
    setBusy(true)
    setNotice('')
    try {
      const record = await cloud<HeroRecord>(`/heroes/${item.id}?scope=all&trash=${!!item.deletedAt}`, {
        account: owner, signal: controller.signal,
      })
      if (!controller.signal.aborted && principal.current === owner) setInspection({ account: owner, card: item, record })
    } catch (error) {
      if (controller.signal.aborted || principal.current !== owner) return
      if (error instanceof CloudError && error.status === 403) setDirectoryAccess({ account: owner, allowed: false, gm: false })
      setNotice(t('Não foi possível consultar a ficha.', 'Could not open the sheet.'))
    } finally {
      if (detailRequest.current === controller) setBusy(false)
    }
  }

  const manage = async (item: LibraryHero, operation: HeroOperation) => {
    if (!owner || writing.current) return
    const moderating = 'ownerId' in item && item.ownerId !== owner
    if (moderating && (!directoryAllowed || operation !== 'archive' && operation !== 'restore')) return
    if (operation === 'archive' && !window.confirm(t(`Mover “${item.name}” para a lixeira?`, `Move “${item.name}” to the trash?`))) return
    setBusy(true)
    try {
      const path = '/heroes/' + item.id
      if (operation === 'export') {
        const backup = await cloud(path + '/export', { account: owner })
        if (principal.current !== owner) return
        const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2) + '\n'], { type: 'application/json' }))
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'vagabond-' + item.id + '.json'
        anchor.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      } else {
        const key = crypto.randomUUID()
        const actionPath = moderating ? path + '/moderation'
          : operation === 'archive' ? path + '?revision=' + item.revision : path + '/' + operation
        await cloud<HeroRecord>(actionPath, {
          method: operation === 'archive' && !moderating ? 'DELETE' : 'POST',
          data: moderating ? { action: operation, revision: item.revision }
            : operation === 'restore' ? { revision: item.revision } : operation === 'duplicate' ? {} : undefined,
          account: owner, key,
        })
        if (principal.current !== owner) return
        if (operation === 'archive' && active?.record.id === item.id) onLeaveHero()
        setRefresh((value) => value + 1)
        setNotice(t('Biblioteca atualizada.', 'Library updated.'))
      }
    } catch (error) {
      if (principal.current !== owner) return
      if (moderating && error instanceof CloudError && error.status === 409) {
        setNotice(t('A ficha mudou. A lista foi atualizada para você tentar novamente.', 'The sheet changed. The list has been refreshed so you can try again.'))
        setRefresh((value) => value + 1)
      } else setStatus(error instanceof CloudError && error.status === 409 ? 'conflict' : 'error')
    } finally { setBusy(false) }
  }

  const signedIn = (user: AccountIdentity) => {
    sessionChanges.current += 1
    setStatus(undefined)
    setSession(user)
  }

  const signOut = async () => {
    if (!owner || writing.current || manualSignOut.current) return
    setLeaving(true)
    setLogoutError(false)
    const request = { owner, observed: false }
    manualSignOut.current = request
    try {
      await cloud('/auth/sign-out', { method: 'POST', account: owner })
      closeAccountDialog()
      if (principal.current === owner) {
        request.observed = true
        sessionChanges.current += 1
        setSession(null)
      }
    } catch { if (!request.observed) setLogoutError(true) }
    finally {
      setLeaving(false)
      if (!request.observed && manualSignOut.current === request) manualSignOut.current = undefined
    }
  }

  const copyAccountId = () => {
    if (!owner) return
    void navigator.clipboard.writeText(owner).then(() => setNotice(t('ID copiado.', 'ID copied.')))
      .catch(() => setNotice(owner))
  }
  const refreshPortrait = async (hero: HeroSummary, account: string) => {
    try {
      const current = await cloud<HeroRecord>('/heroes/' + hero.id, { account })
      onPortraitChange(hero.id, current.portraitVersion ?? null, account)
    } catch { /* The user can reopen the cloud sheet if the refresh fails. */ }
  }
  const statusText = status === 'saving' ? t('Salvando na nuvem…', 'Saving to the cloud…')
    : status === 'error' ? t('A operação na nuvem falhou. Confira a conexão e tente novamente.', 'The cloud operation failed. Check your connection and try again.')
    : recoveringDraft ? t('A ficha na nuvem mudou. Você está com o rascunho local aberto.', 'The cloud hero changed. You have the local draft open.')
    : status === 'conflict' ? t('A ficha mudou em outra sessão ou a operação foi recusada. Seu rascunho continua disponível.',
      'The hero changed in another session or the operation was refused. Your draft is still available.')
    : changed ? t('Há alterações locais.', 'There are local changes.')
    : active ? t('Ficha salva na nuvem.', 'Hero saved in the cloud.') : notice

  const accountActions = session && <div className="cloud-account-actions">
    <button className="cloud-quiet-button" type="button" aria-haspopup="menu" aria-expanded={!!accountMenu}
      onClick={(event) => setAccountMenu(event.currentTarget)}>
      <CircleUserRound size={17} aria-hidden="true" /><span>{session.username}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    <Menu open={!!accountMenu} anchorEl={accountMenu} onClose={() => setAccountMenu(null)}
      slotProps={{ list: { className: 'cloud-account-menu', 'aria-label': t('Opções da conta', 'Account options') } }}>
      <MenuItem onClick={() => { setAccountMenu(null); copyAccountId() }}><Copy size={16} aria-hidden="true" />{t('Copiar meu ID', 'Copy my ID')}</MenuItem>
      <MenuItem onClick={() => { setAccountMenu(null); setChangingPassword(true) }}><KeyRound size={16} aria-hidden="true" />{t('Trocar senha', 'Change password')}</MenuItem>
    </Menu>
  </div>
  const connection = !config || config.enabled && session === undefined
    ? status === 'error' ? <Alert severity="error">{statusText}</Alert> : <p role="status">{t('Conectando…', 'Connecting…')}</p>
    : !config.enabled ? <p>{t('A biblioteca na nuvem está indisponível neste ambiente. Sua ficha local continua disponível.',
      'The cloud library is unavailable in this environment. Your local sheet is still available.')}</p>
      : <AccountForms onLogin={(user) => { signedIn(user); closeAccountDialog() }} />
  const heroesTitle = t('Heróis', 'Heroes')
  const disabled = busy || status === 'saving'
  const canSaveInPlay = saveReady && !disabled && !recoveringDraft && status !== 'conflict' && (!active || changed)
  const saveLabel = active ? t('Salvar alterações na nuvem', 'Save changes to the cloud') : t('Guardar ficha atual na nuvem', 'Save current hero to the cloud')
  const SaveIcon = status === 'saving' ? LoaderCircle : Save
  const changeScope = (next: 'all' | 'mine') => { setOffset(0); setScope(next) }
  const changeTrash = () => { setOffset(0); setTrash(!trash) }

  return <>
    <PlayDialog title={owner ? t('Sair da conta?', 'Sign out?') : t('Entrar na conta', 'Sign in')}
      open={accountDialog} onClose={() => {
        if (!leaving) { setLogoutError(false); closeAccountDialog() }
      }} footer={owner && <>
        <Button type="button" variant="outlined" disabled={leaving} onClick={() => {
          setLogoutError(false); closeAccountDialog()
        }}>{t('Cancelar', 'Cancel')}</Button>
        <Button type="button" variant="contained" disabled={leaving || status === 'saving'} onClick={() => void signOut()}>
          {leaving ? t('Saindo…', 'Signing out…') : t('Sair', 'Sign out')}
        </Button>
      </>}>
      {owner ? <>
        <p>{t('Quer sair da sua conta? Os rascunhos locais desta conta serão apagados.',
          'Do you want to sign out? Local drafts for this account will be cleared.')}</p>
        {logoutError && <Alert severity="error">{t('Não foi possível sair. Tente novamente.', 'Could not sign out. Try again.')}</Alert>}
      </> : <>{notice && <p role="status">{notice}</p>}{connection}</>}
    </PlayDialog>
    {sheetVisible && sheetSaveSlot && owner && createPortal(
      <button className="button sheet-save-button" type="button" aria-label={saveLabel} disabled={!canSaveInPlay}
        aria-busy={status === 'saving'} onClick={() => void save(!active)}>
        <SaveIcon size={17} aria-hidden="true" />{t('Salvar', 'Save')}
      </button>, sheetSaveSlot)}
    {sheetVisible && sheetSyncSlot && owner && createPortal(
      <span className="sheet-sync-message" data-error={status === 'error' || status === 'conflict' || undefined}
        role="status">{statusText}</span>, sheetSyncSlot)}
    <PlayDialog title={t('Campanhas', 'Campaigns')} open={campaignsOpen} onClose={onClose} wide>
      {notice && <p className="quiet" role="status">{notice}</p>}
      {!session && connection}
      {accountActions}
      {owner && campaignsOpen && <Suspense fallback={<p role="status">{t('Carregando campanhas…', 'Loading campaigns…')}</p>}>
        <CampaignLibrary key={owner + ':' + gmAllowed} account={owner} active={campaign}
          onOpen={onOpenCampaign} onLeave={onLeaveCampaign} canManage={gmAllowed} />
      </Suspense>}
    </PlayDialog>
    {session && <PlayDialog title={t('Trocar senha', 'Change password')} open={changingPassword} onClose={() => setChangingPassword(false)}>
      <AccountForms key={session.id} account={session} onLogin={signedIn} onClose={() => setChangingPassword(false)} />
    </PlayDialog>}
    {owner && portraitTarget && <Suspense fallback={null}>
      <HeroPortraitEditor key={owner + ':' + portraitTarget.id} hero={portraitTarget} close={onCloseSheetPortrait}
        target={{ kind: 'cloud', owner, onSaved: (version) => onPortraitChange(portraitTarget.id, version, owner),
          onConflict: () => void refreshPortrait(portraitTarget, owner) }} />
    </Suspense>}
    {heroesVisible && <main id="herois" className={`library-page heroes-page${inspected ? ' character-sheet' : ''}`} tabIndex={-1} aria-labelledby="heroes-heading">
      {inspected && <button className="cloud-quiet-button heroes-back" type="button" onClick={() => {
        setInspection(undefined)
        requestAnimationFrame(() => heroHeading.current?.focus())
      }}><ArrowLeft size={17} aria-hidden="true" />{t('Voltar a Heróis', 'Back to Heroes')}</button>}
      <header className="library-header">
        <div className="library-heading">
          {inspected?.record.portraitVersion ? <HeroPortrait hero={inspected.record} directory />
            : <span className="library-mark"><UsersRound size={23} aria-hidden="true" /></span>}
          <div>
            <h1 id="heroes-heading" ref={heroHeading} tabIndex={-1}>{inspected?.record.name ?? heroesTitle}</h1>
            {inspected && <p className="hero-inspection-meta">
              {heroIdentity({ ...inspected.record, gender: inspected.record.estado.gender }, english)} · {t('Nível', 'Level')} {inspected.record.level}
              {'ownerId' in inspected.card && inspected.card.ownerUsername && ` · @${inspected.card.ownerUsername}`}
              <span>{t('Somente leitura', 'Read only')}</span>
            </p>}
          </div>
        </div>
        {accountActions}
      </header>
      {inspected ? renderHero(inspected.record) : session && <>
        <div className="heroes-toolbar">
          {directoryAllowed && <div className="heroes-scope" role="group" aria-label={t('Heróis por conta', 'Heroes by account')}>
            <button type="button" aria-pressed={directory} onClick={() => changeScope('all')}>{t('Todos os heróis', 'All heroes')}</button>
            <button type="button" aria-pressed={!directory} onClick={() => changeScope('mine')}>{t('Meus heróis', 'My heroes')}</button>
          </div>}
          <label className="field heroes-search"><span>{t('Buscar heróis', 'Search heroes')}</span>
            <span className="heroes-search-box"><Search size={17} aria-hidden="true" />
              <input type="search" value={search} maxLength={100} onChange={(event) => { setOffset(0); setSearch(event.currentTarget.value) }} />
            </span>
          </label>
          <button className="cloud-quiet-button heroes-trash" type="button" aria-pressed={trash} onClick={changeTrash}>
            <Archive size={16} aria-hidden="true" />{t('Lixeira', 'Trash')}
          </button>
          {(saveReady && !active || recoveringDraft) && <button type="button" className="button heroes-save" disabled={!saveReady || disabled || recoveringDraft && !canCopyDraft}
            onClick={() => void save(!active || recoveringDraft)}>
            <CloudUpload size={16} aria-hidden="true" />{recoveringDraft ? t('Salvar como nova ficha', 'Save as a new hero') : saveLabel}
          </button>}
        </div>
        {(status === 'error' || status === 'conflict' || recoveringDraft || notice) && <p className="quiet heroes-status" role="status">{notice || statusText}</p>}
        {active && <div className="heroes-draft-actions">
          {(recoveringDraft || status === 'conflict') && <button type="button" className="button" disabled={disabled}
            onClick={() => void openHero(active.record.id, true)}>
            <RotateCcw size={15} aria-hidden="true" />{t('Reabrir versão da nuvem', 'Reopen cloud version')}
          </button>}
          <button type="button" className="cloud-quiet-button" disabled={status === 'saving'} onClick={() => { onLeaveHero(); location.hash = 'ficha' }}>
            {t('Voltar à ficha local', 'Return to local sheet')}
          </button>
        </div>}
        {!page && status !== 'error' && <p className="quiet" role="status">{t('Carregando heróis…', 'Loading heroes…')}</p>}
        {page && !page.items.length && <div className="heroes-empty">
          <UsersRound size={24} aria-hidden="true" />
          <p>{trash && !search ? t('A lixeira está vazia.', 'The trash is empty.') : t('Nenhuma ficha encontrada.', 'No heroes found.')}</p>
          {!trash && !search && !directory && !saveReady && <a href="#ficha">{t('Ir para a ficha', 'Go to the sheet')}</a>}
        </div>}
        <ul className="hero-grid">
          {page?.items.map((item) => {
            const mine = !('ownerId' in item) || item.ownerId === owner
            return <HeroCard key={item.id} hero={item} mine={mine} canModerate={directoryAllowed} disabled={disabled}
              open={() => void (mine ? openHero(item.id) : inspectHero(item))}
              share={owner && mine && !item.deletedAt ? () => setSharing({ account: owner, hero: item }) : undefined} manage={(operation) => void manage(item, operation)} />
          })}
        </ul>
        {page && (offset > 0 || page.total > page.limit) && <div className="heroes-pagination">
          <button type="button" className="cloud-quiet-button" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - page.limit))}>{t('Anteriores', 'Previous')}</button>
          <button type="button" className="cloud-quiet-button" disabled={offset + page.limit >= page.total}
            onClick={() => setOffset(offset + page.limit)}>{t('Próximas', 'Next')}</button>
        </div>}
      </>}
    </main>}
    {heroesVisible && owner && sharing?.account === owner && <HeroSharingDialog key={sharing.hero.id}
      account={owner} hero={sharing.hero} close={() => setSharing(undefined)} />}
  </>
}
