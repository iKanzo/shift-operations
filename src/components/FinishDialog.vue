<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { parseQuantity } from '../utils/validation'
const emit = defineEmits<{ submit: [good: number, scrap: number]; cancel: [] }>()
const good = ref('')
const scrap = ref('')
const zeroSeen = ref(false)
let zeroSeenAt = 0
const values = computed(() => [parseQuantity(good.value), parseQuantity(scrap.value)] as const)
const valid = computed(() => values.value.every((v) => v !== null))
watch([good, scrap], () => (zeroSeen.value = false))
function confirm() {
  const [g, s] = values.value
  if (g === null || s === null) return
  if (g + s === 0 && !zeroSeen.value) {
    zeroSeen.value = true
    zeroSeenAt = Date.now()
  } else if (g + s > 0 || Date.now() - zeroSeenAt >= 500) emit('submit', g, s) // двойное касание не подтверждает
}
</script>
<template>
  <div class="overlay"><div class="dialog" tabindex="-1" role="dialog" aria-modal="true">
    <h2>Завершение операции</h2>
    <label>Годные изделия, шт.<input v-model="good" inputmode="numeric" /></label>
    <label>Бракованные изделия, шт.<input v-model="scrap" inputmode="numeric" /></label>
    <p v-if="(good && values[0] === null) || (scrap && values[1] === null)" class="error">Введите целое число от 0.</p>
    <p v-if="zeroSeen" class="error">Изделий нет. Нажмите ещё раз, чтобы завершить без выпуска.</p>
    <div class="row">
      <button @click="emit('cancel')">Отмена</button>
      <button class="primary" :disabled="!valid" @click="confirm">{{ zeroSeen ? 'Завершить без выпуска' : 'Завершить' }}</button>
    </div>
  </div></div>
</template>
