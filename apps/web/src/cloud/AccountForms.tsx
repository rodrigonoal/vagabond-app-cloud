import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AccountIdentity } from '@vagabond/contracts/api'
import { useT } from '../sheet/language'
import { cloud, CloudError } from './api'

type Mode = 'login' | 'register' | 'recover' | 'change'

export default function AccountForms({ account, onLogin, onClose }: {
  account?: AccountIdentity
  onLogin: (account: AccountIdentity) => void
  onClose?: () => void
}) {
  const t = useT()
  const [mode, setMode] = useState<Mode>(account ? 'change' : 'login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ severity: 'success' | 'warning'; message: string }>()
  const [loginUsername, setLoginUsername] = useState('')

  const switchMode = (next: Mode) => {
    setError(''); setNotice(undefined); setMode(next)
  }
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const username = String(fields.get('username') ?? '')
    const password = String(fields.get('password') ?? '')
    let accountCreated = false
    setError(''); setNotice(undefined); setBusy(true)
    try {
      if (mode === 'recover') {
        await cloud('/auth/reset-password', { method: 'POST', data: { token: String(fields.get('code') ?? '').trim(), newPassword: password } })
        setMode('login')
        setNotice({ severity: 'success', message: t('Senha redefinida. Entre com a nova senha.', 'Password reset. Sign in with the new password.') })
      } else if (mode === 'change' && account) {
        await cloud('/auth/change-password', {
          method: 'POST', account: account.id, data: { currentPassword: fields.get('currentPassword'), newPassword: password },
        })
        setNotice({ severity: 'success', message: t('Senha atualizada. As outras sessões foram encerradas.', 'Password updated. Other sessions were signed out.') })
      } else {
        if (mode === 'register') {
          await cloud('/auth/register', { method: 'POST', data: { username, password, invitation: String(fields.get('code') ?? '').trim() } })
          accountCreated = true
        }
        const { user } = await cloud<{ user: AccountIdentity | null }>('/auth/sign-in/username', { method: 'POST', data: { username, password } })
        if (!user) throw new CloudError(401)
        onLogin(user)
      }
      form.reset()
    } catch (failure) {
      const temporarilyUnavailable = !(failure instanceof CloudError) || failure.status >= 500
      if (mode === 'register' && (accountCreated || temporarilyUnavailable)) {
        setLoginUsername(username)
        setMode('login')
        setNotice({ severity: accountCreated ? 'success' : 'warning', message: accountCreated
          ? t('Conta criada. Entre com o usuário e a senha escolhidos.', 'Account created. Sign in with the username and password you chose.')
          : t('A conexão caiu durante o cadastro. Tente entrar com o usuário e a senha que escolheu.',
            'The connection failed during registration. Try signing in with the username and password you chose.') })
        if (!(failure instanceof CloudError && failure.status === 429)) return
      }
      setError(failure instanceof CloudError && failure.status === 429
        ? t('Muitas tentativas. Aguarde um momento e tente novamente.', 'Too many attempts. Wait a moment and try again.')
        : temporarilyUnavailable ? t('A biblioteca na nuvem está temporariamente indisponível. Tente novamente daqui a pouco.',
          'The cloud library is temporarily unavailable. Try again shortly.')
        : mode === 'login' ? t('Não foi possível entrar. Confira o usuário e a senha.', 'Could not sign in. Check your username and password.')
          : mode === 'register' ? t('Não foi possível criar a conta. Confira o convite e o nome de usuário.', 'Could not create the account. Check the invitation and username.')
            : t('Não foi possível atualizar a senha. Confira os dados e tente novamente.', 'Could not update the password. Check the details and try again.'))
    } finally { setBusy(false) }
  }

  return <form className="cloud-account-form" key={mode} onSubmit={(event) => void submit(event)}>
    {notice && <Toast severity={notice.severity} role="status" onDismiss={() => setNotice(undefined)}>{notice.message}</Toast>}
    {error && <Toast severity="error" onDismiss={() => setError('')}>{error}</Toast>}
    {(mode === 'login' || mode === 'register') && <label className="field">{t('Usuário', 'Username')}
      <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={32}
        defaultValue={mode === 'login' ? loginUsername : undefined}
        pattern={mode === 'register' ? '[A-Za-z0-9._]{3,32}' : undefined} />
    </label>}
    {mode === 'register' && <label className="field">{t('Código de convite', 'Invitation code')}
      <input name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={64} />
    </label>}
    {mode === 'recover' && <label className="field">{t('Código de recuperação', 'Recovery code')}
      <input name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={128} />
    </label>}
    {mode === 'change' && <label className="field">{t('Senha atual', 'Current password')}
      <input type="password" name="currentPassword" autoComplete="current-password" required maxLength={128} />
    </label>}
    <label className="field">{mode === 'login' ? t('Senha', 'Password') : t('Nova senha', 'New password')}
      <input type="password" name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        required minLength={mode === 'login' ? undefined : 12} maxLength={128} />
      {mode !== 'login' && <small>{t('Pelo menos 12 caracteres.', 'At least 12 characters.')}</small>}
    </label>
    <div className="cloud-library-actions">
      <button className="button primary cloud-account-submit" type="submit" disabled={busy}>
        {mode === 'login' ? t('Entrar', 'Sign in') : mode === 'register' ? t('Criar conta', 'Create account') : t('Salvar senha', 'Save password')}
      </button>
      {mode === 'login' ? <>
        <button className="cloud-quiet-button" type="button" onClick={() => switchMode('register')} disabled={busy}>{t('Usar convite', 'Use invitation')}</button>
        <button className="cloud-quiet-button" type="button" onClick={() => switchMode('recover')} disabled={busy}>{t('Recuperar senha', 'Recover password')}</button>
      </> : <button className="cloud-quiet-button" type="button" onClick={() => onClose ? onClose() : switchMode('login')} disabled={busy}>
        {mode === 'change' ? t('Fechar', 'Close') : t('Voltar', 'Back')}
      </button>}
    </div>
  </form>
}
