export default defineNuxtConfig({
  compatibilityDate: '2026-09-05',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    // Server-only Cloudflare Worker secrets. Never expose these as public config.
    supabaseUrl: process.env.NUXT_SUPABASE_URL ?? '',
    supabaseServiceRoleKey: process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY ?? '',
    // SHA-256 hex digest of the admin secret. Without it, /management and
    // /api/sync fail closed rather than staying open.
    adminPasswordHash: process.env.NUXT_ADMIN_PASSWORD_HASH ?? '',
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? '/api/v1',
    },
  },
  nitro: {
    // Keep the runtime-variable names aligned with the Cloudflare Worker config.
    // Nitro defaults to NITRO_, whereas Nuxt documents and this project use NUXT_.
    // Valid at runtime but missing from this Nitro release's config type.
    // @ts-expect-error -- drop the directive once NitroConfig exposes envPrefix.
    envPrefix: 'NUXT_',
    prerender: { autoSubfolderIndex: false },
    experimental: { tasks: true },
    // Cloudflare Cron runs in UTC: 01:00 UTC is 09:00 in Taiwan (UTC+8).
    scheduledTasks: { '0 1 * * *': ['sync'] },
  },
})
