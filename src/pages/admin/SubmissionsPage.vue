<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import {
  proposals,
  proposalPhotos,
  reviewProposal,
  duplicates,
} from '../../services/submission.service'
import { type Proposal, type ProposalPage, type DuplicateCafe } from '../../types/submission.types'
import { statusLabel } from '../../types/submission.types'
import { Inbox, ShieldCheck, RefreshCw } from 'lucide-vue-next'
import AdminPageHeading from '../../components/admin/common/AdminPageHeading.vue'
import ProposalQueue from '../../components/admin/submissions/ProposalQueue.vue'
import ProposalReview from '../../components/admin/submissions/ProposalReview.vue'
import { errorMessage } from '../../utils/formatters'
import Notice from '../../components/common/Notice.vue'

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
const loading = ref(false),
  loadingPhotos = ref(false)
const reviewPanel = ref<InstanceType<typeof ProposalReview>>()
let selectionVersion = 0,
  listVersion = 0
function closeReview() {
  selectionVersion++
  selected.value = undefined
  loadingPhotos.value = false
}
function changeStatus() {
  closeReview()
  void load(1)
}
async function load(next = page.value) {
  page.value = next
  const version = ++listVersion
  loading.value = true
  error.value = ''
  try {
    const result = await proposals(page.value, true, status.value)
    if (version === listVersion) data.value = result
  } catch (e) {
    if (version === listVersion) error.value = errorMessage(e)
  } finally {
    if (version === listVersion) loading.value = false
  }
}
onMounted(() => load())
async function select(s: Proposal) {
  const version = ++selectionVersion
  selected.value = s
  loadingPhotos.value = true
  void nextTick(() => reviewPanel.value?.focus())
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
  } finally {
    if (version === selectionVersion) loadingPhotos.value = false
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
  <section class="admin-management admin-submissions-page">
    <AdminPageHeading
      eyebrow="KURASI KOMUNITAS"
      title="Dari teman"
      accent="ngopi."
      description="Periksa usulan komunitas sebelum kedai masuk ke pilihan publik."
      ><button class="admin-secondary-button" :disabled="loading || busy" @click="load()">
        <RefreshCw :size="15" />Perbarui
      </button></AdminPageHeading
    >
    <Notice :message="error" error /><Notice :message="message" />
    <div class="admin-management-note">
      <ShieldCheck :size="19" />
      <p>
        Kenali kedainya sebelum memberi lampu hijau.<span>
          Periksa cabang, alamat, pin DIY, foto, dan duplikat.</span
        >
      </p>
    </div>
    <div class="admin-list-toolbar">
      <span class="admin-filter-caption"><Inbox :size="17" />Antrean usulan</span
      ><label class="admin-status-filter"
        ><span class="sr-only">Status usulan</span
        ><select v-model="status" :disabled="busy" @change="changeStatus">
          <option value="">Semua status</option>
          <option v-for="(label, key) in statusLabel" :key="key" :value="key">{{ label }}</option>
        </select></label
      >
    </div>
    <div class="admin-review-layout">
      <ProposalQueue
        :items="data.items"
        :total="data.total"
        :page="page"
        :selected-id="selected?.id"
        :loading="loading"
        :busy="busy"
        @select="select"
        @page="load"
      />
      <ProposalReview
        v-if="selected"
        ref="reviewPanel"
        v-model:feedback="feedback"
        v-model:slug="slug"
        v-model:checked-location="checkedLocation"
        v-model:checked-photos="checkedPhotos"
        v-model:checked-duplicate="checkedDuplicate"
        :selected="selected"
        :photos="photos"
        :similar="similar"
        :busy="busy"
        :loading-photos="loadingPhotos"
        @close="closeReview"
        @reload="select(selected)"
        @review="review"
      />
      <aside v-else class="admin-panel admin-review-welcome">
        <span class="admin-list-tag">Satu per satu, biar teliti.</span
        ><img
          src="/montsky/think.png"
          width="150"
          height="190"
          alt="MontSky siap membantu meninjau kedai"
        />
        <h2>Kenalan dengan calon kedai baru.</h2>
        <p>
          Pilih usulan di antrean untuk melihat detail dan bukti foto. Keputusanmu akan diterima
          oleh pengusul.
        </p>
        <ol>
          <li>Pastikan lokasi dan cabangnya benar.</li>
          <li>Cocokkan kedua foto dengan kedai.</li>
          <li>Periksa duplikat sebelum menyetujui.</li>
        </ol>
      </aside>
    </div>
  </section>
</template>
