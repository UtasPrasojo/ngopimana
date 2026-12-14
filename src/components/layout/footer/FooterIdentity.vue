<script setup lang="ts">
import { Heart } from 'lucide-vue-next'
</script>
<template>
  <div class="footer-identity">
    <RouterLink to="/" class="logo">ngopi <span class="brand-word">mana.</span></RouterLink>
    <nav class="footer-navigation" aria-label="Navigasi footer">
      <RouterLink to="/explore">Jelajah kedai</RouterLink>
      <RouterLink to="/leaderboard">Paling disukai</RouterLink>
      <RouterLink to="/account">Akun saya</RouterLink>
      <RouterLink to="/about">Tentang & privasi</RouterLink>
    </nav>
    <p class="footer-signoff">
      <Heart :size="16" aria-hidden="true" /> Dibuat untuk Jogja. Dipertemukan oleh selera.
    </p>
    <small>© {{ new Date().getFullYear() }} Ngopi Mana</small>
  </div>
</template>
