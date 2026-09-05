# Taiwan Lifestyle — 系統設計、部署、UI/UX 檢視與功能提案

- 日期：2026-09-05
- 範圍：`apps/web`（實際部署）、`apps/api`、`apps/crawler`、`supabase/schema.sql`、`docs/`
- 驗證方式：原始碼閱讀 + 線上站台實測（`https://taiwan-hub.pound1929.workers.dev`）
- 性質：**AI 分析草稿，僅供參考。** 安全、法務、成本結論需相關部門確認後方可執行。

> **修正進度（2026-09-05 更新）**
>
> 以下項目已實作並通過測試，本文保留原始描述以記錄問題成因：
> §1.2 同步端點驗證、§1.3 逐來源 upsert、§1.4 錯誤訊息洩漏（statusMessage 部分）、
> §1.7 CI、§3.1 開發用錯誤訊息、§3.2 中文斷行、§3.3 三態、§3.6 對比與 template 拆行。
>
> **新發現**：§1.7 原本寫「部署是人工執行」有誤，實際上 Cloudflare 會在每次 push 自動
> build/deploy production —— 見該節的更正框。
>
> **仍未處理**：§1.1 文件與實作落差、§1.4 線上 Supabase 401、§1.5 日期欄位型別、
> §1.6 死碼（`apps/api`、`apps/crawler`）、§1.8 全部待確認事項、§3.4 URL 篩選狀態、
> §3.5 表格排序與分頁、§3.6 圖示與 CSS 拆檔、§3.7 視覺 token 收斂。

---

## 0. 摘要

| 項目 | 判定 |
|---|---|
| 架構方向（Cloudflare Worker + Supabase） | 合理，建議正式承認為主架構 |
| 上線可用性 | **目前線上為故障狀態**（`/api/events` 回 502） |
| 安全性 | **有阻擋性缺陷**：同步端點完全無驗證 |
| 資料完整性 | **有阻擋性缺陷**：同步為破壞性覆寫，非交易式 |
| 文件與實作一致性 | 嚴重落差，57 份設計文件 vs 約 600 行實作 |
| UI 視覺水準 | 底子好（編輯風排版有想法），但有可見排版與狀態缺陷 |
| 管理頁 | 存在，但是公開的、且只是唯讀儀表板 |

**建議順序**：先修 §1 的 P0（安全 + 資料完整性 + 線上故障），再做 §3 的 UI 修正，最後才進 §4 功能擴充與 §5 Auth。

---

## 1. 系統設計檢視

### 1.1 事實：實際跑的架構 ≠ 文件描述的架構

實際部署路徑（已驗證）：

```
Browser → Cloudflare Worker (Nuxt 4 / Nitro SSR)
            ├─ GET  /api/events  → Supabase PostgREST（service-role key）
            ├─ POST /api/sync    → 抓 2 個公開來源 → 覆寫 Supabase
            └─ Cron "0 1 * * *"  → 同一支 syncCatalog（09:00 台北）
```

文件（`docs/operations/01-deployment.md`、ADR-002/004/006/008）描述的是另一套：Render 上的 Go API、GitHub Actions 排程 crawler、API 擁有全部寫入權、Goose migration、`/healthz` `/readyz`。**這套沒有部署，也沒有被 Worker 呼叫。**

具體落差：

| 文件宣稱 | 實際 |
|---|---|
| Go API 擁有所有 DB 寫入 | Worker 直接用 service-role key 寫 Supabase；`apps/api` 未部署 |
| GitHub Actions 排程 crawler | Cloudflare Cron；`apps/crawler` 未被呼叫 |
| Goose migration | 手動貼 `supabase/schema.sql` 到 SQL Editor |
| `/healthz`、`/readyz` | Worker 上不存在 |
| 「同步失敗不會清空前一次成功的資料」（`management.vue:18`） | 見 §1.3，**部分失敗時會清空** |

**AI 分析**：Cloudflare Worker + Supabase 對現在的規模（2 個來源、每日 1 次、純讀取展示）比文件那套 Render+Go 更合適，也更便宜。問題不在選型，在於**沒有人去更新文件，導致真相分散在三處**。

