<script setup lang="ts">
import { Pencil, ArrowUpRight, MapPin, Coffee } from 'lucide-vue-next'
import type { Cafe } from '../../../types/cafe.types'
import CafeImage from '../../common/CafeImage.vue'
defineProps<{ cafes: Cafe[]; total: number; busy: boolean }>()
defineEmits<{ edit: [cafe: Cafe] }>()
</script>
<template>
  <section
    class="admin-panel admin-cafe-list"
    aria-labelledby="catalog-list-title"
    :aria-busy="busy"
  >
    <div class="admin-panel-heading">
      <div>
        <h2 id="catalog-list-title">Daftar kedai</h2>
        <p>{{ total.toLocaleString('id-ID') }} kedai sesuai filter</p>
      </div>
      <span class="admin-list-tag"><Coffee :size="14" /> Katalog</span>
    </div>
    <div v-if="busy" class="skeleton admin-list-skeleton" aria-label="Memuat kedai"></div>
    <div v-else-if="!cafes.length" class="admin-recent-empty">
      <Coffee :size="28" /><strong>Belum ada kedai yang cocok.</strong>
      <p>Coba nama lain atau ubah filter status.</p>
    </div>
    <div v-else class="admin-cafe-table-wrap">
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col">Kedai</th>
            <th scope="col">Kecamatan</th>
            <th scope="col">Status</th>
            <th scope="col">Match</th>
            <th scope="col">Kelola</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr v-for="cafe in cafes" :key="cafe.id" role="row">
            <td role="cell" class="admin-cafe-identity">
              <div>
                <CafeImage :path="cafe.image_path" :alt="cafe.name" /><span
                  ><strong>{{ cafe.name }}</strong
                  ><small>/{{ cafe.slug }}</small></span
                >
              </div>
            </td>
            <td role="cell" data-label="Kecamatan">
              <span class="admin-district"
                ><MapPin :size="13" />{{ cafe.district || 'Belum diisi' }}</span
              >
            </td>
            <td role="cell" data-label="Status">
              <span class="admin-status" :class="{ 'is-neutral': !cafe.is_active }"
                ><span class="admin-status-dot"></span
                >{{ cafe.is_active ? 'Aktif' : 'Nonaktif' }}</span
              >
            </td>
            <td role="cell" data-label="Match">{{ cafe.total_matches.toLocaleString('id-ID') }}</td>
            <td role="cell" class="admin-cafe-actions">
              <button
                class="admin-secondary-button"
                :aria-label="`Edit ${cafe.name}`"
                @click="$emit('edit', cafe)"
              >
                <Pencil :size="14" />Edit</button
              ><RouterLink
                v-if="cafe.is_active"
                class="admin-icon-button"
                :to="`/cafes/${cafe.slug}`"
                :aria-label="`Lihat ${cafe.name}`"
                ><ArrowUpRight :size="17"
              /></RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
