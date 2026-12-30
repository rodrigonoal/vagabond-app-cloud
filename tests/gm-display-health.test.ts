import { describe, expect, it } from 'vitest'
import { DisplayMonitor, type DisplayReport, type DisplayRequest } from '../apps/web/src/sheet/gm-display-health'

const frame = { scene: { sceneId: 'forest' }, revision: 23 }
const request: DisplayRequest = { type: 'request', display: 20, revision: 23 }
const report: DisplayReport = {
  type: 'health', display: 20, sequence: 1, sceneId: 'forest', revision: 23, time: 100, status: 'webgl',
}
function open() {
  const m = new DisplayMonitor()
  m.publish(true, 10)
  m.request(request, 30)
  return m
}

describe('player display health', () => {
  it('distinguishes no response, unsupported reports and waiting on the first frame', () => {
    const m = new DisplayMonitor()
    m.publish(true, 10)
    expect(m.status(100).state).toBe('retry')
    expect(m.status(10_010).state).toBe('offline')
    m.request({ type: 'request', revision: 23 }, 11_000)
    expect(m.status(11_000).state).toBe('unknown')
    m.request(request, 12_000)
    expect(m.status(12_000).state).toBe('retry')
    m.request(request, 15_000)
    expect(m.status(16_000).state).toBe('stalled')
  })

  it('requires a new draw for every scene and revision, without blinking during routine movement', () => {
    const m = open()
    expect(m.receive(report, frame, 100)).toBe(true)
    expect(m.status(100).state).toBe('connected')
    const move = { ...frame, revision: 24 }
    m.publish(false, 200)
    expect(m.status(250).state).toBe('connected')
    expect(m.receive({ ...report, sequence: 2 }, move, 600)).toBe(false)
    expect(m.status(600).state).toBe('retry')
    expect(m.receive({ ...report, sequence: 2, revision: 24, time: 700 }, move, 710)).toBe(true)
    expect(m.status(710).state).toBe('connected')
    const town = { scene: { sceneId: 'town' }, revision: 25 }
    m.publish(true, 800)
    expect(m.status(800).state).toBe('retry')
    expect(m.receive({ ...report, revision: 25, sequence: 3 }, town, 820)).toBe(false)
    expect(m.status(820).state).toBe('retry')
    expect(m.receive({ ...report, sceneId: 'town', revision: 25, sequence: 3, time: 830 }, town, 830)).toBe(true)
    expect(m.status(830).state).toBe('connected')
  })

  it('times out a silent renderer while transport stays alive and never renews from an old success', () => {
    const m = open()
    m.receive(report, frame, 100)
    m.request(request, 3000)
    expect(m.status(4099).state).toBe('connected')
    expect(m.status(4100).state).toBe('stalled')
    expect(m.receive({ ...report, sequence: 2 }, frame, 4100)).toBe(false)
    expect(m.receive({ ...report, time: 4100 }, frame, 4100)).toBe(false)
    expect(m.status(4100).state).toBe('stalled')
    m.receive({ ...report, sequence: 2, time: 4200 }, frame, 4200)
    expect(m.status(4200).state).toBe('connected')
    expect(m.status(14_200).state).toBe('offline')
  })

  it('distinguishes a throttled hidden screen from a foreground stall', () => {
    const m = open()
    m.receive({ ...report, status: 'paused' }, frame, 100)
    expect(m.status(60_100).state).toBe('paused')
    m.receive({ ...report, sequence: 2, status: 'waiting', time: 60_150 }, frame, 60_150)
    expect(m.status(60_150).state).toBe('retry')
    expect(m.status(64_150).state).toBe('stalled')
  })

  it('reports failover, fatal errors, backgrounding and closure before the watchdog fires', () => {
    const m = open()
    m.receive(report, frame, 100)
    m.receive({ ...report, sequence: 2, status: '2d', reason: 'lost' }, frame, 200)
    expect(m.status(200)).toEqual({ state: 'fallback', reason: 'lost' })
    expect(m.retry(frame)).toEqual({ type: 'retry-renderer', display: 20, sceneId: 'forest', revision: 23 })
    m.receive({ ...report, sequence: 3, status: 'error', reason: 'render' }, frame, 210)
    expect(m.status(210)).toEqual({ state: 'error', reason: 'render' })
    m.receive({ ...report, sequence: 4, status: 'paused' }, frame, 230)
    expect(m.status(230).state).toBe('paused')
    m.receive({ ...report, sequence: 5, status: 'waiting' }, frame, 240)
    expect(m.status(240).state).toBe('retry')
    m.receive({ ...report, sequence: 6, status: 'closed' }, frame, 250)
    expect(m.status(250).state).toBe('offline')
  })

  it('rejects late messages from the prior document after reload and malformed reports', () => {
    const m = open()
    m.receive(report, frame, 100)
    m.request({ ...request, display: 300 }, 310)
    m.request(request, 330)
    for (const bad of [null, {}, report, { ...report, display: 300, time: Infinity },
      { ...report, display: 300, status: 'ok' }, { ...report, display: 300, reason: 'unknown' }])
      expect(m.receive(bad, frame, 350)).toBe(false)
    expect(m.status(350).state).toBe('retry')
    m.receive({ ...report, display: 300, time: 390 }, frame, 400)
    expect(m.status(400).state).toBe('connected')
  })
})
