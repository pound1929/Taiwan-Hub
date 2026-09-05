<script setup lang="ts">
const { events, lastSyncedAt, sourceResults, isSyncing, error, load, sync } = useCatalog()
const query = ref('')
const source = ref('all')
const sourceNames = computed(() => [...new Set(events.value.map((event) => event.source_name))])
const filteredEvents = computed(() => {
  const normalized = query.value.trim().toLocaleLowerCase()
  return events.value.filter((event) => (source.value === 'all' || event.source_name === source.value) && (!normalized || [event.title, event.performer, event.venue, event.ticket_status].join(' ').toLocaleLowerCase().includes(normalized)))
})
function formatDate(value?: string) { return value ? new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Taipei' }).format(new Date(value)) : '尚未同步' }
onMounted(() => load().catch(() => { error.value = '無法讀取本機 API。請確認 API 正在執行。' }))
useHead({ title: '活動總覽｜Taiwan Lifestyle' })
</script>

<template>
  <main id="main-content">
    <section class="hero shell"><div class="hero-copy"><p class="eyebrow">LIVE / TAIWAN</p><h1>今天，有什麼<br><i>值得出門？</i></h1><p class="lede">將公開活動資訊整理成清楚、好讀、可追溯的行程靈感。</p><div class="hero-actions"><a class="button button-primary" href="#event-list">探索活動 <span aria-hidden="true">↓</span></a><NuxtLink class="button button-quiet" to="/management">管理來源 <span aria-hidden="true">→</span></NuxtLink></div></div><aside class="sync-panel" aria-live="polite"><div class="sync-panel-top"><span class="live-dot" aria-hidden="true" /> 已連接來源</div><strong>{{ events.length }}</strong><span>筆可查看活動</span><p>最近更新：{{ formatDate(lastSyncedAt) }}</p><button class="text-button" type="button" :disabled="isSyncing" @click="sync">{{ isSyncing ? '正在同步…' : '立即同步資料' }} <span aria-hidden="true">↻</span></button></aside></section>
    <section class="catalog shell" aria-labelledby="catalog-title"><div class="section-intro"><div><p class="eyebrow">EVENT CATALOG</p><h2 id="catalog-title">活動總覽</h2></div><p>資料保留來源連結；售票狀態依來源提供內容顯示。</p></div><form class="filters" role="search" @submit.prevent><label class="search-field"><span class="sr-only">搜尋活動、演出者或地點</span><span aria-hidden="true">⌕</span><input v-model="query" type="search" placeholder="搜尋演出者、活動或地點" /></label><label class="select-field"><span class="sr-only">篩選來源</span><select v-model="source"><option value="all">所有來源</option><option v-for="name in sourceNames" :key="name" :value="name">{{ name }}</option></select></label><span class="result-count">{{ filteredEvents.length }} 筆結果</span></form><p v-if="error" class="notice notice-error" role="alert">{{ error }}</p><div id="event-list" class="event-table-wrap" tabindex="0"><table class="event-table"><thead><tr><th scope="col">日期</th><th scope="col">演出者／活動</th><th scope="col">地點</th><th scope="col">售票狀態</th><th scope="col"><span class="sr-only">來源</span></th></tr></thead><tbody><tr v-for="event in filteredEvents" :key="event.id"><td data-label="日期" class="date-cell">{{ event.start_date }}<span v-if="event.end_date !== event.start_date"> — {{ event.end_date }}</span></td><td data-label="演出者／活動"><a :href="event.source_url" target="_blank" rel="noreferrer">{{ event.title || event.performer }}</a><small>{{ event.source_name }}</small></td><td data-label="地點">{{ event.venue }}</td><td data-label="售票狀態"><span class="ticket-status">{{ event.ticket_status }}</span></td><td class="go-cell"><a :href="event.source_url" target="_blank" rel="noreferrer" :aria-label="`開啟 ${event.title || event.performer} 的來源頁面`">↗</a></td></tr><tr v-if="!filteredEvents.length"><td colspan="5" class="empty-row">沒有符合條件的活動。試試其他搜尋字詞或來源。</td></tr></tbody></table></div></section>
    <section v-if="sourceResults.length" class="source-strip shell" aria-labelledby="source-heading"><p id="source-heading" class="eyebrow">LAST SYNC</p><ul><li v-for="result in sourceResults" :key="result.source_name"><span :class="['health-dot', result.status]" aria-hidden="true" /><strong>{{ result.source_name }}</strong><span>{{ result.status === 'synced' ? '同步完成' : '需要注意' }}</span><small v-if="result.detail">{{ result.detail }}</small></li></ul></section>
  </main>
</template>
