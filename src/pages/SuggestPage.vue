<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useVerifiedAccount } from '../composables/useVerifiedAccount'
import {
  emptySubmission,
  validateSubmission,
  regions,
} from '../../supabase/functions/_shared/submission-validation'
import {
  proposals,
  submitProposal,
  duplicates,
  submissionReady,
  proposalPhotos,
} from '../services/submission.service'
import {
  statusLabel,
  type Proposal,
  type ProposalPage,
  type DuplicateCafe,
} from '../types/submission.types'
import { demoMode, captchaRequired } from '../lib/supabase'
import { validateImage } from '../utils/validators'
import { errorMessage } from '../utils/formatters'
import LocationPicker from '../components/submissions/LocationPicker.vue'
import CaptchaGate from '../components/common/CaptchaGate.vue'
import Notice from '../components/common/Notice.vue'
import Pagination from '../components/common/Pagination.vue'
const { verified, loading } = useVerifiedAccount()
const form = ref(emptySubmission()),
  list = ref<ProposalPage>({ items: [], total: 0 }),
  page = ref(1)
const front = ref<File>(),
  interior = ref<File>(),
  revision = ref<string>(),
  formKey = ref(0)
const request = ref(crypto.randomUUID()),
  token = ref(''),
  error = ref(''),
  message = ref(''),
  busy = ref(false),
  serverReady = ref(false)
const matches = ref<DuplicateCafe[]>([]),
  checking = ref(false),
  photos = ref<Record<string, string[]>>({})
