import type { ActiveRecord, CompletedRecord } from './operation'
export type EventType = 'started' | 'paused' | 'resumed' | 'completed' | 'delay'
export interface ShiftEvent { id: string; operationRecordId: string; type: EventType; timestamp: number; description: string }
export interface ShiftState {
  version: 1
  operatorId: string | null
  active: ActiveRecord | null
  completed: CompletedRecord[]
  events: ShiftEvent[]
}
