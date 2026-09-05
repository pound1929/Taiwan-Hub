import { syncCatalog } from '../utils/catalog'

export default defineEventHandler(() => {
  return syncCatalog(useRuntimeConfig())
})
