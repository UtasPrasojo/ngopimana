<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { imageUrl } from '../../services/cafe.service'
const props = defineProps<{ path: string | null; alt: string; priority?: boolean }>()
const failed = ref(false)
watch(
  () => props.path,
  () => {
    failed.value = false
  },
)
const source = computed(() => (failed.value ? '/cafe-placeholder.svg' : imageUrl(props.path)))
</script>
<template>
  <img
    :src="source"
    :alt="source === '/cafe-placeholder.svg' ? `${alt} — foto belum tersedia` : alt"
    decoding="async"
    :loading="priority ? 'eager' : 'lazy'"
    :fetchpriority="priority ? 'high' : 'auto'"
    width="1000"
    height="750"
    @error="failed = true"
  />
</template>
