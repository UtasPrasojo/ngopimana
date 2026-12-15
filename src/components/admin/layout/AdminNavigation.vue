<script setup lang="ts">
import { ArrowUpRight, LogOut, Coffee, LayoutGrid, Inbox } from 'lucide-vue-next'
defineProps<{ busy: boolean }>()
defineEmits<{ signout: [] }>()
</script>
<template>
  <header class="admin-navigation">
    <RouterLink class="admin-brand" to="/" aria-label="Ngopi Mana — halaman utama">
      <span class="admin-brand-icon"><Coffee :size="20" /></span>ngopi mana<span>.</span>
    </RouterLink>
    <nav aria-label="Administration" class="admin-tabs">
      <RouterLink to="/admin" :exact-active-class="'is-current'" active-class=""
        ><LayoutGrid :size="16" /><span>Ringkasan</span></RouterLink
      >
      <RouterLink to="/admin/cafes" active-class="is-current"
        ><Coffee :size="16" /><span>Kedai</span></RouterLink
      >
      <RouterLink to="/admin/submissions" active-class="is-current"
        ><Inbox :size="16" /><span>Usulan</span></RouterLink
      >
    </nav>
    <div class="admin-navigation-actions">
      <RouterLink class="admin-site-link" to="/"
        >Lihat website <ArrowUpRight :size="15"
      /></RouterLink>
      <button
        class="admin-icon-button"
        aria-label="Keluar dari akun"
        :disabled="busy"
        @click="$emit('signout')"
      >
        <LogOut :size="18" />
      </button>
      <span class="admin-avatar" aria-label="Administrator"
        ><img src="/montsky/wave.png" alt="" width="36" height="36"
      /></span>
    </div>
  </header>
</template>
