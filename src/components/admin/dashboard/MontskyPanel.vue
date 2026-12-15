<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
</script>
<template>
  <aside class="admin-panel admin-montsky">
    <span class="admin-montsky-label">Catatan MontSky</span>
    <h2>Kedai baru,<br />cerita baru.</h2>
    <p>Bantu kedai lokal ketemu teman ngopinya. Cek usulan dari komunitas.</p>
    <RouterLink to="/admin/submissions">Tinjau usulan <ArrowUpRight :size="16" /></RouterLink>
    <img
      src="/montsky/think.png"
      alt="MontSky sedang memikirkan kedai berikutnya"
      width="160"
      height="190"
    />
  </aside>
</template>
