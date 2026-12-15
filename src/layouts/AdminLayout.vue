<script setup lang="ts">
import '../assets/admin-workspace.css'
import '../assets/admin-management.css'
import { useRouter } from 'vue-router'
import { logout } from '../services/auth.service'
import { ref } from 'vue'
import { errorMessage } from '../utils/formatters'
import AdminNavigation from '../components/admin/layout/AdminNavigation.vue'
import Notice from '../components/common/Notice.vue'
const router = useRouter()
const error = ref(''),
  busy = ref(false)
async function signout() {
  busy.value = true
  error.value = ''
  try {
    await logout()
    await router.push('/login')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div class="admin-shell">
    <a class="admin-skip-link" href="#main">Langsung ke konten</a>
    <AdminNavigation :busy="busy" @signout="signout" />
    <Notice :message="error" error />
    <main id="main" class="admin-content"><RouterView /></main>
    <footer class="admin-workspace-footer">
      <span>Ruang kelola Ngopi Mana</span><span>Kedai lokal. Selera personal.</span>
    </footer>
  </div>
</template>
