import { loadCatalog } from '../utils/catalog'

export default defineEventHandler(() => {
  return loadCatalog(useRuntimeConfig())
})
