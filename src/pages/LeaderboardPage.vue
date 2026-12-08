<script setup lang="ts">
import { ref, watch } from 'vue'
import { Trophy, TrendingUp, TrendingDown, Minus } from 'lucide-vue-next'
import { useListing } from '../composables/useListing'
import { leaderboard } from '../services/leaderboard.service'
import { rating, winRate } from '../utils/formatters'
import CafeImage from '../components/common/CafeImage.vue'
import Notice from '../components/common/Notice.vue'
import Pagination from '../components/common/Pagination.vue'
import ListingFilters from '../components/cafe/ListingFilters.vue'
const ranked = ref(true)
const { page, search, district, districts, data, busy, error, load } = useListing((p, s, d) =>
  leaderboard(p, s, d, ranked.value),
)
watch(ranked, () => {
  if (page.value !== 1) page.value = 1
  else void load()
})
</script>
<template>
  <section class="page">
    <div class="eyebrow"><Trophy :size="15" /> PILIHAN HATI KOMUNITAS</div>
    <h1>Paling bikin <em>jatuh hati.</em></h1>
    <p class="hero-copy">Setiap pilihan punya cerita. Ini kedai yang paling disukai komunitas.</p>
    <ListingFilters v-model:search="search" v-model:district="district" :districts="districts" />
    <div class="tabs" aria-label="Ranking section">
      <button :aria-pressed="ranked" :class="{ selected: ranked }" @click="ranked = true">
        Peringkat resmi</button
      ><button :aria-pressed="!ranked" :class="{ selected: !ranked }" @click="ranked = false">
        Belum berperingkat</button
      ><span>Minimal 10 pertandingan</span>
    </div>
    <Notice :message="error" error />
    <div v-if="busy" class="skeleton listing-skeleton" aria-label="Memuat peringkat"></div>
    <div v-else-if="data.items.length" class="table-scroll ranking-table">
      <table>
        <thead>
          <tr>
            <th>Posisi</th>
            <th>Kedai</th>
            <th>Points</th>
            <th>Pertandingan</th>
            <th>Menang / Kalah</th>
            <th>Rasio menang</th>
            <th>Tren</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in data.items" :key="c.id" :class="{ podium: c.rank && c.rank <= 3 }">
            <td class="rank">{{ c.rank ? String(c.rank).padStart(2, '0') : '—' }}</td>
            <td>
              <RouterLink :to="`/cafes/${c.slug}`" class="table-cafe"
                ><CafeImage :path="c.image_path" :alt="c.name" /><span
                  ><strong>{{ c.name }}</strong
                  ><small>{{ c.district }}</small></span
                ></RouterLink
              >
            </td>
            <td class="elo" data-label="Points">{{ rating(c.elo_rating) }}</td>
            <td data-label="Pertandingan">{{ c.total_matches }}</td>
            <td data-label="Menang / Kalah">{{ c.wins }} / {{ c.losses }}</td>
            <td data-label="Rasio menang">{{ winRate(c.wins, c.total_matches) }}%</td>
            <td data-label="Tren">
              <TrendingUp
                v-if="(c.trend ?? 0) > 0"
                class="positive"
                :size="19"
                aria-label="Rising"
              /><TrendingDown
                v-else-if="(c.trend ?? 0) < 0"
                :size="19"
                aria-label="Falling"
              /><Minus v-else :size="19" aria-label="Unchanged" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty">
      <Trophy :size="35" />
      <h2>{{ ranked ? 'Cerita favoritnya baru dimulai.' : 'Belum ketemu kedainya.' }}</h2>
      <p>
        {{
          ranked
            ? 'Kedai masuk peringkat resmi setelah 10 pertandingan selesai.'
            : 'Coba nama atau kecamatan lain.'
        }}
      </p>
      <button v-if="ranked" class="button secondary" @click="ranked = false">
        Kenalan dengan kedai baru
      </button>
    </div>
    <Pagination :page="page" :total="data.total" :busy="busy" @change="page = $event" />
    <p class="footnote">
      Diurutkan berdasarkan Points. Peringkat mencerminkan selera komunitas, bukan ukuran kualitas
      mutlak. <RouterLink to="/about">Kenali cara hitungnya.</RouterLink>
    </p>
  </section>
</template>
