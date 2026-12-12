<script setup lang="ts" generic="T extends string">
import { computed, ref } from 'vue'
import { cleanComment } from '../utils/validation'
defineProps<{ title: string; reasons: readonly T[]; cancellable?: boolean }>()
const emit = defineEmits<{ submit: [reason: T, comment: string]; cancel: [] }>()
const reason = ref<T>()
const comment = ref('')
const valid = computed(() => reason.value !== undefined && cleanComment(reason.value, comment.value) !== null)
</script>
<template>
  <div class="overlay"><div class="dialog" tabindex="-1" role="dialog" aria-modal="true">
    <h2>{{ title }}</h2>
    <div class="choices">
      <button v-for="r in reasons" :key="r" :class="{ selected: reason === r }" @click="reason = r">{{ r }}</button>
    </div>
    <textarea v-if="reason === 'Другое'" v-model="comment" placeholder="Опишите причину" maxlength="200" />
    <div class="row">
      <button v-if="cancellable" @click="emit('cancel')">Отмена</button>
      <button class="primary" :disabled="!valid" @click="emit('submit', reason!, comment)">Подтвердить</button>
    </div>
  </div></div>
</template>
