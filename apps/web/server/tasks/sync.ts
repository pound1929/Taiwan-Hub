import { syncCatalog } from '../utils/catalog'
import { cloudflareEnv, supabaseRuntimeConfig } from '../utils/runtime'

export default defineTask({
  meta: { name: 'sync', description: 'Collect the public activity listings and save them to Supabase.' },
  async run({ context }) {
    return syncCatalog(supabaseRuntimeConfig(useRuntimeConfig(), cloudflareEnv(context)))
  },
})
