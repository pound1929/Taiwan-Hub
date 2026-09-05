import { loadCatalog } from '../utils/catalog'

export default defineEventHandler((event) => {
  return loadCatalog(useRuntimeConfig(event))
})
