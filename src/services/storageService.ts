import type { ShiftState } from '../types/shift'
import { emptyState } from './shiftService'

export const KEY = 'shift-state'
export const BACKUP_KEY = 'shift-state-backup'
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown) => typeof v === 'string'
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const list = (v: unknown, check: (x: Obj) => boolean) => Array.isArray(v) && v.every((x) => isObj(x) && check(x))
const isPause = (p: Obj) => num(p.startedAt) && str(p.reason)
const isRecord = (r: Obj) =>
  str(r.id) && str(r.operatorId) && str(r.operationId) && num(r.normMinutes) && num(r.startedAt) &&
  list(r.pauses, (p) => isPause(p) && num(p.endedAt) && num(p.durationMs))
const isActive = (r: unknown) =>
  r === null || (isObj(r) && isRecord(r) &&
    (r.status === 'running' || (r.status === 'paused' && isObj(r.currentPause) && isPause(r.currentPause))))

function isState(v: unknown): v is ShiftState {
  return isObj(v) && v.version === 1 && (v.operatorId === null || str(v.operatorId)) && isActive(v.active) &&
    list(v.completed, (r) => isRecord(r) && r.status === 'completed' &&
      [r.completedAt, r.activeDurationMs, r.pauseDurationMs, r.goodQuantity, r.scrapQuantity].every(num)) &&
    list(v.events, (e) => str(e.id) && str(e.operationRecordId) && str(e.type) && str(e.description) && num(e.timestamp))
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
