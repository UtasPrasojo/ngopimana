<script setup lang="ts">
import { ref } from 'vue'
import { X } from 'lucide-vue-next'
import type { Proposal, DuplicateCafe } from '../../../types/submission.types'
import { safeUrl } from '../../../utils/validators'
defineProps<{
  selected: Proposal
  photos: string[]
  similar: DuplicateCafe[]
  busy: boolean
  loadingPhotos: boolean
}>()
defineEmits<{ close: []; reload: []; review: [action: string] }>()
const feedback = defineModel<string>('feedback', { required: true })
const slug = defineModel<string>('slug', { required: true })
const checkedLocation = defineModel<boolean>('checkedLocation', { required: true })
const checkedPhotos = defineModel<boolean>('checkedPhotos', { required: true })
const checkedDuplicate = defineModel<boolean>('checkedDuplicate', { required: true })
const heading = ref<HTMLElement>()
defineExpose({
  focus: () => {
    heading.value?.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 900px)').matches)
      heading.value?.scrollIntoView({ block: 'start' })
  },
})
</script>
<template>
  <article class="admin-panel admin-proposal-review" aria-labelledby="proposal-review-title">
    <div class="admin-panel-heading">
      <div>
        <p class="admin-eyebrow">PEMERIKSAAN USULAN</p>
        <h2 id="proposal-review-title" ref="heading" tabindex="-1">
          {{ selected.data.name }} {{ selected.data.branch }}
        </h2>
      </div>
      <button
        type="button"
        class="admin-icon-button"
        aria-label="Tutup pemeriksaan"
        :disabled="busy"
        @click="$emit('close')"
      >
        <X :size="18" />
      </button>
    </div>
    <p>{{ selected.data.description }}</p>
    <dl>
      <dt>Alamat</dt>
      <dd>
        {{ selected.data.address }}, {{ selected.data.village }}, {{ selected.data.district }},
        {{ selected.data.regency }}
      </dd>
      <dt>Koordinat</dt>
      <dd>{{ selected.data.latitude }}, {{ selected.data.longitude }}</dd>
      <dt>Status operasional</dt>
      <dd>{{ selected.data.operating_status }}</dd>
      <dt>Hubungan pengusul</dt>
      <dd>{{ selected.data.relationship }}</dd>
      <dt>Catatan pengusul</dt>
      <dd>{{ selected.data.notes || 'Tidak ada' }}</dd>
    </dl>
    <div class="review-links">
      <a :href="safeUrl(selected.data.maps_url)" target="_blank" rel="noopener noreferrer"
        >Buka profil Google Maps</a
      ><a
        :href="`https://www.openstreetmap.org/?mlat=${selected.data.latitude}&mlon=${selected.data.longitude}#map=18/${selected.data.latitude}/${selected.data.longitude}`"
        target="_blank"
        rel="noopener noreferrer"
        >Periksa pin lokasi</a
      ><a
        v-if="safeUrl(selected.data.official_url)"
        :href="safeUrl(selected.data.official_url)"
        target="_blank"
        rel="noopener noreferrer"
        >Situs / akun resmi</a
      >
    </div>
    <p v-if="loadingPhotos" class="admin-photo-loading" role="status">
      Memuat foto dan memeriksa kandidat duplikat…
    </p>
    <div class="proposal-photos">
      <figure v-for="(url, i) in photos" :key="url">
        <img loading="lazy" :src="url" :alt="i ? 'Foto area kedai' : 'Foto tampak depan'" />
        <figcaption>{{ i ? 'Area kedai' : 'Tampak depan' }}</figcaption>
      </figure>
    </div>
    <button
      v-if="selected.front_path"
      class="admin-inline-button"
      :disabled="busy"
      @click="$emit('reload')"
    >
      Muat ulang foto (tautan berlaku 10 menit)
    </button>
    <h3>Kandidat yang mungkin sama</h3>
    <p v-if="!similar.length">
      Tidak ada kandidat dari pencarian otomatis. Tetap periksa katalog dan profil sumber.
    </p>
    <ul>
      <li v-for="c in similar" :key="c.id">
        <RouterLink :to="`/cafes/${c.slug}`" target="_blank"
          >{{ c.name }} · {{ c.district }}</RouterLink
        >
        <p>{{ c.address }}</p>
      </li>
    </ul>
    <fieldset v-if="selected.status === 'pending'" :disabled="busy" class="admin-review-checks">
      <legend>Checklist sebelum dipublikasikan</legend>
      <label
        >Slug kedai<input
          v-model="slug"
          minlength="3"
          maxlength="180"
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
      /></label>
      <label class="checkbox-label"
        ><input v-model="checkedLocation" type="checkbox" /> Saya memeriksa kedai sudah buka, cabang
        benar, serta alamat dan pin berada di DIY.</label
      >
      <label class="checkbox-label"
        ><input v-model="checkedPhotos" type="checkbox" /> Kedua foto cocok dengan kedai;
        persetujuan hak foto sudah ditinjau.</label
      >
      <label class="checkbox-label"
        ><input v-model="checkedDuplicate" type="checkbox" /> Saya memeriksa kandidat duplikat dan
        katalog.</label
      >
      <button
        class="admin-primary-link"
        :disabled="
          busy ||
          photos.length !== 2 ||
          !checkedLocation ||
          !checkedPhotos ||
          !checkedDuplicate ||
          selected.data.operating_status !== 'open'
        "
        @click="$emit('review', 'approve')"
      >
        Setujui & publikasikan
      </button>
      <label
        >Alasan / instruksi perbaikan<textarea
          v-model.trim="feedback"
          maxlength="2000"
          placeholder="Minimal 10 karakter untuk penolakan atau permintaan perbaikan"
        />
      </label>
      <div class="review-links">
        <button
          class="admin-secondary-button"
          :disabled="busy"
          @click="$emit('review', 'request_changes')"
        >
          Minta perbaikan</button
        ><button class="admin-secondary-button" :disabled="busy" @click="$emit('review', 'reject')">
          Tolak usulan
        </button>
      </div>
    </fieldset>
    <p v-else>{{ selected.feedback }}</p>
  </article>
</template>
