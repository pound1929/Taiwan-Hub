export default defineNuxtConfig({
  compatibilityDate: '2026-09-05',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    // Server-only Cloudflare Worker secrets. Never expose these as public config.
    supabaseUrl: process.env.NUXT_SUPABASE_URL ?? '',
    supabaseServiceRoleKey: process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY ?? '',
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? '/api/v1',
    },
  },
  nitro: {
    // This app only deploys to Cloudflare Workers, so make every build
    // (nuxt build, build:cloudflare, CI defaults) emit the worker preset.
    preset: 'cloudflare_module',
    // Keep the runtime-variable names aligned with the Cloudflare Worker config.
    // Nitro defaults to NITRO_, whereas Nuxt documents and this project use NUXT_.
    envPrefix: 'NUXT_',
    prerender: { autoSubfolderIndex: false },
    experimental: { tasks: true },
    // Cloudflare Cron runs in UTC: 01:00 UTC is 09:00 in Taiwan (UTC+8).
    scheduledTasks: { '0 1 * * *': ['sync'] },
    cloudflare: {
      // Always emit .output/server/wrangler.json so deploy:cloudflare works
      // everywhere, not only when Nitro detects Cloudflare's build env.
      deployConfig: true,
      wrangler: {
        name: 'taiwan-hub',
        compatibility_flags: ['nodejs_compat'],
        // Fires the 'sync' scheduled task (01:00 UTC = 09:00 Taiwan).
        triggers: { crons: ['0 1 * * *'] },
      },
    },
  },
})
