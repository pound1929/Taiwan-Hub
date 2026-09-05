import { syncCatalog } from '../utils/catalog'

export default defineTask({
  meta: { name: 'sync', description: 'Collect the public activity listings and save them to Supabase.' },
  async run({ context }) {
    const runtimeConfig = useRuntimeConfig()
    const env = (context.cloudflare as { env?: Record<string, string | undefined> } | undefined)?.env
    return syncCatalog({
      ...runtimeConfig,
      supabaseUrl: env?.NUXT_SUPABASE_URL ?? runtimeConfig.supabaseUrl,
      supabaseServiceRoleKey: env?.NUXT_SUPABASE_SERVICE_ROLE_KEY ?? runtimeConfig.supabaseServiceRoleKey,
    })
  },
})
