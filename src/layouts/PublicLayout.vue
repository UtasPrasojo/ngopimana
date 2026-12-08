<script setup lang="ts">
import { Heart, MapPin, Coffee, Trophy, Compass } from 'lucide-vue-next'
import { demoMode } from '../lib/supabase'
</script>
<template>
  <a class="skip-link" href="#main">Langsung ke konten</a>
  <header class="site-header">
    <RouterLink to="/" class="logo" aria-label="Ngopi Mana beranda"
      ><span class="brand-icon"><Coffee :size="25" /><Heart :size="11" class="brand-heart" /></span
      >ngopi <span class="brand-word">mana<span class="brand-dot">.</span></span></RouterLink
    >
    <nav aria-label="Navigasi utama">
      <RouterLink to="/"><Heart :size="15" /> Cari chemistry</RouterLink
      ><RouterLink to="/leaderboard"><Trophy :size="15" />Paling disukai</RouterLink
      ><RouterLink to="/explore"><Compass :size="15" />Jelajah kedai</RouterLink>
    </nav>
    <span class="location"><MapPin :size="15" /> Yogyakarta</span>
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
  <footer class="site-footer">
    <RouterLink to="/" class="logo">ngopi <span class="brand-word">mana.</span></RouterLink
    ><span>Kopi boleh pahit. Cari tempatnya jangan rumit.</span>
    <div>
      <RouterLink to="/suggest">Usulkan kedai</RouterLink
      ><RouterLink to="/account">Akun saya</RouterLink
      ><RouterLink to="/about">Tentang & privasi</RouterLink
      ><RouterLink to="/admin/login">Admin</RouterLink>
    </div>
    <small>Dibuat untuk Jogja. Dipertemukan oleh selera.</small
    ><Heart class="footer-heart" :size="18" />
  </footer>
</template>
