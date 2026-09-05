import { syncCatalog } from '../utils/catalog'
import { cloudflareEnv, serverRuntimeConfig } from '../utils/runtime'

export default defineTask({
  meta: { name: 'sync', description: 'Collect the public activity listings and save them to Supabase.' },
  async run({ context }) {
    return syncCatalog(serverRuntimeConfig(useRuntimeConfig(), cloudflareEnv(context)))
  },
})
