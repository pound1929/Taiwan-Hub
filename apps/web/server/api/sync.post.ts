export default defineEventHandler(() =>
  $fetch('http://127.0.0.1:8082/api/v1/admin/sync', {
    method: 'POST',
    headers: { 'x-local-admin': 'true' },
  }),
)
