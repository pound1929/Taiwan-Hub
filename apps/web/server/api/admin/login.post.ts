import { cloudflareEnv, serverRuntimeConfig } from '../../utils/runtime'
import { SESSION_TTL_SECONDS, createSessionToken, sessionCookieName, sessionCookieOptions, verifyAdminSecret } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const config = serverRuntimeConfig(useRuntimeConfig(event), cloudflareEnv(event.context))
  if (!config.adminPasswordHash) {
    throw createError({ statusCode: 503, statusMessage: 'Service Unavailable', message: '尚未設定管理金鑰。請先設定 NUXT_ADMIN_PASSWORD_HASH。' })
  }

  const body = await readBody<{ secret?: unknown }>(event)
  const secret = typeof body?.secret === 'string' ? body.secret : ''
  if (!(await verifyAdminSecret(secret, config.adminPasswordHash))) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '管理金鑰不正確。' })
  }

  setCookie(event, sessionCookieName(event), await createSessionToken(config.adminPasswordHash), {
    ...sessionCookieOptions(event),
    maxAge: SESSION_TTL_SECONDS,
  })
  return { authenticated: true }
})
