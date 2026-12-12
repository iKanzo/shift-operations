import { computed, onUnmounted, ref, shallowRef } from 'vue'
import { TransitionError, pendingDelay } from '../services/operationService'
import { emptyState } from '../services/shiftService'
import { KEY, load, reset, save } from '../services/storageService'
import type { ShiftState } from '../types/shift'

export function useShift() {
  const loaded = load(window.localStorage)
  const state = shallowRef<ShiftState>(loaded.state)
  const message = ref(loaded.warning ?? '')
  const now = ref(Date.now())
  let lastAction = 0

  function apply(change: (s: ShiftState, at: number) => ShiftState): boolean {
    const at = Date.now()
    if (at - lastAction < 400) return false // защита от двойного касания
    try {
      state.value = change(state.value, at)
    } catch (error) {
      if (!(error instanceof TransitionError)) throw error
      message.value = error.message
      return false
    }
    lastAction = now.value = at
    message.value = save(window.localStorage, state.value) ? '' : 'Данные не сохраняются. Не закрывайте страницу.'
    return true
  }
  function resetDemo() {
    reset(window.localStorage)
    state.value = emptyState()
    message.value = ''
  }
  const sync = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) state.value = load(window.localStorage).state
  }
  window.addEventListener('storage', sync)
  const timer = setInterval(() => (now.value = Date.now()), 250)
  onUnmounted(() => { clearInterval(timer); window.removeEventListener('storage', sync) })

  return { state, message, now, apply, resetDemo, delayRecord: computed(() => pendingDelay(state.value)) }
}
