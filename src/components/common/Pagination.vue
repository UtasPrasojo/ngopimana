<script setup lang="ts">
defineProps<{ page: number; total: number; busy?: boolean }>()
defineEmits<{ change: [page: number] }>()
</script>
<template>
  <nav v-if="total > 12" class="pagination" aria-label="Halaman">
    <button
      class="button secondary"
      :disabled="page <= 1 || busy"
      @click="$emit('change', page - 1)"
    >
      Sebelumnya</button
    ><span>{{ page }} / {{ Math.ceil(total / 12) }}</span
    ><button
      class="button secondary"
      :disabled="page * 12 >= total || busy"
      @click="$emit('change', page + 1)"
    >
      Berikutnya
    </button>
  </nav>
</template>
