import type { OperationType } from '../types/operation'
export const operations: OperationType[] = [
  { id: 'turning', name: 'Токарная обработка вала', normMinutes: 30 },
  { id: 'milling', name: 'Фрезерование корпуса', normMinutes: 45 },
  { id: 'drilling', name: 'Сверление отверстий', normMinutes: 15 },
  { id: 'finishing', name: 'Чистовая обработка детали', normMinutes: 25 },
  { id: 'threading', name: 'Нарезание резьбы', normMinutes: 10 },
  { id: 'test', name: 'Тестовая операция', normMinutes: 1 },
]
