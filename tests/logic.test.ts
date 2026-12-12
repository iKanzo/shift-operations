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
  it('не требует причину до 120% включительно', () => {
    expect(pendingDelay(finish(running(), 1, 0, 72_000))).toBeUndefined()
  })
  it('требует причину при превышении', () => {
    let s = finish(running(), 1, 0, 72_001)
    expect(() => start(s, test1, 70_000, 'r2')).toThrow()
    expect(() => setDelayReason(s, 'Другое', 80_000, '  ')).toThrow()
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

describe('дополнительные проверки', () => {
  it('завершает из паузы и не завершает повторно', () => {
    const s = finish(pause(running(), 'Замена инструмента', 10_000), 1, 0, 90_000)
    expect(s.completed[0]).toMatchObject({ activeDurationMs: 10_000, pauseDurationMs: 80_000 })
    expect(() => finish(s, 1, 0, 91_000)).toThrow()
    expect(() => pause(s, 'Замена инструмента', 91_000)).toThrow()
  })
  it('переживает перевод часов назад', () => {
    const store = memory()
    const s = finish(pause(start(ready(), test1, 50_000, 'r1'), 'Замена инструмента', 40_000), 0, 0, 1_000)
    save(store, s)
    expect(load(store).warning).toBeUndefined()
  })
  it('отклоняет небезопасное количество', () => {
    expect(parseQuantity('9007199254740993')).toBeNull()
  })
  it('отклоняет испорченные поля хранилища', () => {
    const good = finish(resume(pause(running(), 'Замена инструмента', 10), 20), 1, 0, 100)
    const breakers: ((d: any) => void)[] = [
      (d) => { d.operatorId = 'нет такого' }, (d) => { d.completed[0].operationId = 'x' },
      (d) => { d.completed[0].status = 'running' }, (d) => { d.completed[0].activeDurationMs = 5 },
      (d) => { d.completed[0].pauses[0].reason = 'x' }, (d) => { d.completed[0].pauses[0].endedAt = 1 },
      (d) => { d.completed[0].goodQuantity = 1.5 }, (d) => { d.completed[0].delay = { reason: 'Другое' } },
      (d) => { d.events[0].type = 'x' }, (d) => { d.events.push(d.events[0]) },
    ]
    for (const [i, breakIt] of breakers.entries()) {
      const data = JSON.parse(JSON.stringify(good))
      breakIt(data)
      const store = memory()
      store.setItem(KEY, JSON.stringify(data))
      expect(load(store).warning, `случай ${i}`).toBeTruthy()
    }
  })
})