**建議**：擇一，不要繼續並存。
- 方案 A（建議）：承認現況。新增 ADR-013「以 Nuxt/Nitro on Cloudflare 取代 Go API」，刪除 `apps/api`、`apps/crawler`，把 `docs/operations/01-deployment.md` 重寫成實況。
- 方案 B：真的要走 Go API，那 `apps/web/server/utils/catalog.ts` 的爬蟲與寫入邏輯必須移除。

### 1.2 P0 — 同步端點完全無驗證（安全）

- `apps/web/server/api/sync.post.ts:4-6`：`POST /api/sync` 沒有任何 auth、rate limit、CSRF 或 origin 檢查。
- `apps/web/app/pages/management.vue`：`/management` 頁面公開可達，畫面上就有「執行每日同步」按鈕。已於線上實測確認頁面可匿名開啟。

**失效情境**：任何人 `curl -X POST https://taiwan-hub.pound1929.workers.dev/api/sync`，即可讓 Worker 對兩個外部站台發出請求，並清空重寫 `events` 資料表。反覆呼叫可構成對上游來源的濫用，也會反覆刷 `sync_runs`。

**最小修補**（在完整 Auth 之前）：
1. `POST /api/sync` 要求 `Authorization: Bearer <NUXT_SYNC_TOKEN>`，token 存為 Worker secret。
2. Cron task 走內部呼叫，不經 HTTP。
3. `/management` 加 Nitro route rule 或 middleware 擋掉（見 §5 Phase 0）。

### 1.3 P0 — 同步是破壞性覆寫，且非交易式（資料完整性）

`apps/web/server/utils/catalog.ts:148-162`：

```ts
if (events.length) {
  await supabase(config, 'events?id=not.is.null', { method: 'DELETE' })
  await supabase(config, 'events', { method: 'POST', body: JSON.stringify(events) })
}
```

三個問題：

1. **部分失敗會靜默刪資料。** `collectSources()` 逐一 try/catch，只要有任一來源成功，`events.length > 0` 就成立。若來源 A 成功、來源 B 改版失敗，DELETE 會把 B 的舊資料一併清掉，只留 A。UI 上寫的「同步失敗不會清空前一次成功的資料」與此矛盾。
2. **非交易式。** DELETE 成功、POST 失敗（Supabase 斷線、payload 太大、欄位不合）→ 資料表變空，且沒有 rollback。
3. **id 不穩定。** `stableID()`（`catalog.ts:72-74`）用「標題＋場地＋日期」組字串當 primary key。上游把「台北 101」改成「臺北101」就會產生新 id，等同新活動；歷史、收藏、外部連結全部斷掉。

**建議**：
- 改為 **per-source upsert**：只刪除「本次成功的來源」的既有列（`source_name=eq.X`），失敗來源原封不動。
- 用 PostgREST `Prefer: resolution=merge-duplicates` 做 upsert，取代 DELETE+INSERT。
- 或更穩：把整段包成一個 Supabase RPC（`plpgsql` function），在單一交易內完成。
- `id` 改為 `sha256(source_name + 正規化後的 natural key)` 的 hex，並額外保留 `source_ref`、`first_seen_at`、`last_seen_at`。

### 1.4 P0 — 線上服務目前是壞的

實測：

```
GET /api/events → 502 {"statusMessage":"Supabase request failed (401)."}
```

Supabase 回 401 表示 service-role key 無效或未正確注入 Worker。首頁因此顯示「0 筆可查看活動」。

**附帶問題**：錯誤回應把上游 status code 與完整 URL 回給瀏覽器（`catalog.ts:41`）。建議對外只回一般化訊息，細節寫進 Worker log。

### 1.5 資料庫設計（`supabase/schema.sql`）

**事實**：

