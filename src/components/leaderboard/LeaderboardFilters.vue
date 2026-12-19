<script setup lang="ts">
import { Search, MapPin, X, Trophy, Coffee } from 'lucide-vue-next'
defineProps<{ districts: string[]; total: number; busy: boolean }>()
const search = defineModel<string>('search', { required: true })
const district = defineModel<string>('district', { required: true })
const ranked = defineModel<boolean>('ranked', { required: true })
function reset() {
  search.value = ''
  district.value = ''
}
</script>
<template>
  <section class="leaderboard-controls" aria-label="Pencarian dan filter peringkat">
    <div class="leaderboard-control-top">
      <div class="leaderboard-switch" aria-label="Ranking section">
        <button type="button" :aria-pressed="ranked" @click="ranked = true">
          <Trophy :size="16" />Peringkat resmi
        </button>
        <button type="button" :aria-pressed="!ranked" @click="ranked = false">
          <Coffee :size="16" />Belum berperingkat
        </button>
      </div>
      <span class="leaderboard-qualification">Minimal 10 pertandingan untuk peringkat resmi</span>
    </div>
    <div class="leaderboard-search-row">
      <label class="leaderboard-search"
        ><span class="sr-only">Cari kedai kopi</span><Search :size="20" aria-hidden="true" /><input
          v-model="search"
          type="search"
          maxlength="150"
          placeholder="Kedai mana yang kamu cari?"
      /></label>
      <label class="leaderboard-district"
        ><span class="sr-only">Kecamatan</span><MapPin :size="18" aria-hidden="true" /><select
          v-model="district"
        >
          <option value="">Semua kecamatan</option>
          <option v-for="d in districts" :key="d">{{ d }}</option>
        </select></label
      >
    </div>
    <div class="leaderboard-filter-summary">
      <p role="status">
        {{ busy ? 'Mencari kedai…' : `${total.toLocaleString('id-ID')} kedai ditemukan`
        }}<span v-if="district"> · {{ district }}</span>
      </p>
      <button v-if="search || district" type="button" @click="reset">
        <X :size="14" />Reset filter</button
      ><span v-else>Diurutkan berdasarkan Points</span>
    </div>
  </section>
</template>
<style scoped>
.leaderboard-controls {
  margin: 30px 0 24px;
  padding: 22px;
  border: 1px solid #d3dfe3;
  border-radius: 24px;
  background: #ffffffc9;
}
.leaderboard-control-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 22px;
}
.leaderboard-switch {
  display: flex;
  padding: 5px;
  gap: 4px;
  border-radius: 16px;
  background: #eaf0f1;
}
.leaderboard-switch button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 16px;
  border: 0;
  border-radius: 12px;
  color: #52637c;
  background: transparent;
  font-size: 13px;
  font-weight: 700;
  min-height: 44px;
}
.leaderboard-switch button[aria-pressed='true'] {
  background: #304d8d;
  color: white;
  box-shadow: 0 2px 4px #17274715;
}
.leaderboard-qualification {
  color: #52637c;
  font-size: 11px;
  max-width: 205px;
  line-height: 1.6;
  text-align: right;
}
.leaderboard-search-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 12px;
}
.leaderboard-search-row label {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  padding: 0 16px;
  min-width: 0;
  border: 1px solid #a8bccd;
  border-radius: 14px;
  background: #f7f9f8;
  color: #52637c;
}
.leaderboard-search-row label > svg {
  flex-shrink: 0;
}
.leaderboard-search-row label:focus-within {
  outline: 2px solid #4a8abb;
  outline-offset: 2px;
  background: white;
}
.leaderboard-controls .leaderboard-search-row :is(input, select) {
  width: 100%;
  min-width: 0;
  min-height: 54px;
  margin: 0;
  padding: 12px 0;
  border: 0 !important;
  border-radius: 0;
  background: transparent !important;
  box-shadow: none !important;
  outline: none;
  color: #172747;
  font-size: 14px;
}
.leaderboard-controls .leaderboard-search-row select {
  padding-right: 18px;
}
.leaderboard-filter-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  min-height: 30px;
  color: #52637c;
  font-size: 11px;
}
.leaderboard-filter-summary p {
  margin: 0;
}
.leaderboard-filter-summary button {
  display: flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  color: #304d8d;
  padding: 8px;
  font-weight: 700;
}
@media (max-width: 700px) {
  .leaderboard-controls {
    padding: 16px;
    border-radius: 20px;
    margin-top: 24px;
  }
  .leaderboard-control-top {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    margin-bottom: 16px;
  }
  .leaderboard-switch button {
    flex: 1;
    padding: 10px 7px;
    font-size: 11px;
    gap: 5px;
  }
  .leaderboard-switch button svg {
    width: 14px;
    flex-shrink: 0;
  }
  .leaderboard-qualification {
    max-width: none;
    text-align: left;
    font-size: 10px;
    padding-left: 3px;
  }
  .leaderboard-search-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .leaderboard-filter-summary {
    flex-wrap: wrap;
    font-size: 10px;
  }
}
</style>
