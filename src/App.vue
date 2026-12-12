<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import FinishDialog from './components/FinishDialog.vue'
import ReasonDialog from './components/ReasonDialog.vue'
import ShiftEventLog from './components/ShiftEventLog.vue'
import StartPanel from './components/StartPanel.vue'
import { useShift } from './composables/useShift'
import { operations } from './data/operations'
import { operators } from './data/operators'
import { finish, pause, resume, selectOperator, setDelayReason, start } from './services/operationService'
import { summary } from './services/shiftService'
import { DELAY_REASONS, PAUSE_REASONS } from './types/operation'
import { DELAY_THRESHOLD_PERCENT, activeMs, exceedsNorm, formatDuration } from './utils/time'

const { state, message, now, apply, resetDemo, delayRecord } = useShift()
const dialog = ref<'pause' | 'finish' | 'reset' | null>(null)
watch(() => `${state.value.active?.id} ${state.value.active?.status}`, () => (dialog.value = null))

const modal = computed(() => delayRecord.value?.id ?? dialog.value)
let opener: HTMLElement | null = null
watch(modal, async (open, was) => {
  if (open && !was) opener = document.activeElement as HTMLElement | null
  await nextTick()
  if (open) document.querySelector<HTMLElement>('.dialog')?.focus()
  else opener?.focus()
}, { immediate: true })

const operationName = (id: string) => operations.find((o) => o.id === id)?.name ?? 'Неизвестная операция'
const operator = computed(() => operators.find((o) => o.id === state.value.operatorId)?.name)
const active = computed(() => state.value.active)
const elapsed = computed(() => (active.value ? activeMs(active.value, now.value) : 0))
const late = computed(() => !!active.value && exceedsNorm(elapsed.value, active.value.normMinutes))
const names = computed(() => Object.fromEntries(
  [...state.value.completed, ...(active.value ? [active.value] : [])].map((r) => [r.id, operationName(r.operationId)])))
const totals = computed(() => summary(state.value))
const today = computed(() => new Date(now.value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }))
</script>
<template>
  <div :inert="!!modal">
  <header>
    <strong>Учёт операций</strong><span>{{ today }}, смена 1</span><span>{{ operator ?? 'Оператор не выбран' }}</span>
    <span class="totals">Операций: <b>{{ totals.completed }}</b> Годных: <b>{{ totals.good }}</b> Брак: <b>{{ totals.scrap }}</b></span>
    <button @click="dialog = 'reset'">Сбросить демо</button>
  </header>
  <p v-if="message" class="banner" role="alert">{{ message }}</p>
  <main>
    <div>
      <section v-if="active" class="card current" :class="active.status">
        <p class="status">{{ active.status === 'paused' ? 'На паузе' : 'Выполняется' }}</p>
        <h1>{{ operationName(active.operationId) }}</h1>
        <p>{{ operator }}. Норматив {{ active.normMinutes }} мин, причина задержки потребуется свыше {{ DELAY_THRESHOLD_PERCENT }}%.</p>
        <div class="timer" :class="{ late }">{{ formatDuration(elapsed) }}</div>
        <p v-if="late" class="error">Превышен порог {{ DELAY_THRESHOLD_PERCENT }}% норматива</p>
        <p v-if="active.status === 'paused'">Причина паузы: {{ active.currentPause.comment ?? active.currentPause.reason }}</p>
        <div class="row">
          <button v-if="active.status === 'running'" class="big pause" @click="dialog = 'pause'">Пауза</button>
          <button v-else class="big primary" @click="apply(resume)">Продолжить</button>
          <button class="big finish" @click="dialog = 'finish'">Завершить</button>
        </div>
      </section>
      <StartPanel v-else :operator-id="state.operatorId"
        @operator="(id) => apply((s) => selectOperator(s, id))"
        @start="(op) => apply((s, at) => start(s, op, at, `r-${at}`))" />
    </div>
    <ShiftEventLog :events="state.events" :names="names" />
  </main>
  </div>

  <ReasonDialog v-if="dialog === 'pause'" title="Причина паузы" :reasons="PAUSE_REASONS" cancellable
    @cancel="dialog = null" @submit="(r, c) => apply((s, at) => pause(s, r, at, c))" />
  <FinishDialog v-if="dialog === 'finish'" @cancel="dialog = null"
    @submit="(g, b) => apply((s, at) => finish(s, g, b, at))" />
  <ReasonDialog v-if="delayRecord" :key="delayRecord.id" title="Причина превышения норматива" :reasons="DELAY_REASONS"
    @submit="(r, c) => apply((s, at) => setDelayReason(s, r, at, c))" />
  <div v-if="dialog === 'reset'" class="overlay"><div class="dialog" tabindex="-1" role="dialog" aria-modal="true">
    <h2>Сбросить демо?</h2>
    <p>Активная операция, результаты и журнал смены будут удалены.</p>
    <div class="row"><button @click="dialog = null">Отмена</button><button class="primary" @click="resetDemo(); dialog = null">Удалить данные</button></div>
  </div></div>
</template>
