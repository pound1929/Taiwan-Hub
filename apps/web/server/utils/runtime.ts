type WorkerEnv = Record<string, string | undefined>

export function supabaseRuntimeConfig(runtimeConfig: { supabaseUrl: string; supabaseServiceRoleKey: string }, env?: WorkerEnv) {
  return {
    ...runtimeConfig,
    supabaseUrl: env?.NUXT_SUPABASE_URL ?? runtimeConfig.supabaseUrl,
    supabaseServiceRoleKey: env?.NUXT_SUPABASE_SERVICE_ROLE_KEY ?? runtimeConfig.supabaseServiceRoleKey,
  }
}

export function cloudflareEnv(context: unknown): WorkerEnv | undefined {
  return (context as { cloudflare?: { env?: WorkerEnv } } | undefined)?.cloudflare?.env
}
