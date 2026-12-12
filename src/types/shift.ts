import type { ActiveRecord, CompletedRecord } from './operation'
export const EVENT_TYPES = ['started', 'paused', 'resumed', 'completed', 'delay'] as const
export type EventType = (typeof EVENT_TYPES)[number]
export interface ShiftEvent { id: string; operationRecordId: string; type: EventType; timestamp: number; description: string }
export interface ShiftState {
  version: 1
  operatorId: string | null
  active: ActiveRecord | null
  completed: CompletedRecord[]
  events: ShiftEvent[]
}
