// Opt-in, in-memory only. Never include event objects, URLs, actor IDs or map data.
type Entry = { at: number; move: number; stage: string; ms: number }
type Stats = { materials: number; particles: number; objects: number; textures: number; geometries: number; programs: number; targets: number; calls: number; uploads: number }
function createTrace() {
  const events: Entry[] = []
  const frames: number[] = []
  const latency: number[] = []
  let serial = 0, began = 0, last = 0, input = 0, pending = false
  let stats: Stats | undefined
  const counts = { contexts: 0, observers: 0, listeners: 0, scheduled: 0, builds: 0, saves: 0, commits: 0, draws: 0, longTasks: 0 }
  function stage(name: string, start = began, move = serial) {
    const at = performance.now()
    events.push({ at, move, stage: name, ms: at - start })
    if (events.length > 512) events.shift()
  }
  function sample(list: number[], value: number) {
    if (list.length === 2048) list.shift()
    list.push(value)
  }
  const controller = new AbortController()
  const options = { signal: controller.signal }
  window.addEventListener('error', () => stage('error'), options)
  window.addEventListener('unhandledrejection', () => stage('rejection'), options)
  document.addEventListener('visibilitychange', () => {
    last = 0
    stage(document.hidden ? 'hidden' : 'visible')
  }, options)
  const observer = typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes.includes('longtask')
    ? new PerformanceObserver(list => {
      for (const task of list.getEntries()) {
        counts.longTasks++
        stage('long-task', performance.now() - task.duration)
      }
    }) : undefined
  observer?.observe({ type: 'longtask' })
  const snapshot = () => ({
    events: events.slice(), frames: frames.slice(), latency: latency.slice(), stats, counts: { ...counts },
    canvases: document.querySelectorAll('canvas[data-battlefield]').length,
    lastFrame: last, previewQueue: +pending,
  })
  Object.assign(window, { gmTrace: snapshot })
  import.meta.hot?.dispose(() => {
    controller.abort()
    observer?.disconnect()
    Reflect.deleteProperty(window, 'gmTrace')
  })
  return {
    counts, stage,
    start(at = performance.now()) {
      serial++
      began = at
      stage('start')
    },
    stamp: () => ({ began, serial }),
    preview(at: number) {
      input = at
      pending = true
      stage('preview', at)
    },
    finish() { pending = false },
    frame(now: number, continuous: boolean, read: () => Stats) {
      if (last && continuous) sample(frames, now - last)
      last = now
      if (pending) {
        sample(latency, now - input)
        stage('submitted', input)
        pending = false
      }
      if (++counts.draws % 30 === 1 || !stats) stats = read()
    },
  }
}

export const trace = typeof window !== 'undefined' &&
  (new URLSearchParams(location.search).get('gmTrace') === '1' || Reflect.get(window, 'gmTraceEnabled') === true)
  ? createTrace() : undefined
