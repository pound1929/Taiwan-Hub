import { loadCatalog } from '../utils/catalog'
import { cloudflareEnv, supabaseRuntimeConfig } from '../utils/runtime'

export default defineEventHandler((event) => {
  return loadCatalog(supabaseRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context)))
})
