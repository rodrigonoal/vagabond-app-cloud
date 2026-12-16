import { useState } from 'react'
import { useLanguage, useT } from './language'

export const localTable = location.pathname.startsWith('/mesa-local/')

export function GmOffline() {
  const t = useT()
  const language = useLanguage()
  const [status, setStatus] = useState<'idle' | 'busy' | 'ready' | 'error'>(() =>
    localStorage.getItem('gm-local-installed') ? 'ready' : 'idle',
  )
  if (localTable || !import.meta.env.PROD || !('serviceWorker' in navigator)) return null
  async function install() {
    setStatus('busy')
    try {
      const registration = await navigator.serviceWorker.register('/mesa-local/sw.js', { scope: '/mesa-local/' })
      const worker = registration.installing ?? registration.waiting ?? registration.active
      if (!worker) throw Error()
      await new Promise<void>((resolve, reject) => {
        const check = () => {
          if (worker.state === 'activated') resolve()
          if (worker.state === 'redundant') reject()
        }
        worker.addEventListener('statechange', check)
        check()
      })
      localStorage.setItem('gm-local-installed', '1')
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }
  return (
    <div className="gm-generation-copy" aria-live="polite">
      {status === 'ready' ? (
        <a href={'/mesa-local/#' + language}>{t('Abrir mesa local offline', 'Open offline table')}</a>
      ) : (
        <button type="button" className="gm-button" disabled={status === 'busy'} onClick={() => void install()}>
          {status === 'busy' ? t('Baixando…', 'Downloading…') : t('Instalar mesa offline', 'Install offline table')}
        </button>
      )}
      <small>
        {status === 'error'
          ? t('Confira a conexão e o espaço livre.', 'Check your connection and free space.')
          : t(
              'Guarde o link. A mesa local usa os dados deste navegador. Use um backup para trazer uma campanha.',
              'Bookmark the link. The local table uses this browser’s data. Import a backup to bring a campaign over.',
            )}
      </small>
    </div>
  )
}
