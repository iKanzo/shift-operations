import type { Operator } from '../types/operator'
export const operators: Operator[] = ['Иванов Сергей', 'Петров Алексей', 'Смирнов Дмитрий', 'Кузнецов Андрей']
  .map((name, i) => ({ id: `op-${i + 1}`, name }))
