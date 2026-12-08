<script setup lang="ts">
import { useNotifications } from '../../stores/notifications.store'
const notifications = useNotifications()
</script>
<template>
  <div class="toast-host" role="status" aria-live="polite">
    <div v-if="notifications.message" class="toast">
      <span>{{ notifications.message }}</span><button
        aria-label="Dismiss notification"
        @click="notifications.dismiss"
      >
        ×
      </button>
    </div>
  </div>
</template>
