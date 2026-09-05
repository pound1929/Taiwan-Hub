import { syncCatalog } from '../utils/catalog'
import { cloudflareEnv, supabaseRuntimeConfig } from '../utils/runtime'

export default defineEventHandler((event) => {
  return syncCatalog(supabaseRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context)))
})