- `events.start_date` / `end_date` 是 `text`，不是 `date`。因此排序靠字串比較，`parseBusinessWeeklyTable` 抓下來的中文日期（例：「10/25」）無法正確排序或做區間查詢。
- 沒有任何 index（`start_date`、`source_name` 都會被查詢／排序）。
- 沒有 `created_at` / `updated_at`，無法做「新上架」或稽核。
- RLS 已啟用且無 policy → 等於全鎖，但 Worker 用 service-role key 直接繞過。方向正確，惟 **service-role key 等同資料庫 master key，放在邊緣節點風險偏高**。

**建議**：
- `start_date`/`end_date` 改 `date`，解析階段就正規化；無法解析的列進 `review_required` 而不是硬塞。
- 加 `create index on events (start_date, source_name)`。
- 中期改用受限的 Postgres role + RLS policy，或把寫入收斂到單一 RPC，避免 service-role key 到處用。

### 1.6 死碼與重複實作

- `apps/api`（Go，318 行）：完全沒被部署路徑呼叫，但有測試在跑。
- `apps/crawler`（TS，118 行）：`parseTaipeiRoutes` / `parseBusinessWeeklyTable` 與 `apps/web/server/utils/catalog.ts` **幾乎完全重複**。兩份會分岔。
- `NUXT_PUBLIC_API_BASE`（`nuxt.config.ts:10`）：全專案無人讀取。
- `Makefile`、根 `package.json` 的 `dev:api` / `sync` 指向的都是死碼。

**建議**：`apps/crawler` 的 parser 抽成 `packages/sources`，讓 web 引用；或直接刪掉 `apps/api` + `apps/crawler`。目前這種「三份真相」是最糟的狀態。

### 1.7 部署與 CI/CD

> **更正（2026-09-05）**：下段原本寫「部署方式是人工執行」，**這是錯的**。開 PR 時才發現
> repo 上掛著 Cloudflare Workers Builds 的 git 整合，每次 push 都會觸發 build，目標是
> `taiwan-hub` 的 **production**。也就是說 **merge 到 main 會自動部署**。
> 影響：任何需要先做的資料庫變更，必須在 **merge 之前** 完成，不是在手動部署之前。
> 這個整合的設定在 Cloudflare dashboard，不在 repo 內，我無法讀取。

**事實**：repo 內沒有任何 `.github/workflows`、沒有 `wrangler.toml`（由 nitro preset 產生於 `.output/`）。除了上述自動整合外，另有人工部署路徑：

```
pnpm --filter @taiwan-hub/web build:cloudflare
pnpm --filter @taiwan-hub/web deploy:cloudflare
```

`--keep-vars` 是必要的（避免覆蓋 Worker secrets），但這代表**部署狀態依賴操作者記得下對旗標**。`test` script 只是 `nuxt typecheck`，沒有單元測試。

**建議**：
1. 加 `.github/workflows/ci.yml`：typecheck + parser 單元測試（用固定的 HTML fixture，不打外網）。
2. 加 `deploy.yml`：main 分支自動 `wrangler deploy`，secrets 走 GitHub Environments。
3. `apps/web` 加 vitest，把 `parseTaipeiRoutes` / `parseBusinessWeeklyTable` 對 fixture 測試 —— 這是整個系統最脆弱的地方（regex 解析第三方 HTML），卻是唯一沒測的地方。
4. 加 `/api/health`：回傳 Supabase 可連線 + 最近同步時間，供外部監控。

### 1.8 待確認事項（需相關部門確認）

1. **爬取合法性**：`https://www.businessweekly.com.tw/style/blog/3019879` 是商業周刊的編輯內容。抓取並轉載其「演出日期／演出者／地點／售票狀態」表格，是否符合對方 robots.txt 與著作權規範，**需法務確認**。目前程式碼沒有讀 robots.txt。
2. **臺北市文創徒步區**（`eculture.gov.taipei`）資料授權條款，需確認是否適用政府資料開放授權。
3. **User-Agent 揭露**：`catalog.ts:61` 的 UA 指向 workers.dev 網域，未提供聯絡信箱。多數站台的爬蟲禮儀要求可聯絡管道。
4. **Supabase 免費方案限制**與 Cloudflare Workers 用量成本，需確認是否足以支撐預期流量。
5. **個資**：目前資料表無個資欄位。若日後加入使用者收藏／登入，需重新評估。

