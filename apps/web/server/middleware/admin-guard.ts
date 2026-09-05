import { cloudflareEnv, serverRuntimeConfig } from '../utils/runtime'
import { isValidSessionToken, sessionCookieName } from '../utils/session'

// The scheduled sync runs as a Nitro task and never travels over HTTP, so it is
// unaffected by this guard.
const PROTECTED_ENDPOINTS = ['/api/sync']
const PROTECTED_PAGES = ['/management']

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname
  const isEndpoint = PROTECTED_ENDPOINTS.includes(path)
  if (!isEndpoint && !PROTECTED_PAGES.includes(path)) return

  const config = serverRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context))
  if (!config.adminPasswordHash) {
    throw createError({ statusCode: 503, statusMessage: 'Admin access is not configured.' })
  }
  if (await isValidSessionToken(config.adminPasswordHash, getCookie(event, sessionCookieName(event)))) return

  if (isEndpoint) throw createError({ statusCode: 401, statusMessage: 'Authentication required.' })
  return sendRedirect(event, `/admin/login?redirect=${encodeURIComponent(path)}`, 302)
})
