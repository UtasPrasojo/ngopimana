<script setup lang="ts">
import { ref, watch, onMounted, nextTick } from 'vue'
import { adminCafes, saveCafe, uploadImage, removeImage } from '../../services/admin.service'
import type { Cafe, CafeInput, PageResult } from '../../types/cafe.types'
import { errorMessage } from '../../utils/formatters'
import { validateImage, validateCafe } from '../../utils/validators'
import Notice from '../../components/common/Notice.vue'
import { Plus, Search, ShieldCheck } from 'lucide-vue-next'
import AdminPageHeading from '../../components/admin/common/AdminPageHeading.vue'
import CafeEditor from '../../components/admin/cafes/CafeEditor.vue'
import CafeTable from '../../components/admin/cafes/CafeTable.vue'
import Pagination from '../../components/common/Pagination.vue'
const data = ref<PageResult>({ items: [], total: 0 }),
  page = ref(1),
  search = ref(''),
  active = ref(''),
  error = ref(''),
  success = ref(''),
  busy = ref(false),
  saving = ref(false),
  editing = ref(false),
  editId = ref<string>(),
  file = ref<File | null>(null)
const blank = (): CafeInput => ({
  name: '',
  slug: '',
  description: '',
  address: '',
  district: '',
  image_path: null,
  google_maps_url: '',
  instagram_url: '',
  opening_hours: '',
  is_active: true,
})
const form = ref<CafeInput>(blank())
const editor = ref<InstanceType<typeof CafeEditor>>()
let request = 0
async function load() {
  const id = ++request
  busy.value = true
  error.value = ''
  try {
    const result = await adminCafes(page.value, search.value, active.value)
    if (id === request) data.value = result
  } catch (e) {
    if (id === request) error.value = errorMessage(e)
  } finally {
    if (id === request) busy.value = false
  }
}
function searchCafes() {
  if (page.value !== 1) page.value = 1
  else void load()
}
onMounted(load)
watch(page, load)
watch(active, () => {
  if (page.value !== 1) page.value = 1
  else void load()
})
function edit(c?: Cafe) {
  editId.value = c?.id
  form.value = c
    ? {
        name: c.name,
        slug: c.slug,
        description: c.description,
        address: c.address,
        district: c.district,
        image_path: c.image_path,
        google_maps_url: c.google_maps_url,
        instagram_url: c.instagram_url,
        opening_hours: c.opening_hours,
        is_active: c.is_active,
      }
    : blank()
  file.value = null
  error.value = ''
  success.value = ''
  editing.value = true
  void nextTick(() => editor.value?.focus())
}
function selectFile(event: Event) {
  const selected = (event.target as HTMLInputElement).files?.[0]
  if (!selected) return
  try {
    validateImage(selected)
    file.value = selected
    error.value = ''
  } catch (e) {
    error.value = errorMessage(e)
    file.value = null
    ;(event.target as HTMLInputElement).value = ''
  }
}
async function save() {
  if (saving.value) return
  const errors = validateCafe(form.value)
  if (errors.length) {
    error.value = errors.join(' ')
    return
  }
  saving.value = true
  error.value = ''
  success.value = ''
  let uploaded: string | undefined
  const old = form.value.image_path
  try {
    if (file.value) uploaded = await uploadImage(file.value)
    await saveCafe({ ...form.value, image_path: uploaded ?? old }, editId.value)
    editing.value = false
    success.value = 'Kedai berhasil disimpan.'
    if (uploaded && old)
      try {
        await removeImage(old)
      } catch {
        success.value += ' Previous image could not be removed; include it in the orphan cleanup.'
      }
    await load()
  } catch (e) {
    error.value = errorMessage(e)
    if (uploaded)
      error.value +=
        ' The upload was retained because the save outcome may be uncertain. Check the listing before retrying; orphan cleanup can remove unused files safely.'
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <section class="admin-management admin-cafes-page">
    <AdminPageHeading
      eyebrow="KOLEKSI NGOPI MANA"
      title="Rawat koleksi"
      accent="kedai."
      description="Kelola informasi, foto, dan visibilitas kedai dalam satu tempat."
      ><button class="admin-primary-link" :disabled="saving" @click="edit()">
        <Plus :size="17" />Tambah kedai
      </button></AdminPageHeading
    >
    <Notice :message="error" error /><Notice :message="success" />
    <div class="admin-management-note">
      <ShieldCheck :size="19" />
      <p>
        Informasi yang akurat bikin pilihan lebih mudah.<span>
          Nonaktifkan kedai yang tutup tanpa menghapus riwayatnya.</span
        >
      </p>
    </div>
    <form class="admin-list-toolbar" role="search" @submit.prevent="searchCafes">
      <label class="admin-search-field"
        ><span class="sr-only">Cari kedai</span><Search :size="17" /><input
          v-model="search"
          type="search"
          placeholder="Cari nama kedai…"
          maxlength="150"
      /></label>
      <label class="admin-status-filter"
        ><span class="sr-only">Status kedai</span
        ><select v-model="active">
          <option value="">Semua status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select></label
      ><button class="admin-secondary-button">Cari</button>
    </form>
    <CafeEditor
      v-if="editing"
      :key="editId || 'new'"
      ref="editor"
      v-model="form"
      :editing-existing="!!editId"
      :saving="saving"
      :file-name="file?.name"
      @save="save"
      @cancel="editing = false"
      @filechange="selectFile"
    />
    <CafeTable :cafes="data.items" :total="data.total" :busy="busy || saving" @edit="edit" />
    <Pagination :page="page" :total="data.total" :busy="busy" @change="page = $event" />
  </section>
</template>
