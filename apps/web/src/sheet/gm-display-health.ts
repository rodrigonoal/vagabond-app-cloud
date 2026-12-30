import type { PresentationRequest } from '@vagabond/domain/gm-presentation'
import type { BattlefieldHealth } from '../battlefield/scene'

type Frame = { revision: number; scene: { sceneId?: string } }
export type DisplayRequest = PresentationRequest & { display?: number }
export type DisplayReport = {
  type: 'health'
  display: number
  sceneId: string
  revision: number
  sequence: number
  time: number
  status: BattlefieldHealth['status'] | 'paused' | 'closed' | 'waiting'
  reason?: BattlefieldHealth['reason']
}
export type DisplayState = 'offline' | 'retry' | 'unknown' | 'connected' | 'fallback' | 'error' | 'paused' | 'stalled'
export type DisplayStatus = { state: DisplayState; reason?: BattlefieldHealth['reason'] }
const drawTimeout = 4_000
export const transportTimeout = 10_000

// Each document on the single named player channel starts a new display.
// The start time is monotonic across reloads. A request from a legacy client
// still receives a snapshot, but cannot certify that a frame was painted.
export class DisplayMonitor {
  private display = 0
  private sequence = 0
  private lastContact?: number
  private report?: DisplayReport
  private pendingSince?: number

  request({ display }: DisplayRequest, now: number) {
    if (display !== undefined) {
      if (!Number.isFinite(display) || display <= 0 || display < this.display || display > now + 100) return
      if (display !== this.display) {
        this.display = display
        this.sequence = 0
        this.report = undefined
        this.pendingSince = now
      }
    } else if (this.display) return
    this.lastContact = now
  }

  publish(newScene: boolean, now: number) {
    if (newScene) {
      this.report = undefined
      this.pendingSince = now
    } else this.pendingSince ??= now
  }

  receive(value: unknown, frame: Frame, now: number) {
    const msg = value as DisplayReport | null
    if (msg?.type !== 'health' || !this.display || msg.display !== this.display ||
        !frame.scene.sceneId || msg.sceneId !== frame.scene.sceneId || msg.revision !== frame.revision ||
        !Number.isSafeInteger(msg.time) || now - msg.time >= drawTimeout || msg.time > now + 100 ||
        !Number.isSafeInteger(msg.sequence) || msg.sequence <= this.sequence ||
        !['webgl', '2d', 'error', 'paused', 'closed', 'waiting'].includes(msg.status) ||
        (msg.reason !== undefined && !['unavailable', 'lost', 'render', 'safe'].includes(msg.reason))) return false
    this.sequence = msg.sequence
    this.lastContact = now
    this.report = msg
    this.pendingSince = msg.status === 'waiting' ? now : undefined
    return true
  }

  status(now: number): DisplayStatus {
    const report = this.report
    if (report?.status === 'closed') return { state: 'offline' }
    if (this.lastContact === undefined) {
      return { state: this.pendingSince !== undefined && now - this.pendingSince >= transportTimeout ? 'offline' : 'retry' }
    }
    // Hidden documents can have their timers batched to once a minute.
    if (report?.status === 'paused' && now - this.lastContact < 70_000) return { state: 'paused' }
    if (now - this.lastContact >= transportTimeout) return { state: 'offline' }
    if (!this.display) return { state: 'unknown' }
    if (report?.status === 'error') return { state: 'error', reason: report.reason }
    // Let brief same-scene updates settle without flashing amber on each
    // keyboard step. A backlog never extends the original deadline.
    if (this.pendingSince !== undefined && (!report || now - this.pendingSince > 250)) {
      return { state: now - this.pendingSince >= drawTimeout ? 'stalled' : 'retry' }
    }
    if (!report || report.status === 'waiting') return { state: 'retry' }
    if (now - report.time >= drawTimeout) return { state: 'stalled' }
    return report.status === 'webgl' ? { state: 'connected' } : { state: 'fallback', reason: report.reason }
  }

  retry(frame: Frame) {
    return { type: 'retry-renderer', display: this.display, sceneId: frame.scene.sceneId, revision: frame.revision }
  }
}
