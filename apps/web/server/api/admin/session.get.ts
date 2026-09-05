import { cloudflareEnv, serverRuntimeConfig } from '../../utils/runtime'
import { isValidSessionToken, sessionCookieName } from '../../utils/session'

// Read-only probe for the navigation middleware. It never reveals whether the
// deployment is configured, only whether this request carries a valid session.
export default defineEventHandler(async (event) => {
  const config = serverRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context))
  return { authenticated: await isValidSessionToken(config.adminPasswordHash, getCookie(event, sessionCookieName(event))) }
})
