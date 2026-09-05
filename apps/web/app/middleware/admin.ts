// Navigation UX only. The security boundary is server/middleware/admin-guard.ts;
// this exists so client-side navigation to /management does not render a shell
// the visitor is not allowed to act on.
export default defineNuxtRouteMiddleware(async (to) => {
  const requestFetch = useRequestFetch()
  const session = await requestFetch<{ authenticated: boolean }>('/api/admin/session').catch(() => ({ authenticated: false }))
  if (session.authenticated) return
  return navigateTo(`/admin/login?redirect=${encodeURIComponent(to.fullPath)}`)
})
