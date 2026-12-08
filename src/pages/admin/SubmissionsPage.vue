<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  proposals,
  proposalPhotos,
  reviewProposal,
  duplicates,
} from '../../services/submission.service'
import {
  statusLabel,
  type Proposal,
  type ProposalPage,
  type DuplicateCafe,
} from '../../types/submission.types'
import { safeUrl } from '../../utils/validators'
import { errorMessage } from '../../utils/formatters'
import Notice from '../../components/common/Notice.vue'
import Pagination from '../../components/common/Pagination.vue'
const data = ref<ProposalPage>({ items: [], total: 0 }),
  page = ref(1),
  status = ref('pending')
const selected = ref<Proposal>(),
  photos = ref<string[]>([]),
  similar = ref<DuplicateCafe[]>([])
const busy = ref(false),
  error = ref(''),
  message = ref(''),
  feedback = ref(''),
  slug = ref('')
const checkedLocation = ref(false),
  checkedPhotos = ref(false),
  checkedDuplicate = ref(false)
let selectionVersion = 0
async function load(next = page.value) {
  page.value = next
  error.value = ''
  try {
    data.value = await proposals(page.value, true, status.value)
  } catch (e) {
    error.value = errorMessage(e)
  }
}
onMounted(() => load())
async function select(s: Proposal) {
  const version = ++selectionVersion
  selected.value = s
  photos.value = []
  similar.value = []
  feedback.value = ''
  error.value = ''
  checkedLocation.value = false
  checkedPhotos.value = false
  checkedDuplicate.value = false
  slug.value = `${s.data.name} ${s.data.branch}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  try {
    const [urls, candidates] = await Promise.all([
      proposalPhotos(s.front_path, s.interior_path),
      duplicates(s.data),
    ])
    if (version !== selectionVersion) return
    photos.value = urls
    similar.value = candidates
  } catch (e) {
    if (version === selectionVersion) error.value = errorMessage(e)
  }
}
async function review(action: string) {
  if (!selected.value || busy.value) return
  if (
    action === 'approve' &&
    !(checkedLocation.value && checkedPhotos.value && checkedDuplicate.value)
  )
    return
  if (action !== 'approve' && feedback.value.trim().length < 10) {
    error.value = 'Berikan alasan minimal 10 karakter.'
    return
  }
  busy.value = true
  error.value = ''
  try {
    await reviewProposal(selected.value.id, action, feedback.value, slug.value)
    message.value =
      action === 'approve'
        ? 'Kedai dipublikasikan dan mulai dari 1.400 Points.'
        : 'Keputusan tersimpan dan dapat dilihat pengusul.'
    selected.value = undefined
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="submission-page">
    <div class="eyebrow">KURASI KOMUNITAS</div>
    <h1>Review <em>usulan kedai.</em></h1>
    <p>
      Periksa kecocokan cabang, alamat, pin DIY, dan foto sebelum menyetujui. Klaim pengguna bukan
      bukti otomatis.
    </p>
    <Notice :message="error" error />
    <p v-if="message" class="notice" role="status">{{ message }}</p>
    <label
      >Status<select v-model="status" @change="load(1)">
        <option value="">Semua status</option>
        <option v-for="(label, key) in statusLabel" :key="key" :value="key">{{ label }}</option>
      </select></label
    >
    <p v-if="!data.items.length" class="empty">Tidak ada usulan untuk status ini.</p>
    <div class="review-layout">
      <div>
        <article v-for="s in data.items" :key="s.id" class="proposal-card">
          <span class="proposal-status">{{ statusLabel[s.status] }}</span>
          <h2>{{ s.data.name }} {{ s.data.branch }}</h2>
          <p>{{ s.data.district }}, {{ s.data.regency }}</p>
          <button class="button secondary" :disabled="busy" @click="select(s)">
            Tinjau usulan
          </button>
        </article>
        <Pagination :page="page" :total="data.total" :busy="busy" @change="load" />
      </div>
      <article v-if="selected" class="submission-panel review-detail">
        <h2>{{ selected.data.name }} {{ selected.data.branch }}</h2>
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
        <div class="proposal-photos">
          <figure v-for="(url, i) in photos" :key="url">
            <img :src="url" :alt="i ? 'Foto area kedai' : 'Foto tampak depan'" />
            <figcaption>{{ i ? 'Area kedai' : 'Tampak depan' }}</figcaption>
          </figure>
        </div>
        <button
          v-if="selected.front_path"
          class="text-button"
          :disabled="busy"
          @click="select(selected)"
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
        <template v-if="selected.status === 'pending'">
          <label
            >Slug kedai<input
              v-model="slug"
              minlength="3"
              maxlength="180"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
          /></label>
          <label class="checkbox-label"
            ><input v-model="checkedLocation" type="checkbox" /> Saya memeriksa kedai sudah buka,
            cabang benar, serta alamat dan pin berada di DIY.</label
          >
          <label class="checkbox-label"
            ><input v-model="checkedPhotos" type="checkbox" /> Kedua foto cocok dengan kedai;
            persetujuan hak foto sudah ditinjau.</label
          >
          <label class="checkbox-label"
            ><input v-model="checkedDuplicate" type="checkbox" /> Saya memeriksa kandidat duplikat
            dan katalog.</label
          >
          <button
            class="button"
            :disabled="
              busy ||
              photos.length !== 2 ||
              !checkedLocation ||
              !checkedPhotos ||
              !checkedDuplicate ||
              selected.data.operating_status !== 'open'
            "
            @click="review('approve')"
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
            <button class="button secondary" :disabled="busy" @click="review('request_changes')">
              Minta perbaikan</button
            ><button class="button secondary" :disabled="busy" @click="review('reject')">
              Tolak usulan
            </button>
          </div>
        </template>
        <p v-else>{{ selected.feedback }}</p>
      </article>
    </div>
  </section>
</template>