const captcha = ref<InstanceType<typeof CaptchaGate>>()
const districts = computed(() => (regions as Record<string, string[]>)[form.value.regency] ?? [])
const canSubmit = computed(
  () => verified.value && serverReady.value && captchaRequired && !!token.value && !busy.value,
)
watch(
  form,
  () => {
    request.value = crypto.randomUUID()
    matches.value = []
  },
  { deep: true },
)
watch(
  () => form.value.regency,
  () => {
    if (!districts.value.includes(form.value.district)) form.value.district = ''
  },
)
async function load() {
  if (!verified.value) return
  try {
    list.value = await proposals(page.value)
  } catch (e) {
    error.value = errorMessage(e)
  }
}
watch([verified, page], load)
onMounted(async () => {
  try {
    serverReady.value = await submissionReady()
  } catch (e) {
    error.value = errorMessage(e)
  }
})
function fileChange(event: Event, kind: 'front' | 'interior') {
  error.value = ''
  const file = (event.target as HTMLInputElement).files?.[0]
  const target = kind === 'front' ? front : interior
  target.value = undefined
  if (!file) return
  try {
    validateImage(file)
    target.value = file
    request.value = crypto.randomUUID()
  } catch (e) {
    error.value = errorMessage(e)
    ;(event.target as HTMLInputElement).value = ''
  }
}
async function checkDuplicates() {
  checking.value = true
  error.value = ''
  try {
    matches.value = await duplicates(form.value)
    message.value = matches.value.length
      ? 'Periksa kandidat yang mirip sebelum mengirim.'
      : 'Belum ditemukan kandidat serupa. Server tetap memeriksa identitas tempat saat dikirim.'
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    checking.value = false
  }
}
function edit(proposal: Proposal) {
  form.value = { ...proposal.data }
  revision.value = proposal.id
  front.value = undefined
  interior.value = undefined
  formKey.value++
  message.value = `Perbaiki sesuai catatan: ${proposal.feedback}. Unggah kembali dua foto.`
  document.getElementById('proposal-form')?.scrollIntoView({ behavior: 'auto' })
}
async function showPhotos(proposal: Proposal) {
  try {
    photos.value[proposal.id] = await proposalPhotos(proposal.front_path, proposal.interior_path)
  } catch (e) {
    error.value = errorMessage(e)
  }
}
async function submit() {
  if (!canSubmit.value) return
  error.value = ''
  message.value = ''
  const issues = validateSubmission(form.value)
  if (!front.value || !interior.value) issues.push('Unggah dua foto berbeda.')
  if (issues.length) {
    error.value = issues.join(' ')
    return
  }
  busy.value = true
  try {
    await submitProposal(
      form.value,
      front.value!,
      interior.value!,
      token.value,
      request.value,
      revision.value,
    )
    message.value = 'Usulan terkirim. Kedai belum masuk voting sampai admin menyetujuinya.'
    form.value = emptySubmission()
    front.value = undefined
    interior.value = undefined
    revision.value = undefined
    formKey.value++
    page.value = 1
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
    captcha.value?.reset()
  }
}
</script>
<template>
  <section class="page submission-page suggest-page">
    <div class="eyebrow">KEDAI FAVORITMU BELUM ADA?</div>
    <h1>Kenalkan <em>jodoh kopimu.</em></h1>
    <p class="hero-copy">
      Usulkan kedai sungguhan di DIY. Kami periksa lokasi, cabang, dan foto sebelum memasukkannya ke
      voting.
    </p>
    <div class="submission-rules">
      <span>Email terverifikasi</span><span>2 foto berbeda</span><span>Ditinjau admin</span>
    </div>
    <Notice :message="error" error />
    <p v-if="message" class="notice" role="status">{{ message }}</p>
    <p v-if="loading">Memeriksa akun…</p>
    <div v-else-if="!verified" class="submission-panel">
      <h2>Masuk dulu untuk mengusulkan.</h2>
      <p>
        Gunakan email milik Anda. Usulan dan catatan review hanya terlihat oleh Anda serta admin.
      </p>
      <RouterLink to="/account?next=suggest" class="button">Masuk / daftar lewat email</RouterLink>
      <p v-if="demoMode" class="muted">Mode coba tidak mengirim usulan.</p>
    </div>
    <template v-else>
      <Notice
        v-if="!serverReady || !captchaRequired"
        message="Pengajuan belum dibuka: konfigurasi CAPTCHA diperlukan. Anda tetap bisa melihat status usulan yang sudah dikirim."
      />
      <form id="proposal-form" :key="formKey" class="submission-panel" @submit.prevent="submit">
        <fieldset :disabled="busy">
          <legend>{{ revision ? 'Perbaiki usulan' : 'Identitas kedai' }}</legend>
          <div class="submission-fields">
            <label
              >Nama kedai *<input v-model.trim="form.name" required minlength="3" maxlength="100"
            /></label>
            <label
              >Cabang<input
                v-model.trim="form.branch"
                :required="form.has_branches"
                :minlength="form.has_branches ? 2 : 0"
                maxlength="100"
                placeholder="Contoh: Kotabaru"
            /></label>
          </div>
          <label class="checkbox-label"
            ><input v-model="form.has_branches" type="checkbox" /> Kedai ini memiliki beberapa
            cabang</label
          >
          <label
            >Tautan tempat Google Maps *<input
              v-model.trim="form.maps_url"
              type="url"
              required
              maxlength="4000"
              placeholder="Salin tautan Bagikan dari profil tempat"
          /></label>
          <label
            >Alamat lengkap *<textarea
              v-model.trim="form.address"
              required
              minlength="15"
              maxlength="500"
              placeholder="Jalan, nomor jika ada, RT/RW atau patokan"
            />
          </label>
          <div class="submission-fields">
            <label
              >Kabupaten/kota *<select v-model="form.regency" required>
                <option value="" disabled>Pilih wilayah</option>
                <option v-for="r in Object.keys(regions)" :key="r">{{ r }}</option>
              </select></label
            >
            <label
              >Kecamatan *<select v-model="form.district" required>
                <option value="" disabled>Pilih kecamatan</option>
                <option v-for="d in districts" :key="d">{{ d }}</option>
              </select></label
            >
            <label
              >Kelurahan/desa *<input
                v-model.trim="form.village"
                required
                minlength="2"
                maxlength="100"
            /></label>
          </div>
          <h3>Pin lokasi kedai *</h3>
          <LocationPicker v-model:latitude="form.latitude" v-model:longitude="form.longitude" />
          <p class="muted small">
            Batas koordinat adalah penyaring awal. Admin memeriksa kesesuaian alamat dan batas
            administratif DIY.
          </p>
          <button
            type="button"
            class="button secondary"
            :disabled="checking || form.name.length < 3 || !form.district"
            @click="checkDuplicates"
          >
            {{ checking ? 'Memeriksa…' : 'Cek kedai yang mungkin sama' }}
          </button>
          <ul v-if="matches.length" class="duplicate-list">
            <li v-for="c in matches" :key="c.id">
              <RouterLink :to="`/cafes/${c.slug}`" target="_blank"
                >{{ c.name }} · {{ c.district }}</RouterLink
              >
              <p>{{ c.address }}</p>
            </li>
          </ul>
          <label
            >Deskripsi kedai *<textarea
              v-model.trim="form.description"
              required
              minlength="50"
              maxlength="500"
              placeholder="Ceritakan suasana dan fasilitas yang benar-benar tersedia, tanpa klaim berlebihan."
            /><small>{{ form.description.length }}/500 · minimal 50 karakter</small></label
          >
          <label
            >Instagram atau situs resmi<input
              v-model.trim="form.official_url"
              type="url"
              maxlength="500"
              placeholder="https://… (opsional)"
          /></label>
          <div class="submission-fields">
            <label
              >Status operasional *<select v-model="form.operating_status" required>
                <option value="" disabled>Pilih status</option>
                <option value="open">Sudah buka</option>
                <option value="not_open">Belum buka</option>
                <option value="unsure">Tidak yakin</option>
              </select></label
            >
            <label
              >Hubungan Anda dengan kedai *<select v-model="form.relationship" required>
                <option value="" disabled>Pilih hubungan</option>
                <option value="visitor">Pengunjung</option>
                <option value="owner">Pemilik</option>
                <option value="staff">Staf</option>
              </select></label
            >
          </div>
          <label
            >Catatan verifikasi<textarea
              v-model.trim="form.notes"
              maxlength="1000"
              placeholder="Misalnya tanggal terakhir berkunjung (opsional)"
            />
          </label>
          <h3>Dua foto kedai *</h3>
          <p>
            JPEG, PNG, atau WebP, maksimal 2 MB per foto, minimal 400 × 300 px dan maksimal 8
            megapiksel. Foto depan harus menunjukkan papan nama atau ciri bangunan. Hindari wajah
            pengunjung yang menjadi fokus foto.
          </p>
          <div class="submission-fields">
            <label
              >Foto tampak depan *<input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                @change="fileChange($event, 'front')" /></label
            ><label
              >Foto area kedai *<input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                @change="fileChange($event, 'interior')"
            /></label>
          </div>
          <label class="checkbox-label"
            ><input v-model="form.accuracy_consent" type="checkbox" required /> Nama, cabang,
            alamat, dan pin yang saya kirim sesuai kedai sebenarnya.</label
          >
          <label class="checkbox-label"
            ><input v-model="form.photo_consent" type="checkbox" required /> Saya memiliki hak atau
            izin penggunaan kedua foto, termasuk publikasinya di Ngopi Mana.</label
          >
          <label class="checkbox-label"
            ><input v-model="form.review_consent" type="checkbox" required /> Saya memahami usulan
            ditinjau sebelum ditampilkan dan dapat ditolak.</label
          >
          <CaptchaGate ref="captcha" @verified="token = $event" />
          <p class="muted small">
            Maksimal 2 percobaan pengajuan/perbaikan per hari UTC dan 5 usulan menunggu. Unggahan
            yang gagal setelah reservasi juga memakai kuota; retry tanpa perubahan memakai request
            yang sama.
          </p>
          <button class="button" :disabled="!canSubmit">
            {{ busy ? 'Memvalidasi dan mengirim…' : 'Kirim usulan kedai' }}
          </button>
        </fieldset>
      </form>
      <section class="submission-panel">
        <h2>Usulan saya</h2>
        <button class="text-button" @click="load">Perbarui status</button>
        <p v-if="!list.items.length">Belum ada usulan. Kedai yang dikirim akan muncul di sini.</p>
        <article v-for="s in list.items" :key="s.id" class="proposal-card">
          <span class="proposal-status">{{ statusLabel[s.status] }}</span>
          <h3>{{ s.data.name }} {{ s.data.branch }}</h3>
          <p>{{ s.data.district }}, {{ s.data.regency }}</p>
          <p v-if="s.feedback">Catatan admin: {{ s.feedback }}</p>
          <button v-if="s.status === 'changes_requested'" class="button secondary" @click="edit(s)">
            Perbaiki usulan
          </button>
          <button v-if="s.front_path" class="text-button" @click="showPhotos(s)">
            Lihat foto kiriman
          </button>
          <div v-if="photos[s.id]" class="proposal-photos">
            <img
              v-for="(url, i) in photos[s.id]"
              :key="url"
              :src="url"
              :alt="i ? 'Foto area kedai' : 'Foto tampak depan'"
            />
          </div>
        </article>
        <Pagination :page="page" :total="list.total" @change="page = $event" />
      </section>
    </template>
  </section>
</template>
