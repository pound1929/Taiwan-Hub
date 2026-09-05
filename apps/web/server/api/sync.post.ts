import { syncCatalog } from '../utils/catalog'

export default defineEventHandler((event) => {
  return syncCatalog(useRuntimeConfig(event))
})