---

## 2. 部署架構建議（目標態）

```
                    ┌─ Cron 0 1 * * * ──┐
                    │                   ▼
Browser ──► Cloudflare Worker (Nuxt/Nitro SSR)
                    │         │
                    │         ├─ /api/events   (public, cached)
                    │         ├─ /api/sync     (Bearer token / admin session)
                    │         └─ /api/health
                    │
                    ▼
              Supabase Postgres
              (RLS + 受限 role，或單一 RPC 寫入)
```

搭配：
- **Cloudflare Cache API / `stale-while-revalidate`** 快取 `/api/events`（資料一天才變一次，目前每次請求都打 Supabase）。
- **SSR 預取**：目前 `index.vue:11` 用 `onMounted` 抓資料，代表 SSR 出去的 HTML 是空的（已於線上驗證：首屏顯示 0 筆）。改用 `useAsyncData` 可同時修好 SEO、LCP 與空白閃爍。
- **GitHub Actions** 做 CI 與部署。
- **Secrets**：`NUXT_SUPABASE_SERVICE_ROLE_KEY`、（新增）`NUXT_SYNC_TOKEN`、`NUXT_ADMIN_PASSWORD_HASH`。

---

## 3. 可用性與 UI 檢視

### 3.1 P0 — 生產環境顯示開發用錯誤訊息

`index.vue:11`、`management.vue:9`：

```ts
onMounted(() => load().catch(() => { error.value = '無法讀取本機 API。請確認 API 正在執行。' }))
```

線上實測，一般使用者現在看到的就是這句「請確認 **API 正在執行**」。這是給開發者看的話。

**修**：改成使用者語言 + 復原路徑，例如「暫時無法載入活動資料，請稍後再試」＋「重新載入」按鈕（對應 UX 規則 `error-clarity`、`error-recovery`）。

### 3.2 P0 — 中文標題斷行錯誤

`main.css`：`h1 { max-width:9ch; }` 搭配 `font-size:clamp(3rem,11vw,7.75rem)`。

`9ch` 的 `ch` 單位是以 `0` 的字寬計算，對中文完全不適用。實測桌機寬度下，「今天，有什麼」被斷成「今天，有什 / 麼」，**把一個詞從中間切開**，是版面上最刺眼的缺陷。

**修**：
```css
h1 { max-width: 12em; text-wrap: balance; line-break: strict; word-break: keep-all; }
```
並移除模板裡寫死的 `<br>`，改用 `<span class="nowrap">` 包住不可斷的語塊。

### 3.3 P1 — 沒有載入狀態，只有空狀態

首次進站的順序是：SSR 空白 → hydrate → `onMounted` fetch → 資料跳出。中間那段使用者看到的是「0 筆可查看活動」和「沒有符合條件的活動」——**把「還在載入」誤報成「沒有活動」**。

**修**：改 `useAsyncData` 做 SSR 預取；`pending` 期間顯示 skeleton rows（UX 規則 `progressive-loading`、`loading-chart`）。三態要分清楚：載入中 / 真的沒有 / 載入失敗。

### 3.4 P1 — 搜尋與篩選不進 URL

`index.vue:3-4` 的 `query` / `source` 是純 `ref`。使用者篩完之後無法分享、無法加書籤、按上一頁狀態全丟。

**修**：改用 `useRouteQuery` 模式同步到 `?q=` 與 `?source=`（UX 規則 `deep-linking`、`state-preservation`）。順便把搜尋輸入 debounce 200ms。

### 3.5 P1 — 表格不可排序、無分頁、無虛擬化

目前 `event-table` 是靜態渲染全部列。日期欄是 `text` 排序（見 §1.5），使用者也無法點欄位標頭改排序。資料量一上百筆，行動裝置上會很吃力。

**修**：欄位標頭可排序 + `aria-sort`；超過 50 筆改分頁或虛擬捲動（`sortable-table`、`virtualize-lists`）。

### 3.6 P2 — 排版與可及性細節

