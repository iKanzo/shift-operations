export const PAUSE_REASONS = ['Переналадка оборудования', 'Замена инструмента', 'Ожидание материала', 'Техническая неисправность', 'Отсутствие заготовок', 'Другое'] as const
export const DELAY_REASONS = ['Сложность обработки оказалась выше ожидаемой', 'Дополнительная настройка оборудования', 'Проблемы с инструментом', 'Проблемы с материалом', 'Техническая неисправность', 'Другое'] as const
export type PauseReason = (typeof PAUSE_REASONS)[number]
export type DelayReason = (typeof DELAY_REASONS)[number]

export interface OperationType { id: string; name: string; normMinutes: number }
export interface Pause { startedAt: number; reason: PauseReason; comment?: string }
export interface ClosedPause extends Pause { endedAt: number; durationMs: number }

interface Base {
  id: string; operatorId: string; operationId: string
  normMinutes: number; startedAt: number; pauses: ClosedPause[]
}
export type ActiveRecord =
  | (Base & { status: 'running' })
  | (Base & { status: 'paused'; currentPause: Pause })
export type CompletedRecord = Base & {
  status: 'completed'; completedAt: number
  activeDurationMs: number; pauseDurationMs: number
  goodQuantity: number; scrapQuantity: number
  delay?: { reason: DelayReason; comment?: string }
}
export type OperationRecord = ActiveRecord | CompletedRecord
