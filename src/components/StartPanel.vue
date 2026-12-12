<script setup lang="ts">
import { ref } from 'vue'
import { operators } from '../data/operators'
import { operations } from '../data/operations'
import type { OperationType } from '../types/operation'
defineProps<{ operatorId: string | null }>()
const emit = defineEmits<{ operator: [id: string]; start: [operation: OperationType] }>()
const operation = ref<OperationType>()
</script>
<template>
  <section class="card">
    <h2>Оператор</h2>
    <div class="choices">
      <button v-for="o in operators" :key="o.id" :class="{ selected: operatorId === o.id }" @click="emit('operator', o.id)">{{ o.name }}</button>
    </div>
    <h2>Операция</h2>
    <div class="choices">
      <button v-for="o in operations" :key="o.id" :class="{ selected: operation?.id === o.id }" @click="operation = o">{{ o.name }}<small>Норматив {{ o.normMinutes }} мин</small></button>
    </div>
    <button class="primary big" :disabled="!operatorId || !operation" @click="emit('start', operation!)">Начать</button>
  </section>
</template>
