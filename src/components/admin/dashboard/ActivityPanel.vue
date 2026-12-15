<script setup lang="ts">
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts/core'
import 'apexcharts/bar'
import type { ApexOptions } from 'apexcharts'
import { ChartColumnIncreasing, ArrowUpRight } from 'lucide-vue-next'
const props = defineProps<{
  total: number
  days: number
  activity: { day: string; votes: number }[]
}>()
const number = (n: number) => n.toLocaleString('id-ID')
const series = computed(() => [
  {
    name: 'Vote selesai',
    data: props.activity.map((a) => ({ x: new Date(`${a.day}T00:00:00Z`).getTime(), y: a.votes })),
  },
])
const options = computed<ApexOptions>(() => ({
  chart: {
    type: 'bar',
    toolbar: { show: false },
    animations: { enabled: false },
    fontFamily: 'Quicksand, sans-serif',
    foreColor: '#52637c',
    background: 'transparent',
  },
  colors: ['#4a8abb'],
  theme: { mode: 'light' },
  plotOptions: { bar: { borderRadius: 5, columnWidth: '65%' } },
  fill: {
    type: 'pattern',
    opacity: 1,
    pattern: { style: 'slantedLines', width: 5, height: 5, strokeWidth: 2 },
  },
  stroke: { show: true, width: 1, colors: ['#4a8abb'] },
  grid: { borderColor: '#e4e9ee', strokeDashArray: 3, padding: { left: 2, right: 8, bottom: -8 } },
  dataLabels: { enabled: false },
  xaxis: {
    type: 'datetime',
    labels: { datetimeUTC: true, format: 'dd MMM', hideOverlappingLabels: true },
    axisBorder: { show: false },
    axisTicks: { show: false },
    tooltip: { enabled: false },
  },
  yaxis: {
    min: 0,
    forceNiceScale: true,
    labels: { formatter: (v) => (Number.isInteger(v) ? number(v) : '') },
  },
  tooltip: { theme: 'light', x: { format: 'dd MMM yyyy' }, y: { formatter: number } },
}))
</script>
<template>
  <section class="admin-panel activity-panel" aria-labelledby="activity-title">
    <div class="admin-panel-heading">
      <h2 id="activity-title">Aktivitas voting</h2>
      <ChartColumnIncreasing :size="19" aria-hidden="true" />
    </div>
    <div class="activity-summary">
      <strong>{{ number(total) }}</strong>
      <div>
        <span>pilihan masuk</span><small>{{ days }} hari terakhir · UTC</small>
      </div>
    </div>
    <div
      class="admin-chart"
      role="img"
      :aria-label="`Grafik ${days} hari: ${number(total)} vote selesai`"
    >
      <VueApexCharts type="bar" height="224" :options="options" :series="series" />
    </div>
    <p v-if="total === 0" class="admin-chart-empty">Belum ada vote dalam periode ini.</p>
    <RouterLink class="activity-footnote" to="/leaderboard"
      ><span>Setiap pilihan ikut membentuk peringkat kedai.</span><ArrowUpRight :size="18"
    /></RouterLink>
  </section>
</template>
