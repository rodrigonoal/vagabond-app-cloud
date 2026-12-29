// The installed app uses the same pages under its service worker scope.
export const localTable = typeof location !== 'undefined' && location.pathname.startsWith('/mesa-local/')
export const localLeague = typeof location !== 'undefined' && location.pathname.startsWith('/liga-ruinosa/')
  && new URLSearchParams(location.search).has('local')
const base = localTable || localLeague ? '/mesa-local/' : '/'
const pageName = /^(?:ficha|herois|sobre|guia(?:-[a-z0-9-]+)?|referencia(?:-[a-z0-9-]+)?|gm(?:-(?:guia|referencia(?:-[a-z0-9-]+)?|apresentacao)(?:\/[a-z0-9-]+)?)?)$/
export const routePath = (page: string) => base + page
export const routeName = () => location.pathname.slice(base.length).replace(/\/$/, '')
export const routeHref = (href: string) => href.startsWith('#') && pageName.test(href.slice(1)) ? routePath(href.slice(1)) : href
const change = 'codex:navigate'

export function initialLanguage(): 'pt' | 'en' {
  const requested = localTable && new URLSearchParams(location.search).get('lang')
  if (requested === 'pt' || requested === 'en') return requested
  try { return sessionStorage.getItem('vagabond-language') === 'en' ? 'en' : 'pt' }
  catch { return 'pt' }
}

export function subscribeRoute(listener: () => void) {
  window.addEventListener(change, listener)
  return () => window.removeEventListener(change, listener)
}

export function navigateTo(path: string, replace = false, state: unknown = null) {
  if (!path.startsWith(base) || !pageName.test(path.slice(base.length))) return
  if (path !== location.pathname || location.hash) {
    history[replace ? 'replaceState' : 'pushState'](state, '', path + location.search)
    window.dispatchEvent(new Event(change))
  }
}

export function installNavigation() {
  // Upgrade old bookmarks in place, without a second history entry or reload.
  const normalize = () => {
    const old = location.hash.slice(1)
    if (/^gm-apresentacao\/[a-f0-9]{24}$/.test(old)) {
      window.name = 'vagabond-player-view-' + old.slice(old.indexOf('/') + 1)
      history.replaceState(null, '', routePath('gm-apresentacao'))
    } else if (pageName.test(old)) {
      history.replaceState(history.state, '', routePath(old) + location.search)
    } else if (localTable && (old === 'pt' || old === 'en')) {
      history.replaceState(null, '', routePath('gm') + (old === 'en' ? '?lang=en' : ''))
    }
  }
  normalize()
  window.addEventListener('popstate', () => {
    normalize()
    window.dispatchEvent(new Event(change))
  })
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const link = event.target instanceof Element && event.target.closest('a')
    if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download') ||
        link.origin !== location.origin || link.hash || link.search || !link.pathname.startsWith(base)) return
    const page = link.pathname.slice(base.length)
    if (!pageName.test(page)) return
    event.preventDefault()
    if (link.classList.contains('skip-link')) {
      // The guide has legacy URLs, and deep links must retain their entry and history.
      document.querySelector<HTMLElement>('main[tabindex]:not([hidden])')?.focus()
      return
    }
    navigateTo(link.pathname)
    if (page.startsWith('guia-')) requestAnimationFrame(() => document.getElementById(page)?.scrollIntoView())
  })
}
