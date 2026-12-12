import type { EventType, ShiftState } from '../types/shift'

export const emptyState = (): ShiftState => ({ version: 1, operatorId: null, active: null, completed: [], events: [] })

export function addEvent(state: ShiftState, operationRecordId: string, type: EventType, timestamp: number, description: string): ShiftState {
  const event = { id: `${operationRecordId}-${state.events.length}`, operationRecordId, type, timestamp, description }
  return { ...state, events: [...state.events, event] }
}
export const summary = (state: ShiftState) => ({
  completed: state.completed.length,
  good: state.completed.reduce((s, r) => s + r.goodQuantity, 0),
  scrap: state.completed.reduce((s, r) => s + r.scrapQuantity, 0),
})
