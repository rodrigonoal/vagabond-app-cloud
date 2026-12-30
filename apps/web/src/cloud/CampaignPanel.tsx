import { Component, lazy, Suspense, useEffect, useState } from 'react'
import type { ComponentProps } from 'react'
import { useT } from '../sheet/language'

type Props = ComponentProps<typeof import('./CampaignLibrary').default>
class LibraryImportError extends Error {}

// React.lazy remembers a rejected promise. Each explicit retry (and each
// fresh opening) needs its own lazy component. Successful ESM loads still
// share the browser's module cache and use the original hashed asset URL.
function campaignLibrary() {
  return lazy(() => import('./CampaignLibrary').catch(cause => {
    throw new LibraryImportError('Campaign library failed to load', { cause })
  }))
}

type State = { Library: ReturnType<typeof campaignLibrary>; failed?: 'import' | 'render'; retried: boolean }

export class CampaignPanel extends Component<Props, State> {
  state: State = { Library: campaignLibrary(), retried: false }

  static getDerivedStateFromError(error: unknown) {
    return { failed: error instanceof LibraryImportError ? 'import' : 'render' }
  }

  render() {
    const { Library, failed, retried } = this.state
    if (failed) return <CampaignFailure failed={failed} checkVersion={retried && failed === 'import'}
      retry={() => this.setState({ Library: campaignLibrary(), failed: undefined, retried: true })} />
    return <Suspense fallback={<LoadingCampaigns />}><Library {...this.props} /></Suspense>
  }
}

function LoadingCampaigns() {
  const t = useT()
  return <p role="status">{t('Carregando campanhas…', 'Loading campaigns…')}</p>
}

function CampaignFailure({ failed, checkVersion, retry }: {
  failed: 'import' | 'render'; checkVersion: boolean; retry: () => void
}) {
  const t = useT()
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    if (!checkVersion) return
    // A second failed import alone does not establish a stale deployment.
    // Check the HTML once, without executing it or refreshing the live desk.
    const controller = new AbortController()
    const { signal } = controller
    const entries = (doc: Document) => Array.from(doc.querySelectorAll('script[type="module"][src]'),
      node => node.getAttribute('src'))
    queueMicrotask(async () => {
      if (signal.aborted) return
      try {
        const response = await fetch(location.href, { signal, cache: 'no-store', mode: 'same-origin', redirect: 'error' })
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return
        const latest = new DOMParser().parseFromString(await response.text(), 'text/html')
        const current = entries(document)
        if (!signal.aborted && entries(latest).some(src => !current.includes(src))) setChanged(true)
      } catch { /* An offline GM can keep playing or try again later. */ }
    })
    return () => controller.abort()
  }, [checkVersion])

  return <div className="cloud-library">
    <p role="alert">{failed === 'import'
      ? t('Não foi possível carregar a biblioteca de campanhas.', 'Could not load the campaign library.')
      : t('Não foi possível exibir a biblioteca de campanhas.', 'Could not display the campaign library.')}</p>
    <p>{changed
      ? t('Há uma versão mais recente. Abra-a em outra aba para manter esta sessão e suas edições aqui.',
        'A newer version is available. Open it separately to keep this session and its edits here.')
      : t('Tente novamente ou feche esta janela para continuar jogando.', 'Try again or close this dialog to keep playing.')}</p>
    <div className="cloud-library-actions">
      <button type="button" className="button" onClick={retry}>{t('Tentar novamente', 'Try again')}</button>
      {changed && <a className="button" href={location.href} target="_blank" rel="noopener noreferrer">
        {t('Recarregar em nova aba', 'Reload in a new tab')}
      </a>}
    </div>
  </div>
}
