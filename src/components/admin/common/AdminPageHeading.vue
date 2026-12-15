<script setup lang="ts">
defineProps<{ eyebrow: string; title: string; accent: string; description: string }>()
</script>
<template>
  <div class="dashboard-title-row admin-section-heading">
    <div>
      <p class="admin-eyebrow">{{ eyebrow }}</p>
      <h1>
        {{ title }} <span>{{ accent }}</span>
      </h1>
      <p>{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="admin-heading-actions"><slot /></div>
  </div>
</template>
