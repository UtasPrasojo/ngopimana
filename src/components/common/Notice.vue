<script setup lang="ts">
defineProps<{ message: string; error?: boolean }>()
</script>
<template>
  <div
    v-if="message"
    :role="error ? 'alert' : 'status'"
    class="notice"
    :class="{ 'notice-error': error }"
  >
    {{ message }}<slot />
  </div>
</template>
