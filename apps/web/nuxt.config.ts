export default defineNuxtConfig({
  compatibilityDate: '2026-09-05',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  nitro: {
    // Cloudflare Pages uses extension-less routes rather than /index.html paths.
    prerender: { autoSubfolderIndex: false },
  },
  runtimeConfig: {
    // Server-only. Set NUXT_API_ORIGIN in Cloudflare Pages to the public Render API URL.
    apiOrigin: process.env.NUXT_API_ORIGIN ?? 'http://127.0.0.1:8082',
    adminSyncToken: process.env.NUXT_ADMIN_SYNC_TOKEN ?? '',
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? '/api/v1',
    },
  },
})
