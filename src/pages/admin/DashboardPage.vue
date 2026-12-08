<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { analytics } from '../../services/admin.service'
import type { Analytics } from '../../types/cafe.types'
import { errorMessage } from '../../utils/formatters'
import RatingChart from '../../components/common/RatingChart.vue'
import Notice from '../../components/common/Notice.vue'
const data = ref<Analytics | null>(null),
  error = ref('')
onMounted(async () => {
  try {
    data.value = await analytics()
  } catch (e) {
    error.value = errorMessage(e)
  }
})
const points = computed(
  () =>
    data.value?.activity.map((a) => ({
      x: new Date(a.day.endsWith('Z') ? a.day : a.day + 'Z').getTime(),
      y: a.votes,
    })) ?? [],
)
</script>
<template>
  <div class="eyebrow">ADMINISTRATION</div>
  <h1>The daily <em>brew.</em></h1>
  <Notice :message="error" error /><template v-if="data"
    ><div class="stats admin-stats">
      <div>
        <strong>{{ data.total_cafes }}</strong><span>Total cafés</span>
      </div>
      <div>
        <strong>{{ data.active_cafes }}</strong><span>Active cafés</span>
      </div>
      <div>
        <strong>{{ data.total_votes }}</strong><span>Total votes</span>
      </div>
      <div>
        <strong>{{ data.completed_matches }}</strong><span>Completed matches</span>
      </div>
      <div>
        <strong>{{ data.voting_accounts }}</strong><span>Voting accounts</span>
      </div>
    </div>
    <h2>Voting activity</h2>
    <p class="muted">Last 30 days · UTC</p>
    <RatingChart v-if="points.length" :points="points" label="Completed votes" />
    <div v-else class="empty compact">No votes yet.</div>
    <h2>Recent choices</h2>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Winner</th>
            <th>Opponent</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in data.recent" :key="v.id">
            <td>{{ v.winner }}</td>
            <td>{{ v.loser }}</td>
            <td>{{ new Date(v.created_at).toLocaleString() }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <RouterLink class="button" to="/admin/cafes">Manage coffee shops</RouterLink></template
  >
  <div v-else-if="!error" class="skeleton listing-skeleton" aria-label="Loading analytics"></div>
</template>
