import type { H3Event } from 'h3'

// The admin secret is a generated high-entropy token, not a human-chosen password,
// so a plain SHA-256 digest is enough: there is no low-entropy guess space to protect.
// Cloudflare Workers also cap CPU time per request, which rules out a deliberately
// slow KDF here. Switching to human-chosen passwords would require PBKDF2/Argon2
// and a re-check of the Worker CPU limit.
const SESSION_DOMAIN = 'taiwan-hub/admin-session/v1'
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

const encoder = new TextEncoder()

function base64url(value: ArrayBuffer | Uint8Array) {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64url(value: string) {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(value.length / 4) * 4, '=')
  return Uint8Array.from(atob(padded), (character) => character.codePointAt(0) ?? 0)
}

function constantTimeEqual(left: string, right: string) {
  const a = encoder.encode(left)
  const b = encoder.encode(right)
  if (a.length !== b.length) return false
  let difference = 0
  for (const [index, byte] of a.entries()) difference |= byte ^ (b[index] ?? 0)
  return difference === 0
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function verifyAdminSecret(secret: string, expectedHash: string) {
  if (!secret || !expectedHash) return false
  return constantTimeEqual(await sha256Hex(secret), expectedHash.trim().toLowerCase())
}

// The signing key is derived from the stored hash, so rotating the admin secret
// invalidates every outstanding session without a second secret to keep in sync.
async function sign(adminPasswordHash: string, payload: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(adminPasswordHash), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return base64url(await crypto.subtle.sign('HMAC', key, encoder.encode(`${SESSION_DOMAIN}.${payload}`)))
}

export async function createSessionToken(adminPasswordHash: string, now = Date.now()) {
  const payload = base64url(encoder.encode(JSON.stringify({ exp: Math.floor(now / 1000) + SESSION_TTL_SECONDS })))
  return `${payload}.${await sign(adminPasswordHash, payload)}`
}

export async function isValidSessionToken(adminPasswordHash: string, token: string | undefined, now = Date.now()) {
  if (!adminPasswordHash || !token) return false
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  if (!constantTimeEqual(signature, await sign(adminPasswordHash, payload))) return false
  try {
    const { exp } = JSON.parse(new TextDecoder().decode(fromBase64url(payload))) as { exp?: number }
    return typeof exp === 'number' && exp * 1000 > now
  } catch {
    return false
  }
}

// __Host- requires Secure, which local http development cannot set. The name is
// therefore tied to the scheme: production is always https, development always http.
export function sessionCookieName(event: H3Event) {
  return getRequestURL(event).protocol === 'https:' ? '__Host-th_admin' : 'th_admin'
}

export function sessionCookieOptions(event: H3Event) {
  return {
    httpOnly: true,
    secure: getRequestURL(event).protocol === 'https:',
    sameSite: 'lax' as const,
    path: '/',
  }
}
