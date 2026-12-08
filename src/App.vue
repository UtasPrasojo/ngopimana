<script setup lang="ts">
import ToastHost from './components/common/ToastHost.vue'
import { configurationError } from './lib/supabase'
</script>
<template>
  <section v-if="configurationError" class="page prose">
    <div class="logo">ngopi mana.</div>
    <h1>Let's get <em>brewing.</em></h1>
    <p role="alert">{{ configurationError }}</p>
  </section>
  <RouterView v-else /><ToastHost />
</template>
