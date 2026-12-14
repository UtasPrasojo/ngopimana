<script setup lang="ts">
import { Heart, MapPin, Coffee, Trophy, Compass, Plus, UserRound } from 'lucide-vue-next'
import PublicFooter from '../components/layout/footer/PublicFooter.vue'
import { useVerifiedAccount } from '../composables/useVerifiedAccount'
import { demoMode } from '../lib/supabase'
const { verified } = useVerifiedAccount()
</script>
<template>
  <a class="skip-link" href="#main">Langsung ke konten</a>
  <header class="site-header">
    <RouterLink to="/" class="logo" aria-label="Ngopi Mana beranda"
      ><span class="brand-icon"><Coffee :size="25" /><Heart :size="11" class="brand-heart" /></span
      >ngopi <span class="brand-word">mana<span class="brand-dot">.</span></span></RouterLink
    >
    <RouterLink to="/" class="mobile-montsky-brand" aria-label="Ngopi Mana beranda"
      ><img src="/montsky/wave.png" alt="" width="40" height="48" /><span
        >Temukan jodoh ngopi<small>bareng MontSky</small></span
      ></RouterLink
    >
    <nav class="public-navigation" aria-label="Navigasi utama">
      <RouterLink to="/" class="dock-home" aria-label="Cari chemistry"
        ><Heart :size="20" /><span class="desktop-nav-label">Cari chemistry</span
        ><span class="mobile-nav-label">Beranda</span></RouterLink
      >
      <RouterLink to="/leaderboard" class="dock-ranking" aria-label="Paling disukai"
        ><Trophy :size="20" /><span class="desktop-nav-label">Paling disukai</span
        ><span class="mobile-nav-label">Favorit</span></RouterLink
      >
      <RouterLink to="/suggest" class="dock-add" aria-label="Usulkan kedai"
        ><Plus :size="30" /><span class="sr-only">Usulkan kedai</span></RouterLink
      >
      <RouterLink to="/explore" class="dock-explore" aria-label="Jelajah kedai"
        ><Compass :size="20" /><span class="desktop-nav-label">Jelajah kedai</span
        ><span class="mobile-nav-label">Jelajah</span></RouterLink
      >
      <RouterLink to="/account" class="dock-account" aria-label="Akun saya"
        ><UserRound :size="20" /><span>Akun</span></RouterLink
      >
    </nav>
    <RouterLink to="/account" class="header-suggest">{{
      verified ? 'Akun saya' : 'Masuk'
    }}</RouterLink><span class="location"><MapPin :size="15" /> Yogyakarta</span>
  </header>
  <div v-if="demoMode" class="demo-banner">
    MODE COBA <span>Pilihanmu belum masuk peringkat komunitas.</span
    ><RouterLink to="/about#mode-coba">Kenapa mode coba?</RouterLink>
  </div>
  <main id="main" tabindex="-1">
    <RouterView v-slot="{ Component, route }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </main>
  <PublicFooter />
</template>
