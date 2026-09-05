import { sessionCookieName, sessionCookieOptions } from '../../utils/session'

export default defineEventHandler((event) => {
  deleteCookie(event, sessionCookieName(event), sessionCookieOptions(event))
  return { authenticated: false }
})
