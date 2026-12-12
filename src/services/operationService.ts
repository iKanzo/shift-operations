import type { CompletedRecord, DelayReason, OperationType, PauseReason, ActiveRecord, ClosedPause } from '../types/operation'
import type { ShiftState } from '../types/shift'
import { activeMs, exceedsNorm, pauseMs } from '../utils/time'
import { cleanComment } from '../utils/validation'
import { addEvent } from './shiftService'

export class TransitionError extends Error {}
function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TransitionError(message)
}

export const pendingDelay = (s: ShiftState): CompletedRecord | undefined =>
  s.completed.find((r) => !r.delay && exceedsNorm(r.activeDurationMs, r.normMinutes))

export function selectOperator(s: ShiftState, operatorId: string): ShiftState {
  ensure(!s.active && !pendingDelay(s), 'Нельзя сменить оператора до закрытия операции')
  return { ...s, operatorId }
}

export function start(s: ShiftState, operation: OperationType, now: number, id: string): ShiftState {
  ensure(s.operatorId, 'Выберите оператора')
  ensure(!s.active, 'Уже есть активная операция')
  ensure(!pendingDelay(s), 'Сначала укажите причину задержки')
  const active: ActiveRecord = { id, status: 'running', operatorId: s.operatorId, operationId: operation.id, normMinutes: operation.normMinutes, startedAt: now, pauses: [] }
  return addEvent({ ...s, active }, id, 'started', now, `Начата: ${operation.name}`)
}

export function pause(s: ShiftState, reason: PauseReason, now: number, comment?: string): ShiftState {
  const r = s.active
  ensure(r?.status === 'running', 'Пауза возможна только во время выполнения')
  const text = cleanComment(reason, comment)
  ensure(text !== null, 'Опишите причину')
  now = notBefore(r, now)
  const active: ActiveRecord = { ...r, status: 'paused', currentPause: { startedAt: now, reason, comment: text } }
  return addEvent({ ...s, active }, r.id, 'paused', now, `Пауза: ${text ?? reason}`)
}

// Если часы устройства перевели назад, новая метка не может быть раньше предыдущей.
const notBefore = (r: ActiveRecord, now: number) =>
  Math.max(now, r.status === 'paused' ? r.currentPause.startedAt : (r.pauses.at(-1)?.endedAt ?? r.startedAt))

function closedPauses(r: ActiveRecord, now: number): ClosedPause[] {
  if (r.status !== 'paused') return r.pauses
  const p = r.currentPause
  return [...r.pauses, { ...p, endedAt: now, durationMs: Math.max(0, now - p.startedAt) }]
}

export function resume(s: ShiftState, now: number): ShiftState {
  const r = s.active
  ensure(r?.status === 'paused', 'Продолжить можно только операцию на паузе')
  now = notBefore(r, now)
  const { currentPause: _, ...rest } = r
  const active: ActiveRecord = { ...rest, status: 'running', pauses: closedPauses(r, now) }
  return addEvent({ ...s, active }, r.id, 'resumed', now, 'Работа продолжена')
}

export function finish(s: ShiftState, good: number, scrap: number, now: number): ShiftState {
  const r = s.active
  ensure(r, 'Нет активной операции')
  ensure([good, scrap].every((n) => Number.isSafeInteger(n) && n >= 0), 'Количество должно быть целым неотрицательным числом')
  now = notBefore(r, now)
  const base = { id: r.id, operatorId: r.operatorId, operationId: r.operationId, normMinutes: r.normMinutes, startedAt: r.startedAt }
  const record: CompletedRecord = {
    ...base, status: 'completed', completedAt: now, pauses: closedPauses(r, now),
    activeDurationMs: activeMs(r, now), pauseDurationMs: pauseMs(r, now),
    goodQuantity: good, scrapQuantity: scrap,
  }
  const next = { ...s, active: null, completed: [...s.completed, record] }
  return addEvent(next, r.id, 'completed', now, `Завершена. Годных: ${good}, брак: ${scrap}`)
}

export function setDelayReason(s: ShiftState, reason: DelayReason, now: number, comment?: string): ShiftState {
  const record = pendingDelay(s)
  ensure(record, 'Причина задержки не требуется')
  const text = cleanComment(reason, comment)
  ensure(text !== null, 'Опишите причину')
  now = Math.max(now, record.completedAt)
  const completed = s.completed.map((r) => (r === record ? { ...r, delay: { reason, comment: text } } : r))
  return addEvent({ ...s, completed }, record.id, 'delay', now, `Причина задержки: ${text ?? reason}`)
}
