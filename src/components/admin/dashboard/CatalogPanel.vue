<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, Coffee } from 'lucide-vue-next'
const props = defineProps<{ total: number; active: number }>()
const percent = computed(() => (props.total ? Math.round((props.active / props.total) * 100) : 0))
const number = (n: number) => n.toLocaleString('id-ID')
</script>
<template>
  <section class="admin-panel catalog-panel" aria-labelledby="catalog-title">
    <div class="admin-panel-heading">
      <h2 id="catalog-title">Koleksi kedai</h2>
      <Coffee :size="19" aria-hidden="true" />
    </div>
    <div class="catalog-total">
      <strong>{{ number(total) }}</strong
      ><span>Total kedai</span>
    </div>
    <div class="catalog-breakdown">
      <div class="catalog-meter-label">
        <span>Aktif & ditampilkan</span><strong>{{ number(active) }}</strong>
      </div>
      <div
        class="catalog-meter"
        role="meter"
        aria-label="Persentase kedai aktif"
        :aria-valuenow="percent"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span :style="{ width: `${percent}%` }"></span>
      </div>
      <div class="catalog-meter-label">
        <span>Nonaktif</span><strong>{{ number(total - active) }}</strong>
      </div>
      <div class="catalog-meter is-inactive">
        <span :style="{ width: `${100 - percent}%` }"></span>
      </div>
    </div>
    <RouterLink to="/admin/cafes" class="admin-inline-link" aria-label="Manage coffee shops"
      >Kelola kedai <ArrowUpRight :size="17"
    /></RouterLink>
  </section>
</template>
