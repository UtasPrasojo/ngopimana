<script setup lang="ts">
import { useRouter } from 'vue-router'
import { logout } from '../services/auth.service'
import { ref } from 'vue'
import { errorMessage } from '../utils/formatters'
const router = useRouter()
const error = ref('')
async function signout() {
  try {
    await logout()
    await router.push('/admin/login')
  } catch (e) {
    error.value = errorMessage(e)
  }
}
</script>
<template>
  <header class="site-header admin-header">
    <RouterLink class="logo" to="/">ngopi mana<span>.</span></RouterLink>
    <nav aria-label="Administration">
      <RouterLink to="/admin">Overview</RouterLink
      ><RouterLink to="/admin/cafes">Coffee shops</RouterLink
      ><RouterLink to="/admin/submissions">Usulan kedai</RouterLink
      ><button class="text-button" @click="signout">Sign out</button>
    </nav>
  </header>
  <p v-if="error" role="alert">{{ error }}</p>
  <main id="main" class="page"><RouterView /></main>
</template>
