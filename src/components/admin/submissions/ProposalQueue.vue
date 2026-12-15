<script setup lang="ts">
import { Inbox, ArrowUpRight, MapPin } from 'lucide-vue-next'
import { statusLabel, type Proposal } from '../../../types/submission.types'
import Pagination from '../../common/Pagination.vue'
defineProps<{
  items: Proposal[]
  total: number
  page: number
  selectedId?: string
  loading: boolean
  busy: boolean
}>()
defineEmits<{ select: [proposal: Proposal]; page: [page: number] }>()
const date = (value: string) =>
  new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
</script>
<template>
  <section class="admin-proposal-queue" aria-labelledby="queue-title" :aria-busy="loading">
    <div class="admin-panel-heading">
      <h2 id="queue-title">Daftar usulan</h2>
      <span>{{ total.toLocaleString('id-ID') }} usulan</span>
    </div>
    <div v-if="loading" class="skeleton admin-list-skeleton" aria-label="Memuat usulan"></div>
    <div v-else-if="!items.length" class="admin-panel admin-recent-empty">
      <Inbox :size="28" /><strong>Antrean ini masih kosong.</strong>
      <p>Tidak ada usulan untuk status ini.</p>
    </div>
    <template v-else
      ><article
        v-for="proposal in items"
        :key="proposal.id"
        class="admin-panel admin-queue-card"
        :class="{ 'is-selected': selectedId === proposal.id }"
      >
        <div class="admin-queue-meta">
          <span class="admin-proposal-status" :class="`status-${proposal.status}`">{{
            statusLabel[proposal.status]
          }}</span
          ><time :datetime="proposal.created_at">{{ date(proposal.created_at) }}</time>
        </div>
        <h3>{{ proposal.data.name }} {{ proposal.data.branch }}</h3>
        <p><MapPin :size="14" />{{ proposal.data.district }}, {{ proposal.data.regency }}</p>
        <button
          class="admin-inline-button"
          :disabled="busy"
          :aria-pressed="selectedId === proposal.id"
          @click="$emit('select', proposal)"
        >
          Tinjau usulan <ArrowUpRight :size="16" />
        </button></article
    ></template>
    <Pagination
      :page="page"
      :total="total"
      :busy="busy || loading"
      @change="$emit('page', $event)"
    />
  </section>
</template>
