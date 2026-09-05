export type EventRow = { id: string; title: string; start_date: string; end_date: string; performer: string; venue: string; ticket_status: string; source_name: string; source_url: string }
export type SourceResult = { source_name: string; status: string; detail?: string }
type EventsResponse = { events: EventRow[]; last_synced_at?: string; source_results?: SourceResult[] }

export function useCatalog() {
  const events = useState<EventRow[]>('catalog-events', () => [])
  const lastSyncedAt = useState<string | undefined>('catalog-last-synced-at', () => undefined)
  const sourceResults = useState<SourceResult[]>('catalog-source-results', () => [])
  const isSyncing = useState('catalog-is-syncing', () => false)
  const error = useState('catalog-error', () => '')
  const apply = (response: EventsResponse) => { events.value = response.events ?? []; lastSyncedAt.value = response.last_synced_at; sourceResults.value = response.source_results ?? [] }
  const load = async () => apply(await $fetch<EventsResponse>('/api/events'))
  const sync = async () => { isSyncing.value = true; error.value = ''; try { apply(await $fetch<EventsResponse>('/api/sync', { method: 'POST' })) } catch (cause) { error.value = cause instanceof Error ? cause.message : '同步失敗，請稍後再試。' } finally { isSyncing.value = false } }
  return { events, lastSyncedAt, sourceResults, isSyncing, error, load, sync }
}
