import { syncCatalog } from '../utils/catalog'
import { cloudflareEnv, serverRuntimeConfig } from '../utils/runtime'

export default defineEventHandler((event) => {
  return syncCatalog(serverRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context)))
})
