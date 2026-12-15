<script setup lang="ts">
import { CheckCheck, Users, MousePointer2 } from 'lucide-vue-next'
defineProps<{
  value: number
  label: string
  description: string
  kind: 'votes' | 'matches' | 'accounts'
}>()
const icons = { votes: MousePointer2, matches: CheckCheck, accounts: Users }
</script>
<template>
  <section class="admin-panel metric-card" :class="`metric-${kind}`">
    <div class="admin-panel-heading">
      <h2>{{ label }}</h2>
      <component :is="icons[kind]" :size="19" aria-hidden="true" />
    </div>
    <strong class="metric-number">{{ value.toLocaleString('id-ID') }}</strong>
    <p>{{ description }}</p>
  </section>
</template>
