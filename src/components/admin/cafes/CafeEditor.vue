<script setup lang="ts">
import { ref } from 'vue'
import { Coffee, X, Save, ImagePlus } from 'lucide-vue-next'
import type { CafeInput } from '../../../types/cafe.types'
import CafeImage from '../../common/CafeImage.vue'
const form = defineModel<CafeInput>({ required: true })
defineProps<{ editingExisting: boolean; saving: boolean; fileName?: string }>()
defineEmits<{ save: []; cancel: []; filechange: [event: Event] }>()
const heading = ref<HTMLElement>()
defineExpose({
  focus: () => {
    heading.value?.focus({ preventScroll: true })
    heading.value?.scrollIntoView({ block: 'start' })
  },
})
</script>
<template>
  <section class="admin-panel admin-cafe-editor" aria-labelledby="cafe-editor-title">
    <div class="admin-panel-heading">
      <div>
        <p class="admin-eyebrow">DETAIL KEDAI</p>
        <h2 id="cafe-editor-title" ref="heading" tabindex="-1">
          {{ editingExisting ? 'Edit kedai' : 'Tambah kedai baru' }}
        </h2>
      </div>
      <button
        type="button"
        class="admin-icon-button"
        aria-label="Tutup editor"
        :disabled="saving"
        @click="$emit('cancel')"
      >
        <X :size="18" />
      </button>
    </div>
    <form @submit.prevent="$emit('save')">
      <fieldset :disabled="saving">
        <div class="admin-editor-layout">
          <div class="admin-photo-field">
            <CafeImage :path="form.image_path" alt="Foto kedai saat ini" />
            <label
              ><span><ImagePlus :size="16" /> Foto kedai</span
              ><input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                @change="$emit('filechange', $event)"
            /></label>
            <p>{{ fileName || 'JPEG, PNG, atau WebP. Maksimal 2 MB.' }}</p>
            <small>Gunakan foto milik sendiri atau yang sudah mendapat izin.</small>
          </div>
          <div class="admin-form-fields">
            <label
              >Nama kedai<input
                v-model="form.name"
                required
                maxlength="150"
                placeholder="Nama sesuai identitas kedai"
            /></label>
            <label
              >Slug<input
                v-model="form.slug"
                required
                maxlength="180"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="nama-kedai"
              /><small>Alamat halaman kedai, gunakan huruf kecil dan tanda hubung.</small></label
            >
            <label
              >Kecamatan<input v-model="form.district" maxlength="100" placeholder="Contoh: Depok"
            /></label>
            <label
              >Alamat<input
                v-model="form.address"
                maxlength="500"
                placeholder="Jalan, nomor, dan wilayah"
            /></label>
            <label class="full"
              >Deskripsi<textarea
                v-model="form.description"
                maxlength="4000"
                rows="3"
                placeholder="Ceritakan suasana dan ciri khas kedai."
              />
            </label>
            <label
              >Tautan Google Maps<input
                v-model="form.google_maps_url"
                type="url"
                placeholder="https://"
                maxlength="2048"
            /></label>
            <label
              >Tautan Instagram<input
                v-model="form.instagram_url"
                type="url"
                placeholder="https://"
                maxlength="2048"
            /></label>
            <label class="full"
              >Jam buka terverifikasi<input
                v-model="form.opening_hours"
                maxlength="500"
                placeholder="Kosongkan jika belum dikonfirmasi"
            /></label>
          </div>
        </div>
        <div class="admin-editor-bottom">
          <label class="admin-check"
            ><input v-model="form.is_active" type="checkbox" /><span
              ><strong>Aktif dan tampil di publik</strong
              ><small>Menonaktifkan kedai tetap menyimpan riwayat voting.</small></span
            ></label
          >
          <div class="admin-editor-actions">
            <button type="button" class="admin-secondary-button" @click="$emit('cancel')">
              Batal</button
            ><button class="admin-primary-link">
              <Save :size="16" />{{ saving ? 'Menyimpan…' : 'Simpan kedai' }}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
    <p class="admin-form-note">
      <Coffee :size="14" /> Points dan riwayat pertandingan dikelola otomatis oleh sistem voting.
    </p>
  </section>
</template>
