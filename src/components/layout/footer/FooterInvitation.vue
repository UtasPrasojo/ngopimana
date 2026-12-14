<script setup lang="ts">
import { Coffee } from 'lucide-vue-next'
import ScrollEntrance from '../../motion/ScrollEntrance.vue'
</script>
<template>
  <ScrollEntrance
    ><section class="footer-invitation" aria-labelledby="footer-title">
      <h2 id="footer-title">
        Tempat ngopi favoritmu,<br class="footer-mobile-break" />
        sudah ada di sini?
      </h2>
      <div class="footer-cta-panel">
        <p>
          Kopi boleh pahit. Cari tempatnya jangan rumit.<br />Kenalkan kedai andalanmu ke teman
          ngopi lainnya.
        </p>
        <RouterLink to="/suggest" class="button footer-cta"
          >Usulkan kedai <Coffee :size="20" aria-hidden="true"
        /></RouterLink>
      </div></section
  ></ScrollEntrance>
</template>
