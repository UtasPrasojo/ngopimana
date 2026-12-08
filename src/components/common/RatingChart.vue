<script setup lang="ts">
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts/core'
import 'apexcharts/line'
import type { ApexOptions } from 'apexcharts'
const props = defineProps<{ points: { x: number; y: number }[]; label: string }>()
const series = computed(() => [{ name: props.label, data: props.points }])
const options: ApexOptions = {
  chart: {
    type: 'line',
    background: 'transparent',
    toolbar: { show: false },
    animations: { enabled: false },
    fontFamily: 'Inter, sans-serif',
  },
  theme: { mode: 'light' },
  colors: ['#bc3f64'],
  stroke: { width: 3, curve: 'straight' },
  grid: { borderColor: '#eddae1' },
  xaxis: { type: 'datetime' },
  yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
  tooltip: { theme: 'light' },
}
</script>
<template>
  <div class="chart" :aria-label="label" role="img">
    <VueApexCharts type="line" height="280" :options="options" :series="series" />
  </div>
</template>
