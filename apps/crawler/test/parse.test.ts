import assert from 'node:assert/strict'
import test from 'node:test'
import { parseTaipeiRoutes } from '../src/cli.ts'

test('parses only current Taipei route records into table-ready events', () => {
  const events = parseTaipeiRoutes('{&q;startDate&q;:&q;2026-08-20&q;,&q;endDate&q;:&q;2026-08-21&q;,&q;routeName&q;:&q;香堤大道&q;,&q;isLock&q;:false,&q;title&q;:&q;已過期活動&q;}{&q;startDate&q;:&q;2026-09-20&q;,&q;endDate&q;:&q;2026-09-21&q;,&q;routeName&q;:&q;香堤大道&q;,&q;isLock&q;:false,&q;title&q;:&q;週末市集&q;}', '2026-09-05')
  assert.equal(events.length, 1)
  assert.equal(events[0].title, '週末市集')
  assert.equal(events[0].venue, '香堤大道')
  assert.equal(events[0].ticket_status, '未提供（活動場地資訊）')
})
