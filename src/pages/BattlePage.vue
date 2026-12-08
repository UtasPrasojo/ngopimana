<script setup lang="ts">
import { computed, ref, onUnmounted } from 'vue'
import { Heart, Check, MapPin, Shuffle, Coffee, ExternalLink } from 'lucide-vue-next'
import { useBattle } from '../composables/useBattle'
import CafeImage from '../components/common/CafeImage.vue'
import Notice from '../components/common/Notice.vue'
import CaptchaGate from '../components/common/CaptchaGate.vue'
import { signed, rating } from '../utils/formatters'
import { safeUrl } from '../utils/validators'
import { demoMode, captchaRequired } from '../lib/supabase'
import { useNotifications } from '../stores/notifications.store'
const { match, result, busy, error, ready, store, load, vote, skip } = useBattle()
const captcha = ref<InstanceType<typeof CaptchaGate>>()
const previewPick = ref(''),
  previewCount = ref(0)
const notifications = useNotifications()
let timer: ReturnType<typeof setTimeout> | undefined
onUnmounted(() => clearTimeout(timer))
function reload() {
  if (captchaRequired && !ready.value) captcha.value?.reset()
  else void load()
}
const cafes = computed(() =>
  match.value ? [match.value.coffee_shop_a, match.value.coffee_shop_b] : [],
)
const selected = computed(() => result.value?.winner_id || previewPick.value)
const pending = computed(() => busy.value || !!result.value || !!previewPick.value)
function change(id: string) {
  return result.value?.ratings.find((r) => r.coffee_shop_id === id)
}
function choose(id: string) {
  if (pending.value) return
  if (!demoMode) {
    void vote(id)
    return
  }
  previewPick.value = id
  previewCount.value++
  notifications.show(
    'Pilihan percobaan tersimpan untuk sesi ini. Peringkat komunitas tidak berubah.',
  )
  timer = setTimeout(() => {
    previewPick.value = ''
    void load()
  }, 2200)
}
const backendMissing = computed(() =>
  /schema cache|does not exist|Could not find the function|anonymous sign-ins.*disabled/i.test(
    error.value,
  ),
)
</script>
<template>
  <section class="battle-page">
    <div v-reveal class="matchmaking-hero">
      <div class="eyebrow">JOGJA PUNYA BANYAK KEDAI. MULAI DARI DUA.</div>
      <h1>Jodoh ngopimu,<br /><em>yang mana?</em></h1>
      <p class="hero-copy">
        Dua kedai, satu pilihan hati.<br class="mobile-break" />
        Pilih yang paling bikin kamu ingin mampir.
      </p>
      <div class="hero-pills">
        <span><Coffee :size="15" /> Temukan tempatmu</span
        ><span><Heart :size="15" /> Ikuti seleramu</span>
      </div>
    </div>
    <div class="battle-meta">
      <span><MapPin :size="15" /> Pilihan kedai di Yogyakarta</span
      ><span
        ><Heart :size="15" /> {{ demoMode ? previewCount : store.sessionVotes }}
        {{ demoMode ? 'pilihan coba' : 'pilihan' }} sesi ini</span
      >
    </div>
    <CaptchaGate
      ref="captcha"
      @verified="
        (token) => {
          if (token || (!captchaRequired && !ready)) load(token)
        }
      "
    />
    <Notice
      :message="
        backendMissing
          ? 'Voting belum siap: pengaturan akun anonim atau database perlu diselesaikan. Jelajah kedai dapat dibuka setelah katalog tersedia.'
          : error
      "
      error
      ><button class="text-button" @click="reload">Coba lagi</button></Notice
    >
    <div
      v-if="busy && !match"
      class="battle-grid"
      aria-busy="true"
      aria-label="Menyiapkan dua kedai"
    >
      <div v-for="n in 2" :key="n" class="skeleton battle-skeleton"></div>
    </div>
    <div v-else-if="match" class="battle-grid" :aria-busy="busy">
      <article
        v-for="(cafe, index) in cafes"
        :key="`${match.match_id}-${cafe.id}`"
        v-reveal="index * 80"
        class="battle-card"
        :class="{ winner: selected === cafe.id, loser: selected && selected !== cafe.id }"
      >
        <div class="battle-photo">
          <CafeImage :path="cafe.image_path" :alt="cafe.name" priority />
          <span class="card-number"><MapPin :size="12" /> {{ cafe.district }}</span>
          <span
            v-if="
              cafe.image_path?.startsWith('illustrations/') || cafe.image_path?.startsWith('demo/')
            "
            class="image-disclaimer"
            >Foto kedai belum tersedia</span
          >
          <span v-if="selected === cafe.id" class="winner-badge"
            ><Heart :size="15" fill="currentColor" /> Pilihanmu!</span
          >
        </div>
        <div class="card-bottom">
          <div class="cafe-intro">
            <span class="profile-label">KENALAN DULU, YUK.</span
            ><RouterLink :to="`/cafes/${cafe.slug}`"
              ><h2>{{ cafe.name }}</h2></RouterLink
            >
            <p class="card-address">
              <MapPin :size="14" />{{ cafe.address || `${cafe.district}, Yogyakarta` }}
            </p>
          </div>
          <div class="profile-links">
            <RouterLink :to="`/cafes/${cafe.slug}`">Kenali kedainya</RouterLink
            ><a
              v-if="safeUrl(cafe.google_maps_url)"
              :href="safeUrl(cafe.google_maps_url)"
              target="_blank"
              rel="noopener noreferrer"
              >Google Maps <ExternalLink :size="13"
            /></a>
          </div>
          <button
            class="vote-button"
            :disabled="pending"
            :aria-label="`${demoMode ? 'Coba pilih' : 'Pilih'} ${cafe.name}`"
            @click="choose(cafe.id)"
          >
            <template v-if="result && change(cafe.id)"
              ><Check :size="18" />{{ rating(change(cafe.id)!.rating_after) }} Points
              <span>{{
                signed(change(cafe.id)!.rating_after - change(cafe.id)!.rating_before)
              }}</span></template
            >
            <template v-else
              ><Heart :size="18" :fill="selected === cafe.id ? 'currentColor' : 'none'" />{{
                selected === cafe.id
                  ? 'Klik, cocok!'
                  : demoMode
                    ? 'Coba pilih ini'
                    : 'Aku pilih ini'
              }}</template
            >
          </button>
        </div>
      </article>
      <div class="versus" aria-hidden="true"><Heart :size="23" /><span>ATAU</span></div>
    </div>
    <div v-else-if="ready" class="empty">
      <Coffee :size="35" />
      <h2>Jodoh kopimu sedang disiapkan.</h2>
      <p>Butuh minimal dua kedai aktif untuk mulai memilih.</p>
      <RouterLink to="/explore" class="button secondary">Jelajah kedai dulu</RouterLink>
    </div>
    <div v-if="match" class="battle-actions">
      <span>Belum kenal keduanya? Tidak harus memilih.</span
      ><button class="text-button skip-pair" :disabled="pending" @click="skip">
        <Shuffle :size="16" /> Kenalan dengan yang lain
      </button>
    </div>
    <p v-if="result || previewPick" role="status" class="result-message">
      {{
        demoMode
          ? 'Pilihan coba dicatat. Yuk, kenalan dengan pasangan kedai berikutnya.'
          : 'Pilihanmu sudah masuk. Pasangan kedai berikutnya sedang disiapkan…'
      }}
    </p>
    <section v-reveal class="discovery-strip">
      <div class="strip-icon"><Heart :size="25" /></div>
      <div>
        <h3>Siapa yang paling bikin jatuh hati?</h3>
        <p>Lihat kedai favorit pilihan komunitas Ngopi Mana.</p>
      </div>
      <RouterLink to="/leaderboard" class="strip-link">Lihat yang paling disukai</RouterLink>
    </section>
    <div class="how-it-works">
      <span><Heart :size="14" /> Yang dicari jodoh tempat ngopi, bukan orang.</span
      ><RouterLink to="/about">Gimana cara kerjanya?</RouterLink>
    </div>
  </section>
</template>
