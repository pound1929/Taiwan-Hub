export type EventRow = { id: string; title: string; start_date: string; end_date: string; performer: string; venue: string; ticket_status: string; source_name: string; source_url: string }
export type SourceResult = { source_name: string; status: string; detail?: string }
export type CatalogResponse = { events: EventRow[]; last_synced_at?: string; source_results?: SourceResult[] }

const EMPTY: CatalogResponse = { events: [], source_results: [] }

export function useCatalog() {
  // Fetched during SSR so the first paint carries the catalogue: previously the
  // page rendered "0 events" until an onMounted request came back, which read as
  // "nothing on" rather than "still loading" and left nothing for crawlers.
  const { data, status, error: loadError, refresh } = useAsyncData<CatalogResponse>(
    'catalog',
    () => $fetch('/api/events'),
    { default: () => EMPTY },
  )

  const isSyncing = useState('catalog-is-syncing', () => false)
  const syncError = useState('catalog-sync-error', () => '')
  // useAsyncData does not report `pending` for an explicit refresh, so an
  // operator-triggered reload is tracked here instead.
  const isReloading = useState('catalog-is-reloading', () => false)

  const events = computed(() => data.value?.events ?? [])
  const lastSyncedAt = computed(() => data.value?.last_synced_at)
  const sourceResults = computed(() => data.value?.source_results ?? [])
  const isLoading = computed(() => status.value === 'pending' || isReloading.value)
  const error = computed(() => syncError.value || (loadError.value ? '目前無法載入活動資料，請稍後再試。' : ''))

  async function sync() {
    isSyncing.value = true
    syncError.value = ''
    try {
      data.value = await $fetch<CatalogResponse>('/api/sync', { method: 'POST' })
    } catch (cause) {
      const status = (cause as { statusCode?: number })?.statusCode
      syncError.value = status === 401
        ? '登入已過期，請重新登入後再同步。'
        : (cause as { data?: { message?: string } })?.data?.message ?? '同步失敗，請稍後再試。'
    } finally {
      isSyncing.value = false
    }
  }

  async function reload() {
    syncError.value = ''
    isReloading.value = true
    try {
      await refresh()
    } finally {
      isReloading.value = false
    }
  }

  return { events, lastSyncedAt, sourceResults, isLoading, isSyncing, error, sync, reload }
}
