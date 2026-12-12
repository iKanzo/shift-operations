import { describe, expect, it } from 'vitest'
import { operations } from '../src/data/operations'
import { finish, pause, pendingDelay, resume, selectOperator, setDelayReason, start } from '../src/services/operationService'
import { emptyState } from '../src/services/shiftService'
import { BACKUP_KEY, KEY, load, save } from '../src/services/storageService'
import { activeMs } from '../src/utils/time'
import { parseQuantity } from '../src/utils/validation'

const test1 = operations.find((o) => o.id === 'test')!
const ready = () => selectOperator(emptyState(), 'op-1')
const running = () => start(ready(), test1, 0, 'r1')
const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) } }
}

describe('время и норматив', () => {
  it('исключает несколько пауз', () => {
    let s = pause(running(), 'Замена инструмента', 10_000)
    expect(activeMs(s.active!, 500_000)).toBe(10_000)
    s = pause(resume(s, 40_000), 'Ожидание материала', 50_000)
    s = finish(s, 0, 0, 90_000)
    expect(s.completed[0]).toMatchObject({ activeDurationMs: 20_000, pauseDurationMs: 70_000 })
    expect(pendingDelay(s)).toBeUndefined()
  })
  it('не считает ровный норматив превышением', () => {
    expect(pendingDelay(finish(running(), 1, 0, 60_000))).toBeUndefined()
  })
  it('требует причину при превышении', () => {
    let s = finish(running(), 1, 0, 60_001)
    expect(() => start(s, test1, 70_000, 'r2')).toThrow()
    expect(() => setDelayReason(s, 'Другое', 70_000, '  ')).toThrow()
    s = setDelayReason(s, 'Проблемы с инструментом', 70_000)
    expect(pendingDelay(s)).toBeUndefined()
  })
})

describe('переходы и проверки', () => {
  it('отклоняет недопустимые', () => {
    expect(() => start(emptyState(), test1, 0, 'x')).toThrow()
    expect(() => pause(ready(), 'Замена инструмента', 0)).toThrow()
    expect(() => finish(ready(), 0, 0, 0)).toThrow()
    expect(() => resume(running(), 1)).toThrow()
    expect(() => start(running(), test1, 1, 'r2')).toThrow()
    expect(() => resume(finish(running(), 0, 0, 1), 2)).toThrow()
    expect(() => pause(running(), 'Другое', 1)).toThrow()
  })
  it('проверяет количество', () => {
    for (const bad of ['', ' ', '-1', '1.5', '1,5', '1e3']) expect(parseQuantity(bad)).toBeNull()
    expect(parseQuantity('0')).toBe(0)
    expect(() => finish(running(), -1, 0, 1)).toThrow()
  })
})

describe('сохранение', () => {
  it('восстанавливает паузу', () => {
    const store = memory()
    const s = pause(running(), 'Другое', 5000, 'уборка')
    save(store, s)
    expect(load(store).state).toEqual(JSON.parse(JSON.stringify(s)))
  })
  it('переживает повреждённые данные', () => {
    for (const raw of ['{oops', '{"version":99}']) {
      const store = memory()
      store.setItem(KEY, raw)
      expect(load(store).warning).toBeTruthy()
      expect(store.getItem(BACKUP_KEY)).toBe(raw)
    }
  })
})
