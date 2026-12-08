<script setup lang="ts">
import { Search, RotateCcw } from 'lucide-vue-next'
defineProps<{ districts: string[] }>()
const search = defineModel<string>('search', { required: true })
const district = defineModel<string>('district', { required: true })
function resetFilters() {
  search.value = ''
  district.value = ''
}
</script>
<template>
  <div class="filters">
    <label class="search"
      ><Search :size="18" /><input
        v-model="search"
        type="search"
        maxlength="150"
        placeholder="Cari nama kedai…"
        aria-label="Cari kedai kopi" /></label
    ><label
      ><span class="sr-only">Kecamatan</span
      ><select v-model="district">
        <option value="">Semua kecamatan</option>
        <option v-for="d in districts" :key="d">{{ d }}</option>
      </select></label
    >
    <button v-if="search || district" class="filter-reset text-button" @click="resetFilters">
      <RotateCcw :size="15" /> Reset filter
    </button>
  </div>
</template>
