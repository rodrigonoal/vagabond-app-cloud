import { Toast } from '../sheet/Toast'
import { ChoiceField, ChoiceOption, Selection } from '../sheet/Selection'
import { useEffect, useState } from 'react'
import Button from '@mui/material/Button'
import type { HeroGmShare, HeroSummary } from '@vagabond/contracts/heroes'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import { cloud } from './api'

export function HeroSharingDialog({ account, hero, close }: { account: string; hero: HeroSummary; close: () => void }) {
  const t = useT()
  const path = '/heroes/' + hero.id + '/shares'
  const [accounts, setAccounts] = useState<HeroGmShare[]>()
  const [selected, setSelected] = useState('')
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState<'load-error' | 'save-error' | 'shared' | 'revoked'>()

  useEffect(() => {
    const controller = new AbortController()
    void cloud<HeroGmShare[]>(path, { account, signal: controller.signal }).then(setAccounts).catch(() => {
      if (!controller.signal.aborted) setStatus('load-error')
    })
    return () => controller.abort()
  }, [path, account])

  async function change(gm: string, shared: boolean) {
    if (!gm || pending) return
    setPending(true)
    setStatus(undefined)
    try {
      await cloud(path + '/' + gm, { account, method: shared ? 'PUT' : 'DELETE' })
      setAccounts((current) => current?.map((row) => row.id === gm ? { ...row, shared } : row))
      setSelected('')
      setStatus(shared ? 'shared' : 'revoked')
    } catch {
      setStatus('save-error')
    } finally {
      setPending(false)
    }
  }

  const available = accounts?.filter(({ shared }) => !shared) ?? []
  const shared = accounts?.filter((row) => row.shared) ?? []
  return <PlayDialog title={t('Compartilhar ficha', 'Share sheet')} open onClose={close}>
    <p><strong>{hero.name}</strong></p>
    {!accounts && !status && <p role="status">{t('Carregando contas de mestre…', 'Loading GM accounts…')}</p>}
    {!!available.length && <form onSubmit={(event) => {
      event.preventDefault()
      void change(selected, true)
    }}>
      <ChoiceField className="field" label={t('Conta de mestre', 'GM account')}>
        <Selection searchable value={selected} onChange={(selectedValue) => setSelected(selectedValue)} disabled={pending}>
          <ChoiceOption value="">{t('Selecione uma conta', 'Select an account')}</ChoiceOption>
          {available.map(({ id, username }) => <ChoiceOption key={id} value={id}>@{username}</ChoiceOption>)}
        </Selection>
      </ChoiceField>
      <Button type="submit" variant="contained" disabled={!selected || pending}>{t('Compartilhar', 'Share')}</Button>
    </form>}
    {accounts?.length === 0 && <p>{t('Nenhuma conta de mestre disponível.', 'No GM accounts are available.')}</p>}
    {!!shared.length && <section>
      <h3>{t('Compartilhada com', 'Shared with')}</h3>
      <ul>{shared.map(({ id, username }) => <li key={id}>@{username}{' '}
        <Button type="button" disabled={pending} aria-label={t('Revogar acesso de', 'Revoke access for') + ' @' + username}
          onClick={() => void change(id, false)}>{t('Revogar', 'Revoke')}</Button></li>)}</ul>
    </section>}
    {status && <Toast severity={status.endsWith('error') ? 'error' : 'success'}>{{
      'load-error': t('Não foi possível carregar as contas de mestre.', 'Could not load GM accounts.'),
      'save-error': t('Não foi possível atualizar o compartilhamento.', 'Could not update sharing.'),
      shared: t('Acesso à ficha concedido.', 'Sheet access granted.'),
      revoked: t('Acesso à ficha revogado. Cópias já adicionadas à Mesa foram preservadas.',
        'Sheet access revoked. Copies already added to the GM table were preserved.'),
    }[status]}</Toast>}
  </PlayDialog>
}
