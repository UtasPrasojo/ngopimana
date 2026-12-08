<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { adminCafes, saveCafe, uploadImage, removeImage } from '../../services/admin.service'
import type { Cafe, CafeInput, PageResult } from '../../types/cafe.types'
import { errorMessage } from '../../utils/formatters'
import { validateImage, validateCafe } from '../../utils/validators'
import Notice from '../../components/common/Notice.vue'
import CafeImage from '../../components/common/CafeImage.vue'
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
let request = 0
async function load() {
  const id = ++request
  busy.value = true
  try {
    const result = await adminCafes(page.value, search.value, active.value)
    if (id === request) data.value = result
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    if (id === request) busy.value = false
  }
}
function searchCafes() {
  if (page.value !== 1) page.value = 1
  else void load()
}
onMounted(load)
watch([page, active], load)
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
    success.value = 'Coffee shop saved.'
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
  <div class="page-title">
    <div>
      <div class="eyebrow">KEEP THE GUIDE FRESH</div>
      <h1>Coffee <em>shops.</em></h1>
    </div>
    <button class="button" @click="edit()">Add café</button>
  </div>
  <Notice :message="error" error /><Notice :message="success" />
  <form class="filters" @submit.prevent="searchCafes">
    <input
      v-model="search"
      type="search"
      placeholder="Search cafés"
      aria-label="Search cafés"
      maxlength="150"
    /><select v-model="active" aria-label="Status">
      <option value="">All statuses</option>
      <option value="active">Active</option>
      <option value="inactive">Inactive</option></select
    ><button class="button secondary">Search</button>
  </form>
  <section v-if="editing" class="editor">
    <h2>{{ editId ? 'Edit café' : 'Create café' }}</h2>
    <form @submit.prevent="save">
      <div class="form-grid">
        <label>Name<input v-model="form.name" required maxlength="150" /></label
        ><label
          >Slug<input
            v-model="form.slug"
            required
            maxlength="180"
            pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label
        ><label>District<input v-model="form.district" maxlength="100" /></label
        ><label>Address<input v-model="form.address" maxlength="500" /></label
        ><label class="full"
          >Description<textarea
            v-model="form.description"
            maxlength="4000"
            rows="3"
          ></textarea></label
        ><label
          >Google Maps URL<input
            v-model="form.google_maps_url"
            type="url"
            placeholder="https://"
            maxlength="2048" /></label
        ><label
          >Instagram URL<input
            v-model="form.instagram_url"
            type="url"
            placeholder="https://"
            maxlength="2048" /></label
        ><label
          >Verified opening hours<input
            v-model="form.opening_hours"
            maxlength="500"
            placeholder="Leave blank unless verified" /></label
        ><label
          >Photo · JPEG, PNG, WebP · 2 MB<input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="selectFile"
        /></label>
      </div>
      <label class="check-label"
        ><input v-model="form.is_active" type="checkbox" /> Active and visible to the public</label
      >
      <p class="muted small">
        Only upload images you own or have permission to use. Deactivation preserves voting history.
      </p>
      <div class="inline-links">
        <button class="button" :disabled="saving">
          {{ saving ? 'Saving…' : 'Save café' }}</button><button
          type="button"
          class="button secondary"
          :disabled="saving"
          @click="editing = false"
        >
          Cancel
        </button>
      </div>
    </form>
  </section>
  <div v-if="busy" class="skeleton listing-skeleton"></div>
  <div v-else-if="data.items.length" class="table-scroll">
    <table>
      <thead>
        <tr>
          <th>Café</th>
          <th>District</th>
          <th>Status</th>
          <th>Matches</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in data.items" :key="c.id">
          <td>
            <div class="table-cafe">
              <CafeImage :path="c.image_path" :alt="c.name" /><strong>{{ c.name }}</strong>
            </div>
          </td>
          <td>{{ c.district }}</td>
          <td>{{ c.is_active ? 'Active' : 'Inactive' }}</td>
          <td>{{ c.total_matches }}</td>
          <td>
            <div class="inline-links">
              <button class="text-button" @click="edit(c)">Edit</button
              ><RouterLink v-if="c.is_active" :to="`/cafes/${c.slug}`">Preview</RouterLink>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div v-else class="empty">No coffee shops found.</div>
  <Pagination :page="page" :total="data.total" :busy="busy" @change="page = $event" />
</template>
