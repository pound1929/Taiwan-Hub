import { syncCatalog } from '../utils/catalog'

export default defineTask({
  meta: { name: 'sync', description: 'Collect the public activity listings and save them to Supabase.' },
  async run() {
    return syncCatalog(useRuntimeConfig())
  },
})
