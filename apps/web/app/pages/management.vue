<script setup lang="ts">
const { events, lastSyncedAt, sourceResults, isLoading, isSyncing, error, sync, reload } = useCatalog()

const sourceConfig = [
  { name: '臺北市文創徒步區', kind: 'Calendar data', cadence: '每日自動同步', note: '檔期、場地與活動名稱' },
  { name: '商業周刊', kind: 'Editorial table', cadence: '每日自動同步', note: '演出日期、演出者、地點與售票狀態' },
]
const resultByName = computed(() => new Map(sourceResults.value.map((result) => [result.source_name, result])))

function formatDate(value?: string) {
  if (isLoading.value) return '讀取中…'
  if (!value) return '尚未同步'
  return new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Taipei' }).format(new Date(value))
}

function sourceStatus(name: string) {
  const status = resultByName.value.get(name)?.status
  if (status === 'synced') return { label: '運作正常', dot: 'synced' }
  if (status === 'failed') return { label: '需要注意', dot: 'failed' }
  return { label: '等待同步', dot: 'unknown' }
}

async function logout() {
  await $fetch('/api/admin/logout', { method: 'POST' })
  await navigateTo('/admin/login')
}

useHead({ title: '資料管理｜Taiwan Lifestyle' })
definePageMeta({ middleware: 'admin' })
</script>

<template>
  <main id="main-content" class="management-page shell">
    <header class="management-header">
      <div>
        <p class="eyebrow">OPERATIONS</p>
        <h1>資料管理</h1>
        <p>查看來源健康度、同步資料，並保留每筆內容的出處。</p>
      </div>
      <div class="management-actions">
        <button class="button button-primary" type="button" :disabled="isSyncing" @click="sync">
          {{ isSyncing ? '同步中…' : '執行每日同步' }} <span aria-hidden="true">↻</span>
        </button>
        <button class="button button-quiet" type="button" @click="logout">登出</button>
      </div>
    </header>

    <p v-if="error" class="notice notice-error" role="alert">
      {{ error }}
      <button class="notice-action" type="button" @click="reload">重新載入</button>
    </p>

    <section class="stats-grid" aria-label="同步摘要">
      <article>
        <span>活動資料</span>
        <strong>{{ isLoading ? '—' : events.length }}</strong>
        <small>目前已發布的筆數</small>
      </article>
      <article>
        <span>設定來源</span>
        <strong>{{ sourceConfig.length }}</strong>
        <small>公開來源，逐一同步</small>
      </article>
      <article>
        <span>最近同步</span>
        <strong class="small-stat">{{ formatDate(lastSyncedAt) }}</strong>
        <small>每日 09:00（台北）自動執行</small>
      </article>
    </section>

    <section class="source-management" aria-labelledby="sources-title">
      <div class="section-intro">
        <div>
          <p class="eyebrow">SOURCE HEALTH</p>
          <h2 id="sources-title">資料來源</h2>
        </div>
        <p>同步逐來源進行；失敗的來源會保留前一次成功的資料。</p>
      </div>
      <div class="source-grid">
        <article v-for="config in sourceConfig" :key="config.name" class="source-card">
          <div class="source-card-head">
            <span :class="['health-dot', sourceStatus(config.name).dot]" aria-hidden="true" />
            <span>{{ sourceStatus(config.name).label }}</span>
          </div>
          <h3>{{ config.name }}</h3>
          <p>{{ config.note }}</p>
          <p v-if="resultByName.get(config.name)?.detail" class="source-detail">
            {{ resultByName.get(config.name)?.detail }}
          </p>
          <dl>
            <div><dt>格式</dt><dd>{{ config.kind }}</dd></div>
            <div><dt>節奏</dt><dd>{{ config.cadence }}</dd></div>
          </dl>
        </article>
      </div>
    </section>

    <aside class="management-note">
      <strong>營運提醒</strong>
      <p>本頁與同步端點需要管理金鑰。同步採逐來源寫入：某個來源失敗時，只有該來源會標記為異常，其餘來源的資料保持不變。</p>
    </aside>
  </main>
</template>
