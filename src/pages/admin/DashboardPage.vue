<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { CalendarDays, RefreshCw, ArrowUpRight } from 'lucide-vue-next'
import { analytics } from '../../services/admin.service'
import type { Analytics } from '../../types/cafe.types'
import { errorMessage } from '../../utils/formatters'
import Notice from '../../components/common/Notice.vue'
import ActivityPanel from '../../components/admin/dashboard/ActivityPanel.vue'
import CatalogPanel from '../../components/admin/dashboard/CatalogPanel.vue'
import MetricCard from '../../components/admin/dashboard/MetricCard.vue'
import MontskyPanel from '../../components/admin/dashboard/MontskyPanel.vue'
import RecentVotes from '../../components/admin/dashboard/RecentVotes.vue'
const data = ref<Analytics | null>(null),
  error = ref(''),
  loading = ref(false)
const days = ref(30),
  loadedAt = ref(new Date())
async function load() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    data.value = await analytics()
    loadedAt.value = new Date()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
const activity = computed(() => {
  const values = new Map(data.value?.activity.map((a) => [a.day.slice(0, 10), a.votes]) ?? [])
  const now = loadedAt.value
  return Array.from({ length: days.value }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days.value + 1 + index),
    )
    const day = date.toISOString().slice(0, 10)
    return { day, votes: values.get(day) ?? 0 }
  })
})
const periodTotal = computed(() => activity.value.reduce((sum, item) => sum + item.votes, 0))
const dateRange = computed(() => {
  const format = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    })
  return `${format(activity.value[0]!.day)} — ${format(activity.value.at(-1)!.day)}`
})
</script>
<template>
  <div class="admin-dashboard">
    <div class="dashboard-title-row">
      <div>
        <p class="admin-eyebrow">RUANG ADMINISTRATOR</p>
        <h1>Di balik <span>secangkir.</span></h1>
        <p>Pantau pilihan komunitas, rawat koleksi kedai.</p>
      </div>
      <RouterLink to="/admin/cafes" class="admin-primary-link"
        >Kelola kedai <ArrowUpRight :size="17"
      /></RouterLink>
    </div>
    <div class="dashboard-toolbar">
      <div class="admin-period">
        <CalendarDays :size="16" /><span>{{ dateRange }}</span
        ><span class="admin-utc">UTC</span>
      </div>
      <div class="dashboard-toolbar-actions">
        <label class="admin-period-select"
          ><span class="sr-only">Periode aktivitas</span
          ><select v-model="days">
            <option :value="7">7 hari terakhir</option>
            <option :value="30">30 hari terakhir</option>
          </select></label
        ><button class="admin-refresh" :disabled="loading" @click="load">
          <RefreshCw :size="15" :class="{ 'is-spinning': loading }" /><span>Perbarui</span>
        </button>
      </div>
    </div>
    <Notice :message="error" error />
    <div
      v-if="!data && loading"
      class="dashboard-loading"
      aria-label="Memuat ringkasan"
      aria-busy="true"
    >
      <div v-for="n in 5" :key="n" class="skeleton"></div>
    </div>
    <template v-if="data">
      <div class="dashboard-grid" :aria-busy="loading">
        <ActivityPanel :activity="activity" :total="periodTotal" :days="days" />
        <CatalogPanel :total="data.total_cafes" :active="data.active_cafes" />
        <MetricCard
          :value="data.total_votes"
          label="Total vote"
          description="Pilihan komunitas, sejak awal."
          kind="votes"
        />
        <div class="dashboard-stacked-metrics">
          <MetricCard
            :value="data.completed_matches"
            label="Match selesai"
            description="Pertandingan dengan hasil tersimpan."
            kind="matches"
          /><MetricCard
            :value="data.voting_accounts"
            label="Akun pemilih"
            description="Akun unik yang pernah memilih."
            kind="accounts"
          />
        </div>
        <MontskyPanel />
      </div>
      <RecentVotes :votes="data.recent" />
      <p class="admin-data-note">
        Diperbarui
        {{ loadedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) }} ·
        Ringkasan akun mencakup akun anonim. Satu akun tidak selalu berarti satu orang.
      </p>
    </template>
  </div>
</template>
