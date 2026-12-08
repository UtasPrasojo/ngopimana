import { ref, watch, onUnmounted } from 'vue'
import { getDistricts } from '../services/cafe.service'
import type { PageResult } from '../types/cafe.types'
import { errorMessage } from '../utils/formatters'
export function useListing(
  fetcher: (page: number, search: string, district: string) => Promise<PageResult>,
) {
  const page = ref(1),
    search = ref(''),
    district = ref(''),
    districts = ref<string[]>([]),
    data = ref<PageResult>({ items: [], total: 0 }),
    busy = ref(false),
    error = ref('')
  let request = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  async function load() {
    const id = ++request
    busy.value = true
    error.value = ''
    try {
      const result = await fetcher(page.value, search.value, district.value)
      if (id === request) data.value = result
    } catch (e) {
      if (id === request) error.value = errorMessage(e)
    } finally {
      if (id === request) busy.value = false
    }
  }
  watch([search, district], () => {
    request++
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (page.value !== 1) page.value = 1
      else void load()
    }, 250)
  })
  watch(page, () => {
    void load()
  })
  void load()
  getDistricts()
    .then((d) => (districts.value = d))
    .catch((e) => (error.value = errorMessage(e)))
  onUnmounted(() => {
    request++
    clearTimeout(timer)
  })
  return { page, search, district, districts, data, busy, error, load }
}
