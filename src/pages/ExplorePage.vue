<script setup lang="ts">
import { watch, onUnmounted } from 'vue'
import { imageUrl } from '../services/cafe.service'
import { MapPin, Coffee } from 'lucide-vue-next'
import { useListing } from '../composables/useListing'
import { listCafes } from '../services/cafe.service'
import CafeImage from '../components/common/CafeImage.vue'
import Notice from '../components/common/Notice.vue'
import Pagination from '../components/common/Pagination.vue'
import ListingFilters from '../components/cafe/ListingFilters.vue'
import { rating } from '../utils/formatters'
const { page, search, district, districts, data, busy, error, load } = useListing(listCafes)
// Warm only the first row's origins; avoid opening connections to every photo host.
const connections: HTMLLinkElement[] = []
watch(
  () => data.value.items,
  (items) => {
    connections.splice(0).forEach((link) => link.remove())
    const origins = new Set(
      items
        .slice(0, 3)
        .map((cafe) => new URL(imageUrl(cafe.image_path), window.location.origin).origin),
    )
    for (const origin of origins) {
      if (origin === window.location.origin) continue
      const link = document.createElement('link')
      link.rel = 'preconnect'
      link.href = origin
      document.head.append(link)
      connections.push(link)
    }
  },
  { flush: 'sync' },
)
onUnmounted(() => connections.forEach((link) => link.remove()))
</script>
<template>
  <section class="page">
    <div class="eyebrow">BANYAK KEDAI. BANYAK KEMUNGKINAN.</div>
    <h1>Kenalan sebelum <em>jatuh hati.</em></h1>
    <p class="hero-copy">Jelajahi kedai di Jogja. Siapa tahu, favorit barumu ada di sini.</p>
    <p v-if="!busy && !error" class="muted small">
      {{ data.total }} kedai ditemukan · Peringkat memakai voting komunitas, bukan rating Google.
    </p>
    <RouterLink to="/suggest" class="suggest-link"
      >Kedai favoritmu belum ada? Usulkan kedai</RouterLink
    >
    <ListingFilters
      v-model:search="search"
      v-model:district="district"
      :districts="districts"
    /><Notice :message="error" error><button @click="load">Coba lagi</button></Notice>
    <div v-if="busy" class="cafe-grid" aria-busy="true">
      <div v-for="i in 6" :key="i" class="skeleton listing-skeleton"></div>
    </div>
    <div v-else-if="data.items.length" class="cafe-grid">
      <RouterLink
        v-for="(cafe, index) in data.items"
        :key="cafe.id"
        v-reveal="(index % 3) * 65"
        :to="`/cafes/${cafe.slug}`"
        class="cafe-card"
        ><div class="cafe-card-photo">
          <CafeImage :path="cafe.image_path" :alt="cafe.name" :priority="index < 3" /><span
            v-if="cafe.image_path?.startsWith('illustrations/')"
            class="image-disclaimer"
            >Foto kedai belum tersedia</span
          >
        </div>
        <div class="cafe-card-copy">
          <span class="venue-seal" aria-hidden="true"><Coffee :size="18" /></span>
          <p class="muted small"><MapPin :size="13" /> {{ cafe.district }}</p>
          <h2>{{ cafe.name }}</h2>
          <p>{{ cafe.description }}</p>
          <span class="rating-chip"
            >{{ rating(cafe.elo_rating) }} POINTS
            <span>{{ cafe.total_matches < 10 ? '· Belum berperingkat' : '' }}</span></span
          >
        </div></RouterLink
      >
    </div>
    <div v-else class="empty">
      <h2>Belum ketemu kedainya.</h2>
      <p>Coba nama atau kecamatan lain.</p>
    </div>
    <Pagination :page="page" :total="data.total" :busy="busy" @change="page = $event" />
  </section>
</template>
