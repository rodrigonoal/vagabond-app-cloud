import { ChoiceField, ChoiceGroup, ChoiceOption, Selection } from './Selection'
import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Dice5, RefreshCw } from 'lucide-react'
import { diceRetentionMs } from '@vagabond/contracts/dice'
import type { DiceRollCursor, DiceRollPage } from '@vagabond/contracts/dice'
import { cloud, CloudError } from '../cloud/api'
import { DiceResults } from './DiceResults'
import { HelperText } from './HelperText'
import { useLanguage, useT } from './language'

const rowKey = ({ userId, id }: DiceRollCursor) => `${userId}:${id}`

export function GmDiceRolls({ account, campaignId }: { account: string; campaignId?: string }) {
  const t = useT()
  const language = useLanguage()
  const id = useId()
  const request = useRef<AbortController>(undefined)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [page, setPage] = useState<DiceRollPage>()
  const [loadedFilter, setLoadedFilter] = useState('')
  const [filter, setFilter] = useState({ value: '', label: '' })
  const [now, setNow] = useState(Date.now)
  const [clockOffset, setClockOffset] = useState(0)
  const [scope, target] = filter.value.split(':')

  const entries = (page?.entries ?? []).filter(({ createdAt, userId, heroId }) =>
    Date.parse(createdAt) + diceRetentionMs > now + clockOffset
    && (!target || target === (scope === 'player' ? userId : heroId)))
  const nextExpiration = Math.min(...entries.map(({ createdAt }) => Date.parse(createdAt) + diceRetentionMs))
  const lastRefresh = page && new Date(page.asOf)
  const time = new Intl.DateTimeFormat(language === 'pt' ? 'pt-BR' : 'en', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (!open || !Number.isFinite(nextExpiration)) return
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, nextExpiration - Date.now() - clockOffset))
    return () => window.clearTimeout(timer)
  }, [open, nextExpiration, clockOffset])

  const load = async (value: string, before?: DiceRollCursor) => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setError(false)
    const query = new URLSearchParams()
    if (campaignId) query.set('campaign', campaignId)
    const [field, selected] = value.split(':')
    if (selected) query.set(field, selected)
    if (before) {
      query.set('before', before.createdAt)
      query.set('beforeId', before.id)
      query.set('beforeUser', before.userId)
    }
    const sentAt = Date.now()
    try {
      const response = await cloud<DiceRollPage>(query.size ? '/dice/rolls?' + query : '/dice/rolls', {
        account, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      })
      if (controller.signal.aborted) return
      const received = Date.now()
      setClockOffset(Date.parse(response.asOf) - sentAt)
      setNow(received)
      setLoadedFilter(value)
      setPage((previous) => {
        if (!before || !previous) return response
        const merged = new Map(previous.entries.map((entry) => [rowKey(entry), entry]))
        for (const entry of response.entries) merged.set(rowKey(entry), entry)
        return { ...response, entries: [...merged.values()] }
      })
    } catch (failure) {
      if (controller.signal.aborted) return
      if (failure instanceof CloudError && [401, 403, 404].includes(failure.status)) setPage(undefined)
      setError(true)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  const toggle = () => {
    if (open) {
      request.current?.abort()
      setLoading(false)
    } else {
      setNow(Date.now())
      if (!page && !error) void load(filter.value)
    }
    setOpen(!open)
  }

  const refresh = t('Atualizar rolagens', 'Refresh dice rolls')
  const updated = lastRefresh && t(`Atualizado às ${time.format(lastRefresh)}`, `Updated at ${time.format(lastRefresh)}`)
  const next = loadedFilter === filter.value ? page?.next : undefined
  const keptOption = target && !(scope === 'player' ? page?.players : page?.heroes)?.some(({ id }) => id === target)
  return <section className="gm-panel gm-dice-rolls" aria-labelledby={`${id}-heading`}>
    <div className="gm-panel-heading">
      <h2 id={`${id}-heading`}><button type="button" className="gm-dice-toggle" aria-expanded={open}
        aria-controls={`${id}-body`} onClick={toggle}>
        <ChevronDown size={14} aria-hidden="true" /><Dice5 size={16} aria-hidden="true" />{t('Rolagens', 'Dice Rolls')}
      </button></h2>
      <HelperText text={refresh} interactive={false}>
        <button type="button" className="gm-button gm-header-icon" aria-label={refresh}
          aria-disabled={!open || loading || undefined} onClick={() => { if (open && !loading) void load(filter.value) }}>
          <RefreshCw size={14} aria-hidden="true" />
        </button>
      </HelperText>
    </div>
    <div id={`${id}-body`} hidden={!open}>
      <ChoiceField className="field gm-dice-filter" label={<span className="sr-only">{t('Filtrar rolagens', 'Filter dice rolls')}</span>}>
        <Selection searchable value={filter.value} onChange={(selectedValue, selectedLabel) => {
          const value = selectedValue
          setFilter({ value, label: selectedLabel })
          void load(value)
        }}>
          <ChoiceOption value="">{t('Todas as rolagens autorizadas', 'All authorized rolls')}</ChoiceOption>
          {keptOption && <ChoiceOption value={filter.value}>{filter.label}</ChoiceOption>}
          {!!page?.players.length && <ChoiceGroup label={t('Jogadores', 'Players')}>
            {page.players.map(({ id, name }) => <ChoiceOption key={id} value={`player:${id}`}>{name}</ChoiceOption>)}
          </ChoiceGroup>}
          {!!page?.heroes.length && <ChoiceGroup label={t('Heróis', 'Heroes')}>
            {page.heroes.map(({ id, name }) => <ChoiceOption key={id} value={`hero:${id}`}>{name}</ChoiceOption>)}
          </ChoiceGroup>}
        </Selection>
      </ChoiceField>
      {entries.length > 0 && <ol className="gm-dice-list" tabIndex={0} aria-label={t('Resultados das rolagens', 'Dice roll results')}>
        {entries.map((entry) => <li key={rowKey(entry)}>
          <div className="gm-dice-byline"><strong>{entry.username}</strong><time dateTime={entry.createdAt}>{time.format(new Date(entry.createdAt))}</time></div>
          {entry.heroName && <span className="gm-dice-hero">{entry.heroName}</span>}
          <DiceResults result={entry.result} showCount />
        </li>)}
      </ol>}
      {next && entries.length > 0 && <button type="button" className="gm-button gm-dice-more"
        disabled={loading} onClick={() => void load(filter.value, next)}>{t('Carregar mais', 'Load more')}</button>}
      <p className="quiet gm-dice-status" role="status">
        {error ? t('Falha ao atualizar. Tente novamente.', 'Could not refresh. Try again.')
          : loading ? t('Carregando…', 'Loading…')
          : updated && <>{entries.length === 0 && t('Nenhuma rolagem disponível. ', 'No rolls available. ')}{updated}</>}
      </p>
    </div>
  </section>
}
