<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { imageUrl } from '../../services/cafe.service'
const props = defineProps<{ path: string | null; alt: string; priority?: boolean }>()
const failed = ref(false)
const loaded = ref(false)
function onError() {
  failed.value = true
  loaded.value = true
}
watch(
  () => props.path,
  () => {
    failed.value = false
    loaded.value = false
  },
)
const source = computed(() => (failed.value ? '/cafe-placeholder.svg' : imageUrl(props.path)))
</script>
<template>
  <img
    :src="source"
    class="cafe-photo-image"
    :class="{ 'is-loading': !loaded }"
    :alt="source === '/cafe-placeholder.svg' ? `${alt} — foto belum tersedia` : alt"
    decoding="async"
    :loading="priority ? 'eager' : 'lazy'"
    :fetchpriority="priority ? 'high' : 'auto'"
    width="1000"
    height="750"
    @load="loaded = true"
    @error="onError"
  />
</template>

<style scoped>
.cafe-photo-image {
  background-color: #e3ebe9;
}
.cafe-photo-image.is-loading {
  background-image: linear-gradient(100deg, #e3ebe9 20%, #f4f6f1 45%, #e3ebe9 70%);
  background-size: 220% 100%;
  animation: photo-loading 1.6s ease-in-out infinite;
}
@keyframes photo-loading {
  to {
    background-position: -220% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cafe-photo-image.is-loading {
    animation: none;
  }
}
</style>
