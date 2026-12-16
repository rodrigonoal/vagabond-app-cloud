import { useEffect, useState } from 'react'
import { useLanguage, useT } from './language'

import { localTable } from '../navigation'

const scopes = ['/mesa-local/', '/liga-ruinosa/']

async function prepare(scope: string) {
  const registration = await navigator.serviceWorker.register(scope + 'sw.js', { scope })
  const worker = registration.installing ?? registration.waiting ?? registration.active
  if (!worker) throw Error()
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state !== 'activated' && worker.state !== 'redundant') return
      worker.removeEventListener('statechange', check)
      if (worker.state === 'activated') resolve()
      else reject()
    }
    worker.addEventListener('statechange', check)
    check()
  })
}

export function GmOffline() {
  const t = useT()
  const language = useLanguage()
  const [status, setStatus] = useState<'idle' | 'busy' | 'ready' | 'error'>('idle')
  const available = !localTable && import.meta.env.PROD && 'serviceWorker' in navigator
  useEffect(() => {
    if (!available) return
    let active = true
    void Promise.all(scopes.map(scope => navigator.serviceWorker.getRegistration(scope))).then(registrations => {
      if (active && registrations.every((r, i) => r?.active?.scriptURL === location.origin + scopes[i] + 'sw.js'))
        setStatus(previous => previous === 'idle' ? 'ready' : previous)
    }).catch(() => {})
    return () => { active = false }
  }, [available])
  if (!available) return null
  async function install() {
    setStatus('busy')
    try {
      for (const scope of scopes) await prepare(scope)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }
  return (
    <div className="gm-generation-copy" aria-live="polite">
      {status === 'ready' ? (
        <a href={language === 'en' ? '/mesa-local/gm?lang=en' : '/mesa-local/gm'}>{t('Abrir mesa local offline', 'Open offline table')}</a>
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
