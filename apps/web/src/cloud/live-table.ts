
import { useEffect, useRef, useState } from 'react'
import { apiPrefix } from '@vagabond/contracts/api'
import { CloudError, cloud, cloudSessionCheck } from './api'

const configuredInterval = Number(import.meta.env.VITE_LIVE_TABLE_POLL_MS)
const interval = Number.isFinite(configuredInterval) && configuredInterval >= 500 ? configuredInterval : 2000

type Snapshot<T> = { scope: string; data?: T; failure?: number; online: boolean }

export function useLivePoll<T>(path?: string, account?: string) {
  const scope = path && account ? account + ':' + path : ''
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({ scope: '', online: true })
  const restart = useRef<() => void>(undefined)
  useEffect(() => {
    if (!scope || !path || !account) {
      setSnapshot({ scope: '', online: navigator.onLine })
      return
    }
    let disposed = false
    let active: AbortController | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let etag: string | null = null
    let consecutiveFailures = 0

    const poll = async () => {
      if (disposed || document.hidden || !navigator.onLine || active) return
      const request = new AbortController()
      active = request
      try {
        const headers = new Headers({ Accept: 'application/json', 'X-Vagabond-Account': account })
        if (etag) headers.set('If-None-Match', etag)
        const reply = await fetch(apiPrefix + path, { headers, cache: 'no-store', credentials: 'same-origin', signal: request.signal })
        if (reply.status === 401) window.dispatchEvent(new Event(cloudSessionCheck))
        if (!reply.ok && reply.status !== 304) throw new CloudError(reply.status)
        const data = reply.status === 304 ? undefined : await reply.json() as T
        if (request.signal.aborted) return
        if (data === undefined) setSnapshot((prev) => ({ ...prev, online: true, failure: undefined }))
        else setSnapshot({ scope, data, online: true })
        etag = reply.headers.get('ETag')
        consecutiveFailures = 0
      } catch (error) {
        if (request.signal.aborted) return
        const failure = error instanceof CloudError ? error.status : 0
        consecutiveFailures++
        const inaccessible = failure === 401 || failure === 403 || failure === 404
        if (inaccessible) etag = null
        setSnapshot((prev) => ({ scope, online: false, failure, data: prev.scope === scope && !inaccessible ? prev.data : undefined }))
      } finally {
        if (active === request) {
          active = undefined
          if (!disposed && !document.hidden && navigator.onLine) {
            timer = setTimeout(poll, Math.min(20_000, interval * 2 ** Math.min(consecutiveFailures, 4)))
          }
        }
      }
    }
    const refresh = () => {
      clearTimeout(timer)
      active?.abort()
      active = undefined
      if (!document.hidden && navigator.onLine) void poll()
      else if (!navigator.onLine) setSnapshot((prev) => prev.scope === scope ? { ...prev, online: false } : prev)
    }
    restart.current = refresh
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    refresh()
    return () => {
      disposed = true
      active?.abort()
      clearTimeout(timer)
      restart.current = undefined
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [scope, path, account])

  return {
    ...(snapshot.scope === scope ? snapshot : { data: undefined, online: navigator.onLine, failure: undefined }),
    refresh: () => restart.current?.(),
    update: (transform: (data: T) => T) => setSnapshot((prev) => prev.scope === scope && prev.data
      ? { ...prev, data: transform(prev.data) } : prev),
  }
}

export function useLivePresence(room?: string, account?: string) {
  useEffect(() => {
    if (!room || !account) return
    let active: AbortController | undefined
    const send = () => {
      if (active || document.hidden || !navigator.onLine) return
      const request = new AbortController()
      active = request
      void cloud('/live/' + room + '/presence', { account, method: 'POST', signal: request.signal })
        .catch(() => undefined).finally(() => { if (active === request) active = undefined })
    }
    send()
    const timer = setInterval(send, 15000)
    document.addEventListener('visibilitychange', send)
    window.addEventListener('online', send)
    return () => {
      clearInterval(timer)
      active?.abort()
      document.removeEventListener('visibilitychange', send)
      window.removeEventListener('online', send)
    }
  }, [room, account])
}
