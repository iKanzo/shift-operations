<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import type { ShiftEvent } from '../types/shift'
const props = defineProps<{ events: ShiftEvent[]; names: Record<string, string> }>()
const list = ref<HTMLElement>()
const scroll = () => list.value?.scrollTo(0, list.value.scrollHeight)
onMounted(scroll)
watch(() => props.events.length, scroll, { flush: 'post' })
</script>
<template>
  <section class="card">
    <h2>События смены</h2>
    <p v-if="!events.length">Событий пока нет. Начните операцию.</p>
    <ol ref="list" class="log">
      <li v-for="e in events" :key="e.id" :class="e.type">
        <time>{{ new Date(e.timestamp).toLocaleTimeString('ru-RU') }}<small>{{ new Date(e.timestamp).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) }}</small></time>
        <div>{{ e.description }}<small v-if="e.type !== 'started'">{{ names[e.operationRecordId] }}</small></div>
      </li>
    </ol>
  </section>
</template>