| 位置 | 問題 | 建議 |
|---|---|---|
| `index.vue:17-19`、`management.vue:15-18` | 整個 template 擠在單行（最長超過 2,000 字元） | 拆行。目前無法做有意義的 code review 或 diff |
| `main.css` | 全部 CSS 壓成 9 行 | 這是手寫原始碼不是產物，應拆成可讀檔案 |
| `.source-strip small`（`--coral` #df715d on `--paper` #f6f4ed） | **對比 2.87:1，未達 AA 4.5:1** —— 而且這是同步失敗的錯誤說明文字，最該被讀到的內容 | 錯誤文字改用深色（如 #a8321c），`--coral` 只留給邊框／圖示 |
| `.event-table th`（`--muted` #63716a on #eeefe9） | 對比 4.43:1，未達 AA；字級 0.72rem + uppercase | 標頭改 `--ink` 或加深 `--muted` |
| `.result-count`、`.lede`（`--muted` #63716a on #f6f4ed） | 4.65:1，勉強過 | 可接受，建議加深留餘裕 |
| `index.vue:18` `⌕` `↓` `↻` `↗` | 用文字符號當圖示 | 改用 SVG icon set（Lucide），符號在不同字型下渲染不一致（規則 `no-emoji-icons`、`vector-only-assets`） |
| `button:disabled { cursor:wait }` | 同步中游標語意錯誤 | `cursor: progress` 或 `not-allowed` |
| 無 dark mode | `prefers-color-scheme` 未處理 | 見 §3.7 |
| `.sync-panel` 在首頁 | 一般訪客不需要「立即同步資料」 | 移到管理頁；首頁改顯示「最近更新時間」即可 |

### 3.7 視覺方向建議

現有調性（紙感米白 + 玉綠 + Georgia 襯線斜體 + 超大標題）已經接近 **Swiss Modernism 2.0 / 編輯風極簡**，這對「博物館／藝文活動目錄」是對的方向（對應設計資料庫 #82 Museum/Gallery：Minimalism + Swiss Modernism 2.0、Storytelling-Driven）。不需要重做，需要的是收斂：

1. **建立 token 層級**。目前 `main.css` 有 `--space-3/4/6/8` 但值是 1.5/2/3/4rem，缺 `--space-1/2`，很多地方直接寫 `.75rem`、`.55rem`、`.22em`。統一成 4px 節奏的完整階梯。
2. **字級階梯**。目前 `clamp()` 各寫各的。定義 `--text-xs/sm/base/lg/xl/2xl/display`。
3. **中文字型**。`Noto Sans TC` 被指定但**沒有載入**，實際 fallback 到 `PingFang TC`（macOS）/ `Microsoft JhengHei`（Windows），跨平台不一致。要嘛 self-host Noto Sans TC subset（含 `font-display: swap`），要嘛就誠實只列系統字型。標題的 `Georgia` 對中文沒有字符，中文標題其實是 fallback 渲染的 —— 這點目前是「意外好看」而非設計。
4. **狀態色語意化**。`--sun` / `--coral` 目前既當 focus ring 又當健康度指示。拆成 `--focus`、`--status-ok`、`--status-warn`、`--status-error`。
5. **Dark mode**：`--paper`/`--surface`/`--ink` 已經是語意 token，加一組 `@media (prefers-color-scheme: dark)` 覆寫成本很低。

---

## 4. 功能構想（依價值／成本排序）

以下皆為**提案**，尚未實作。成本為粗估工作天，需開發者確認。

### Tier 0 — 上線前必要（非新功能，是修補）

| 功能 | 說明 | 成本 |
|---|---|---|
| 同步端點加 token | §1.2 | 0.5d |
| Per-source upsert | §1.3 | 1d |
| SSR 預取 + 三態 UI | §3.1、§3.3 | 1d |
| Parser fixture 測試 + CI | §1.7 | 1d |
| `/api/health` + 外部監控 | §1.7 | 0.5d |

### Tier 1 — 高價值、低成本

