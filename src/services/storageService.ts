import { operations } from '../data/operations'
import { operators } from '../data/operators'
import { DELAY_REASONS, PAUSE_REASONS } from '../types/operation'
import { EVENT_TYPES, type ShiftState } from '../types/shift'
import { emptyState } from './shiftService'

export const KEY = 'shift-state'
export const BACKUP_KEY = 'shift-state-backup'
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): v is string => typeof v === 'string' && v !== ''
const int = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0
const time = (v: unknown): v is number => int(v) && v <= 8.64e15
const oneOf = (v: unknown, values: readonly string[]) => typeof v === 'string' && values.includes(v)
const list = (v: unknown, check: (x: Obj) => boolean) => Array.isArray(v) && v.every((x) => isObj(x) && check(x))
const isOperator = (v: unknown) => operators.some((o) => o.id === v)
const isReason = (x: Obj, reasons: readonly string[]) =>
  oneOf(x.reason, reasons) && (x.reason === 'Другое'
    ? typeof x.comment === 'string' && x.comment.trim() !== ''
    : x.comment === undefined)

/** Проверяет запись и то, что паузы идут по порядку. Возвращает конец последней паузы и их сумму. */
function timeline(r: Obj): { last: number; paused: number } | null {
  if (!str(r.id) || !isOperator(r.operatorId) || !operations.some((o) => o.id === r.operationId)) return null
  if (!int(r.normMinutes) || r.normMinutes === 0 || !time(r.startedAt) || !Array.isArray(r.pauses)) return null
  let last = r.startedAt
  let paused = 0
  for (const p of r.pauses as unknown[]) {
    if (!isObj(p) || !isReason(p, PAUSE_REASONS) || !time(p.startedAt) || !time(p.endedAt)) return null
    if (p.startedAt < last || p.endedAt < p.startedAt || p.durationMs !== p.endedAt - p.startedAt) return null
    last = p.endedAt
    paused += p.endedAt - p.startedAt
  }
  return { last, paused }
}
function isActive(r: unknown): boolean {
  if (r === null) return true
  if (!isObj(r)) return false
  const t = timeline(r)
  if (!t) return false
  if (r.status === 'running') return true
  const p = r.currentPause
  return r.status === 'paused' && isObj(p) && isReason(p, PAUSE_REASONS) && time(p.startedAt) && p.startedAt >= t.last
}
function isCompleted(r: Obj): boolean {
  const t = timeline(r)
  if (!t || r.status !== 'completed' || !time(r.completedAt) || r.completedAt < t.last) return false
  return r.pauseDurationMs === t.paused && r.activeDurationMs === r.completedAt - (r.startedAt as number) - t.paused &&
    int(r.goodQuantity) && int(r.scrapQuantity) &&
    (r.delay === undefined || (isObj(r.delay) && isReason(r.delay, DELAY_REASONS)))
}
const unique = (ids: unknown[]) => new Set(ids).size === ids.length

function isState(v: unknown): v is ShiftState {
  if (!isObj(v) || v.version !== 1 || !(v.operatorId === null || isOperator(v.operatorId))) return false
  const { active, completed, events } = v
  if (!isActive(active) || !list(completed, isCompleted)) return false
  if (isObj(active) && active.operatorId !== v.operatorId) return false
  const ids = [...(completed as Obj[]), ...(isObj(active) ? [active] : [])].map((r) => r.id)
  return unique(ids) &&
    list(events, (e) => str(e.id) && ids.includes(e.operationRecordId) && oneOf(e.type, EVENT_TYPES) && str(e.description) && time(e.timestamp)) &&
    unique((events as Obj[]).map((e) => e.id))
}

export function load(store: Store): { state: ShiftState; warning?: string } {
  let raw: string | null = null
  try {
    raw = store.getItem(KEY)
    if (raw === null) return { state: emptyState() }
    const data: unknown = JSON.parse(raw)
    if (isState(data)) return { state: data }
  } catch (error) {
    console.error('Ошибка чтения сохранённых данных', error)
  }
  let warning = 'Не удалось прочитать сохранённые данные. Начата новая смена.'
  try {
    if (raw !== null) store.setItem(BACKUP_KEY, raw)
  } catch (error) {
    console.error('Не удалось сохранить резервную копию', error)
    warning += ' Резервная копия не создана.'
  }
  return { state: emptyState(), warning }
}

export function save(store: Store, state: ShiftState): boolean {
  try {
    store.setItem(KEY, JSON.stringify(state))
    return true
  } catch (error) {
    console.error('Ошибка сохранения', error)
    return false
  }
}
export const reset = (store: Store) => { store.removeItem(KEY); store.removeItem(BACKUP_KEY) }
