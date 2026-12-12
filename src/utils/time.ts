import type { OperationRecord } from '../types/operation'

export function pauseMs(r: OperationRecord, now: number): number {
  const closed = r.pauses.reduce((sum, p) => sum + p.durationMs, 0)
  return r.status === 'paused' ? closed + Math.max(0, now - r.currentPause.startedAt) : closed
}
export function activeMs(r: OperationRecord, now: number): number {
  const end = r.status === 'completed' ? r.completedAt : now
  return Math.max(0, end - r.startedAt - pauseMs(r, end))
}
/** Порог задержки прототипа, % от норматива. Это выбранное значение, а не требование заказчика. */
export const DELAY_THRESHOLD_PERCENT = 120
export const delayLimitMs = (normMinutes: number) => (normMinutes * 60_000 * DELAY_THRESHOLD_PERCENT) / 100
export const exceedsNorm = (ms: number, normMinutes: number) => ms > delayLimitMs(normMinutes)

export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  return [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':')
}
