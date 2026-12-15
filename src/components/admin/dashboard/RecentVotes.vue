<script setup lang="ts">
import { ArrowUpRight, Heart, Clock3 } from 'lucide-vue-next'
import type { Analytics } from '../../../types/cafe.types'
defineProps<{ votes: Analytics['recent'] }>()
const time = (value: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
</script>
<template>
  <section class="admin-panel recent-panel" aria-labelledby="recent-title">
    <div class="admin-panel-heading">
      <div>
        <h2 id="recent-title">Pilihan terbaru</h2>
        <p>Maksimal 20 vote terakhir · waktu lokal</p>
      </div>
      <RouterLink to="/leaderboard" class="admin-inline-link"
        >Peringkat <ArrowUpRight :size="16"
      /></RouterLink>
    </div>
    <div v-if="!votes.length" class="admin-recent-empty">
      <Heart :size="25" /><strong>Belum ada pilihan masuk.</strong>
      <p>Vote yang selesai akan muncul di sini.</p>
    </div>
    <div
      v-else
      class="admin-table-wrap"
      tabindex="0"
      role="region"
      aria-label="Tabel pilihan terbaru"
    >
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col">Kedai pilihan</th>
            <th scope="col">Lawan</th>
            <th scope="col">Waktu</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr v-for="vote in votes" :key="vote.id" role="row">
            <td role="cell" data-label="Pilihan">
              <span class="admin-vote-mark"><Heart :size="13" /></span>{{ vote.winner }}
            </td>
            <td role="cell" data-label="Lawan">{{ vote.loser }}</td>
            <td role="cell" data-label="Waktu">
              <time :datetime="vote.created_at">{{ time(vote.created_at) }}</time>
            </td>
            <td role="cell" data-label="Status">
              <span class="admin-status"><Clock3 :size="12" /> Selesai</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
