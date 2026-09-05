export default defineEventHandler((event) => {
  const { apiOrigin, adminSyncToken } = useRuntimeConfig(event)
  return $fetch(`${apiOrigin}/api/v1/admin/sync`, {
    method: 'POST',
    headers: adminSyncToken ? { authorization: `Bearer ${adminSyncToken}` } : { 'x-local-admin': 'true' },
  })
})