| 功能 | 使用者價值 | 成本 | 依賴 |
|---|---|---|---|
| **日期區間篩選（今天／本週／本月／自訂）** | 這是「今天有什麼值得出門」這句 slogan 的直接兌現，目前首頁反而做不到 | 1d | `start_date` 轉 `date` |
| **URL 可分享的篩選狀態** | 分享、書籤、回上一頁 | 0.5d | — |
| **表格／卡片檢視切換** | 行動裝置上卡片比表格好讀 | 1d | — |
| **加入行事曆（.ics 下載）** | 從「看到」到「真的會去」的關鍵一步，且完全不需要登入 | 1d | — |
| **地點分群 / 縣市篩選** | 「台北有什麼」是最自然的第一個問題 | 1.5d | 場地正規化 |
| **RSS / JSON feed** | 讓別人來訂閱你，最便宜的成長管道 | 0.5d | — |
| **來源健康度公開頁** | 誠實揭露「這筆資料多新」，是這個產品的差異點 | 0.5d | — |

### Tier 2 — 需要更多資料建模

| 功能 | 使用者價值 | 成本 | 依賴 |
|---|---|---|---|
| **活動詳情頁 `/events/[slug]`** | 目前所有連結都導去外部來源，站內完全沒有留存價值；也無法做 SEO | 2d | 穩定 id（§1.3） |
| **場地正規化 + 地圖** | 「離我近的」 | 3d | 地理編碼服務、成本待確認 |
| **重複活動偵測** | 兩個來源報同一場演出時的合併（文件 `docs/domain/04` 已有完整設計） | 3d | 詳情頁 |
| **標籤／分類（音樂／展覽／市集／親子）** | 目前只能靠全文搜尋 | 2d | 分類邏輯 |
| **天氣建議**（文件 `docs/domain/06` 已設計） | 戶外活動 + 降雨機率 = 真正的決策資訊 | 2d | CWA API |

### Tier 3 — 需要 Auth（見 §5）

| 功能 | 說明 |
|---|---|
| 收藏 / 追蹤 | 需要使用者身分 |
| 到站通知 / 每週電子報 | 需要 email 與退訂機制（個資，需確認） |
| 編輯後台（手動建立活動、審核、下架） | 需要 editor / admin 角色 |
| 使用者回報錯誤資料 | 可先做匿名版（不需登入） |

---

## 5. 管理後台與 Auth 規劃

`docs/api/03-authentication-and-rbac.md` 已經寫了一套非常完整的 OIDC + PKCE + opaque session + RBAC 設計。**那套對現在的規模過重**（單一營運者、兩個來源、沒有使用者帳號）。建議分階段落地，先解決「現在管理頁是公開的」這個實際問題。

### Phase 0 —— 立刻做（0.5 天）：把後門關起來

目標：不引入任何身分系統，先讓 `/management` 與 `/api/sync` 不再對外開放。

- Worker secret `NUXT_ADMIN_TOKEN`。
- Nitro server middleware：`/management` 與 `/api/sync` 檢查 `__Host-admin` cookie；沒有就 302 到 `/admin/login`。
- `/admin/login` 是單一密碼輸入框，比對 `NUXT_ADMIN_PASSWORD_HASH`（Argon2id 或 scrypt，Workers 支援 WebCrypto）。成功後發一個 signed、7 天到期的 `__Host-` cookie，屬性 `Secure; HttpOnly; Path=/; SameSite=Lax`。
- Cron 走 task 內部呼叫，不經 HTTP，不受影響。

這階段刻意**不做**使用者註冊、不做角色、不碰資料庫。

### Phase 1 —— 有第二個營運者時（2–3 天）：Supabase Auth

- 啟用 Supabase Auth，只開 **Email Magic Link**（不做密碼，省掉重設流程與密碼外洩風險）。
- `public.profiles` 表：`user_id`、`role`（`viewer` / `editor` / `admin`）、`created_at`。角色**只從資料庫讀**，不從 JWT claim 讀。
- Worker 端驗證 Supabase JWT（用 JWKS，快取公鑰），再查 `profiles` 取角色。
- Nuxt route middleware 只負責導頁 UX，**不是安全邊界**；真正的檢查在 server route。
- 註冊採**邀請制**：`profiles` 沒有對應列的人一律拒絕。

