type WorkerEnv = Record<string, string | undefined>

export type ServerConfig = {
  supabaseUrl: string
  supabaseServiceRoleKey: string
  adminPasswordHash: string
}

export function serverRuntimeConfig(runtimeConfig: ServerConfig, env?: WorkerEnv): ServerConfig {
  return {
    supabaseUrl: env?.NUXT_SUPABASE_URL ?? runtimeConfig.supabaseUrl,
    supabaseServiceRoleKey: env?.NUXT_SUPABASE_SERVICE_ROLE_KEY ?? runtimeConfig.supabaseServiceRoleKey,
    adminPasswordHash: env?.NUXT_ADMIN_PASSWORD_HASH ?? runtimeConfig.adminPasswordHash,
  }
}

export function cloudflareEnv(context: unknown): WorkerEnv | undefined {
  return (context as { cloudflare?: { env?: WorkerEnv } } | undefined)?.cloudflare?.env
}
