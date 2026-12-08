<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { MapPin, ExternalLink, Instagram } from 'lucide-vue-next'
import { catalogSource } from '../services/demo'
import { cafeDetail, ratingHistory } from '../services/cafe.service'
import { cafePhoto } from '../services/photo.service'
import type { Cafe, HistoryPoint } from '../types/cafe.types'
import { errorMessage, rating, winRate } from '../utils/formatters'
import { safeUrl } from '../utils/validators'
import CafeImage from '../components/common/CafeImage.vue'
import Notice from '../components/common/Notice.vue'
import RatingChart from '../components/common/RatingChart.vue'
const route = useRoute()
const cafe = ref<Cafe | null>(null),
  history = ref<HistoryPoint[]>([]),
  busy = ref(true),
  error = ref('')
let request = 0
watch(
  () => route.params.slug,
  async (slug) => {
    const id = ++request
    busy.value = true
    error.value = ''
    try {
      const c = await cafeDetail(String(slug))
      const h = c ? await ratingHistory(c.id) : []
      if (id === request) {
        cafe.value = c
        history.value = h
      }
    } catch (e) {
      if (id === request) error.value = errorMessage(e)
    } finally {
      if (id === request) busy.value = false
    }
  },
  { immediate: true },
)
const source = computed(() =>
  cafe.value ? catalogSource(cafe.value.slug, cafe.value.address) : undefined,
)
const photo = computed(() => cafePhoto(cafe.value?.image_path ?? null))
const points = computed(() =>
  history.value.map((h) => ({ x: new Date(h.created_at).getTime(), y: h.rating_after })),
)
</script>
<template>
  <section class="page detail-page">
    <RouterLink class="back-link" to="/explore">Kembali jelajah kedai</RouterLink
    ><Notice :message="error" error />
    <div v-if="busy" class="skeleton detail-cover"></div>
    <template v-else-if="cafe"
      ><CafeImage class="detail-cover" :path="cafe.image_path" :alt="cafe.name" priority />
      <p v-if="photo" class="photo-credit">
        Sumber foto:
        <a :href="photo.source_url" target="_blank" rel="noopener noreferrer">{{
          photo.credit
        }}</a>. Foto dari sumber eksternal; tampilan kedai sekarang dapat berbeda.
      </p>
      <p v-else-if="cafe.image_path?.startsWith('illustrations/')" class="photo-credit">
        Foto {{ cafe.name }} belum tersedia.
      </p>
      <div class="detail-heading">
        <div>
          <p class="eyebrow"><MapPin :size="14" /> {{ cafe.district }}, Yogyakarta</p>
          <h1>{{ cafe.name }}</h1>
        </div>
        <span class="big-rating">{{ rating(cafe.elo_rating) }}<small>POINTS</small></span>
      </div>
      <div class="stats">
        <div>
          <strong>{{ cafe.rank ? `#${cafe.rank}` : 'Belum berperingkat' }}</strong><span
            >Peringkat saat ini</span
          >
        </div>
        <div>
          <strong>{{ cafe.total_matches }}</strong><span>Pertandingan selesai</span>
        </div>
        <div>
          <strong>{{ cafe.wins }} / {{ cafe.losses }}</strong
          ><span>Menang / kalah</span>
        </div>
        <div>
          <strong>{{ winRate(cafe.wins, cafe.total_matches) }}%</strong><span>Rasio menang</span>
        </div>
      </div>
      <div class="detail-columns">
        <article>
          <h2>Kenalan lebih dekat.</h2>
          <p>{{ cafe.description || 'Informasi kedai sedang dilengkapi.' }}</p>
          <h2>Saatnya bertemu langsung.</h2>
          <p>{{ cafe.address || 'Alamat belum tersedia.' }}</p>
          <p v-if="cafe.opening_hours">{{ cafe.opening_hours }}</p>
          <p v-else class="muted">Jam buka belum diverifikasi. Cek info terbaru sebelum mampir.</p>
          <div v-if="source" class="source-note">
            <span>DITINJAU 3 DESEMBER 2026</span
            ><a :href="source.source_url" target="_blank" rel="noopener noreferrer"
              >Sumber lokasi: {{ source.source_label }}</a
            >
            <p>
              {{
                source.maps_link_type === 'search'
                  ? 'Tautan Maps menggunakan pencarian nama dan alamat; periksa kembali pin lokasinya.'
                  : 'Tautan Maps berasal dari kanal kedai. Periksa info terbaru sebelum berangkat.'
              }}
            </p>
          </div>
          <div class="inline-links">
            <a
              v-if="safeUrl(cafe.google_maps_url)"
              :href="safeUrl(cafe.google_maps_url)"
              target="_blank"
              rel="noopener noreferrer"
              >Google Maps <ExternalLink :size="15" /></a
            ><a
              v-if="safeUrl(cafe.instagram_url)"
              :href="safeUrl(cafe.instagram_url)"
              target="_blank"
              rel="noopener noreferrer"
              ><Instagram :size="15" /> Instagram</a
            >
          </div>
        </article>
        <article>
          <h2>Perjalanan jadi favorit.</h2>
          <p class="muted">Riwayat Points · 100 hasil terbaru</p>
          <RatingChart v-if="history.length >= 2" :points="points" label="Points" />
          <div v-else class="empty compact">
            Cerita kedai ini baru dimulai.<br />Riwayat rating muncul setelah dua pertandingan.
          </div>
        </article>
      </div></template
    >
    <div v-else-if="!error" class="empty">
      <h1>Kedainya belum ketemu.</h1>
      <p>Kedai ini mungkin sudah tidak aktif.</p>
    </div>
  </section>
</template>