### Phase 2 —— 有公開使用者功能時（依 Tier 3 需求）

- 加 `user` 角色作為預設。
- 收藏／追蹤走 Supabase RLS（`auth.uid() = user_id`），這是 RLS 最適合的場景。
- 這時才需要考慮 CSRF token、session rotation 等 `docs/api/03` 描述的完整機制。

### Phase 3 —— 若真的需要（可能永遠不需要）

- 外部 OIDC provider、step-up authentication、完整 audit log。
- 建議把 `docs/api/03-authentication-and-rbac.md` 標註為「Phase 3 目標態」，避免它繼續被誤讀為現況。

### 管理後台功能設計

`docs/frontend/05-admin-workflows.md` 的「exception-first」原則是對的，建議保留。但現在的 `management.vue` 只是唯讀儀表板 —— **有健康度顯示，卻沒有任何可以採取的行動**。

依 Phase 0 完成後的優先序：

| 優先 | 功能 | 說明 |
|---|---|---|
| 1 | **例外佇列** | 失敗來源置頂，每一筆都要有「下一步動作」（重試 / 查看原始 HTML / 暫停此來源） |
| 2 | **單一來源重跑** | 目前只有「全部重跑」，來源 A 壞掉不該連帶動到 B |
| 3 | **同步歷史** | `sync_runs` 已經有資料了，但 UI 只顯示最後一次。列出近 30 次 + 每次的筆數變化 |
| 4 | **Dry-run 預覽** | 執行前先看「這次會新增 X 筆、移除 Y 筆」，再決定是否套用。對抗 §1.3 的破壞性覆寫 |
| 5 | **來源開關** | 把 `sourceConfig`（現在寫死在 `management.vue:3-6`）移進資料庫，可停用壞掉的來源 |
| 6 | **手動建立／編輯活動** | `manual` provenance，需要 editor 角色 |
| 7 | **原始資料檢視** | 保留最近一次抓到的 HTML 片段，來源改版時可以直接看到差異 |

UI 模式建議（對應設計資料庫 Organism 層）：
- 桌機 ≥1024px：左側 sidebar 導覽 + 主區資料表（`adaptive-navigation`）。
- 行動裝置：卡片式 `AdminDataCard`，避免橫向捲動。
- 破壞性動作（清空、停用來源）：紅色語意色 + 二次確認 + 與主要動作視覺分離（`destructive-emphasis`、`confirmation-dialogs`）。
- 所有變更後給 toast + undo（`undo-support`、`toast-accessibility` 用 `aria-live="polite"`）。

---

## 6. 建議執行順序

```
Week 1  ├─ P0 安全：sync token + /management 擋起來（Phase 0 Auth）
        ├─ P0 資料：per-source upsert，停止破壞性覆寫
        └─ P0 修復線上 Supabase 401
Week 2  ├─ SSR 預取 + 載入/空/錯誤三態
        ├─ h1 中文斷行、對比、圖示、CSS/template 拆檔
        └─ Parser fixture 測試 + GitHub Actions CI
Week 3  ├─ 日期區間篩選 + URL 狀態 + 可排序表格
        └─ .ics 下載、RSS feed
Week 4  ├─ 管理後台：例外佇列、單一來源重跑、同步歷史
        └─ 文件收斂：ADR-013、刪 apps/api + apps/crawler
之後    └─ 活動詳情頁 → 場地正規化 → Auth Phase 1
```

---

## 7. 本文件的三類內容標示

- **事實**：§1.1–§1.7、§3.1–§3.6 的所有「現況」描述，皆來自原始碼閱讀與 2026-09-05 的線上實測。
- **AI 分析**：§2 目標架構、§4 功能提案、§5 Auth 分階段規劃、§3.7 視覺方向、§6 執行順序。
- **待確認**：§1.8 全部（爬取合法性、資料授權、成本），以及所有工作天估算。

安全與法務相關結論**需相關部門確認**後方可執行。
