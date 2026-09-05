import { loadCatalog } from '../utils/catalog'
import { cloudflareEnv, serverRuntimeConfig } from '../utils/runtime'

export default defineEventHandler((event) => {
  return loadCatalog(serverRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context)))
})
