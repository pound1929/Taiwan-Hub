export type EventRow = {
  id: string
  title: string
  start_date: string
  end_date: string
  performer: string
  venue: string
  ticket_status: string
  source_name: string
  source_url: string
}

export type SourceResult = { source_name: string; status: 'synced' | 'failed'; detail?: string }
export type CatalogResponse = { events: EventRow[]; last_synced_at?: string; source_results: SourceResult[] }

type SupabaseConfig = { supabaseUrl: string; supabaseServiceRoleKey: string }
type SyncRun = { id: number; completed_at: string }

const TAIPEI_ROUTE_URL = 'https://eculture.gov.taipei/route/zh-tw'
const BUSINESS_WEEKLY_URL = 'https://www.businessweekly.com.tw/style/blog/3019879'

function databaseConfig(config: SupabaseConfig) {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw createError({ statusCode: 503, statusMessage: 'Supabase is not configured.' })
  }
  return config
}

async function supabase<T>(config: SupabaseConfig, path: string, init: RequestInit = {}) {
  const { supabaseUrl, supabaseServiceRoleKey } = databaseConfig(config)
  const response = await fetch(new URL(`/rest/v1/${path}`, supabaseUrl), {
    ...init,
    headers: {
      apikey: supabaseServiceRoleKey,
      authorization: `Bearer ${supabaseServiceRoleKey}`,
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  })
  if (!response.ok) {
    throw createError({ statusCode: 502, statusMessage: `Supabase request failed (${response.status}).` })
  }
  return response.json() as Promise<T>
}

export async function loadCatalog(config: SupabaseConfig): Promise<CatalogResponse> {
  const events = await supabase<EventRow[]>(config, 'events?select=*&order=start_date.asc,title.asc')
  const runs = await supabase<SyncRun[]>(config, 'sync_runs?select=id,completed_at&order=id.desc&limit=1')
  const latestRun = runs[0]
  if (!latestRun) return { events, source_results: [] }

  const sourceResults = await supabase<SourceResult[]>(
    config,
    `source_sync_results?select=source_name,status,detail&run_id=eq.${latestRun.id}&order=source_name.asc`,
  )
  return { events, last_synced_at: latestRun.completed_at, source_results: sourceResults }
}

async function fetchPage(url: string) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'TaiwanLifestyleBot/0.1 (+https://taiwan-hub.pound1929.workers.dev)' },
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.text()
}

function decodeEntities(value: string) {
  return value.replaceAll('&q;', '"').replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&#39;', "'")
}

function stableID(source: string, fields: string[]) {
  return `${source}:${fields.join('|').normalize('NFKC').replaceAll(/\s+/g, ' ').trim()}`
}

function parseTaipeiRoutes(html: string, today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' })): EventRow[] {
  const content = decodeEntities(html)
  const pattern = /\{"startDate":"([^"]+)","endDate":"([^"]+)","routeName":"([^"]+)"[\s\S]*?"isLock":(true|false),"title":"([^"]*)"/g
  const seen = new Set<string>()
  const events: EventRow[] = []
  for (const match of content.matchAll(pattern)) {
    const startDate = match[1] ?? ''
    const endDate = match[2] ?? ''
    const venue = match[3] ?? ''
    const isLocked = match[4] ?? 'false'
    const title = match[5] ?? ''
    const id = stableID('taipei-culture-route', [startDate, endDate, venue, title])
    if (seen.has(id) || !title.trim() || endDate < today) continue
    seen.add(id)
    events.push({
      id, title, start_date: startDate, end_date: endDate, performer: '未提供', venue,
      ticket_status: isLocked === 'true' ? '場地保留／不開放' : '未提供（活動場地資訊）',
      source_name: '臺北市文創徒步區', source_url: TAIPEI_ROUTE_URL,
    })
  }
  if (!events.length) throw new Error('未找到可辨識的檔期資料；來源格式可能已變更。')
  return events
}

function stripHTML(value: string) {
  return decodeEntities(value.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ').trim())
}

function parseBusinessWeeklyTable(html: string): EventRow[] {
  const table = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((match) => match[0])
    .find((candidate) => /演出日期/.test(candidate) && /(演出者|活動)/.test(candidate))
  if (!table) throw new Error('未找到包含演出日期與演出者的公開表格。')

  const rows = [...table.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((match) => match[0])
  const cells = (row: string) => [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((match) => stripHTML(match[1] ?? ''))
  const headers = cells(rows.shift() ?? '')
  const position = (names: string[]) => headers.findIndex((header) => names.some((name) => header.includes(name)))
  const dateIndex = position(['演出日期', '日期'])
  const performerIndex = position(['演出者', '活動'])
  const venueIndex = position(['地點', '場地'])
  const ticketIndex = position(['售票狀態', '票價', '售票'])
  if (dateIndex < 0 || performerIndex < 0 || venueIndex < 0) throw new Error('公開表格缺少必要欄位。')

  return rows.map(cells).filter((row) => row.length > Math.max(dateIndex, performerIndex, venueIndex)).map((row) => {
    const title = row[performerIndex] ?? ''
    const date = row[dateIndex] ?? ''
    const venue = row[venueIndex] ?? ''
    return {
      id: stableID('business-weekly', [date, title, venue]), title, start_date: date, end_date: date,
      performer: title, venue, ticket_status: ticketIndex >= 0 ? row[ticketIndex] || '未提供' : '未提供',
      source_name: '商業周刊', source_url: BUSINESS_WEEKLY_URL,
    }
  }).filter((event) => event.title && event.start_date && event.venue)
}

async function collectSources() {
  const events: EventRow[] = []
  const sourceResults: SourceResult[] = []
  for (const source of [
    { name: '臺北市文創徒步區', url: TAIPEI_ROUTE_URL, parse: parseTaipeiRoutes },
    { name: '商業周刊', url: BUSINESS_WEEKLY_URL, parse: parseBusinessWeeklyTable },
  ]) {
    try {
      events.push(...source.parse(await fetchPage(source.url)))
      sourceResults.push({ source_name: source.name, status: 'synced' })
    } catch (error) {
      sourceResults.push({ source_name: source.name, status: 'failed', detail: error instanceof Error ? error.message : '未知錯誤' })
    }
  }
  return { events, sourceResults }
}

export async function syncCatalog(config: SupabaseConfig): Promise<CatalogResponse> {
  const { events, sourceResults } = await collectSources()
  const [run] = await supabase<SyncRun[]>(config, 'sync_runs', {
    method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify({ completed_at: new Date().toISOString() }),
  })
  if (!run) throw createError({ statusCode: 502, statusMessage: 'Supabase did not return a sync run.' })

  if (events.length) {
    await supabase(config, 'events?id=not.is.null', { method: 'DELETE' })
    await supabase(config, 'events', { method: 'POST', body: JSON.stringify(events) })
  }
  await supabase(config, 'source_sync_results', {
    method: 'POST', body: JSON.stringify(sourceResults.map((result) => ({ ...result, run_id: run.id, detail: result.detail ?? '' }))),
  })
  return loadCatalog(config)
}
