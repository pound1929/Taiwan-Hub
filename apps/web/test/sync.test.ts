import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'

// catalog.ts relies on Nitro's auto-imported createError, which does not exist
// outside the server bundle.
;(globalThis as Record<string, unknown>).createError = (input: { statusCode?: number; statusMessage?: string }) =>
  Object.assign(new Error(input.statusMessage ?? 'error'), input)

const { syncCatalog } = await import('../server/utils/catalog')

const TAIPEI = '臺北市文創徒步區'
const BUSINESS_WEEKLY = '商業周刊'

const TAIPEI_HTML = '<script>{"startDate":"2099-01-01","endDate":"2099-12-31","routeName":"測試場地","isLock":false,"title":"測試徒步活動"}</script>'
const BUSINESS_WEEKLY_HTML = `<table>
  <tr><th>演出日期</th><th>演出者</th><th>地點</th><th>售票狀態</th></tr>
  <tr><td>2099-05-05</td><td>測試樂團</td><td>測試館</td><td>熱賣中</td></tr>
</table>`

type Recorded = { method: string; path: string; prefer?: string; body?: any }

const config = { supabaseUrl: 'https://project.supabase.co', supabaseServiceRoleKey: 'service-role-key' }

let recorded: Recorded[] = []

function installFetch(pages: Record<string, string | Error>) {
  recorded = []
  ;(globalThis as Record<string, unknown>).fetch = async (input: unknown, init: RequestInit = {}) => {
    if (typeof input === 'string') {
      const page = Object.entries(pages).find(([key]) => input.includes(key))?.[1]
      if (page instanceof Error) throw page
      if (page === undefined) return new Response('', { status: 404 })
      return new Response(page, { status: 200 })
    }

    const url = input as URL
    const path = `${url.pathname.replace('/rest/v1/', '')}${url.search}`
    const method = (init.method ?? 'GET').toUpperCase()
    const headers = (init.headers ?? {}) as Record<string, string>
    recorded.push({ method, path, prefer: headers.prefer, body: init.body ? JSON.parse(init.body as string) : undefined })

    if (method === 'POST' && path.startsWith('sync_runs')) {
      return Response.json([{ id: 7, completed_at: '2026-09-05T01:00:00.000Z' }])
    }
    if (method === 'GET' && path.startsWith('sync_runs')) {
      return Response.json([{ id: 7, completed_at: '2026-09-05T01:00:00.000Z' }])
    }
    if (method === 'GET') return Response.json([])
    return new Response(null, { status: 204 })
  }
}

const writesFor = (source: string) =>
  recorded.filter((entry) => entry.method !== 'GET' && entry.path.startsWith('events')
    && (entry.path.includes(encodeURIComponent(source)) || (entry.body ?? []).some?.((row: any) => row.source_name === source)))

// The pre-fix implementation wiped the table with `events?id=not.is.null`, which
// names no source at all — the delete that silently took a failed source with it.
const unscopedDeletes = () =>
  recorded.filter((entry) => entry.method === 'DELETE' && entry.path.startsWith('events') && !entry.path.includes('source_name=eq.'))

const reportedResults = () =>
  recorded.find((entry) => entry.method === 'POST' && entry.path.startsWith('source_sync_results'))?.body ?? []

describe('syncCatalog', () => {
  beforeEach(() => { recorded = [] })

  it('upserts each source and retires only that source’s stale rows', async () => {
    installFetch({ 'eculture.gov.taipei': TAIPEI_HTML, 'businessweekly.com.tw': BUSINESS_WEEKLY_HTML })
    await syncCatalog(config)

    for (const source of [TAIPEI, BUSINESS_WEEKLY]) {
      const writes = writesFor(source)
      const upsert = writes.find((entry) => entry.method === 'POST')
      const retire = writes.find((entry) => entry.method === 'DELETE')

      assert.ok(upsert, `${source} should be upserted`)
      assert.match(upsert.prefer ?? '', /merge-duplicates/)
      assert.equal(upsert.body[0].last_seen_run, 7)

      assert.ok(retire, `${source} should retire its own stale rows`)
      assert.match(retire.path, new RegExp(`source_name=eq\\.${encodeURIComponent(source)}`))
      assert.match(retire.path, /last_seen_run=lt\.7/)
    }

    assert.deepEqual(unscopedDeletes(), [])
    assert.deepEqual(reportedResults().map((result: any) => result.status), ['synced', 'synced'])
  })

  it('leaves a failing source’s rows untouched instead of emptying them', async () => {
    installFetch({ 'eculture.gov.taipei': new Error('connection reset'), 'businessweekly.com.tw': BUSINESS_WEEKLY_HTML })
    await syncCatalog(config)

    assert.equal(writesFor(TAIPEI).length, 0, 'a failed source must not be written to or deleted from')
    assert.deepEqual(unscopedDeletes(), [], 'a table-wide delete would take the failed source down with it')
    assert.equal(writesFor(BUSINESS_WEEKLY).filter((entry) => entry.method === 'POST').length, 1)

    const results = reportedResults()
    assert.equal(results.find((result: any) => result.source_name === TAIPEI).status, 'failed')
    assert.equal(results.find((result: any) => result.source_name === BUSINESS_WEEKLY).status, 'synced')
  })

  it('treats an empty parse result as a failure rather than as “no events”', async () => {
    // A table that still parses but yields no usable rows: the shape upstream drift produces.
    const emptyTable = '<table><tr><th>演出日期</th><th>演出者</th><th>地點</th></tr></table>'
    installFetch({ 'eculture.gov.taipei': TAIPEI_HTML, 'businessweekly.com.tw': emptyTable })
    await syncCatalog(config)

    assert.equal(writesFor(BUSINESS_WEEKLY).length, 0, 'an empty parse must not retire the previous rows')
    assert.deepEqual(unscopedDeletes(), [])
    assert.equal(reportedResults().find((result: any) => result.source_name === BUSINESS_WEEKLY).status, 'failed')
  })
})
