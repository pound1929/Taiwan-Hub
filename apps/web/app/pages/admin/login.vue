<script setup lang="ts">
const route = useRoute()
const secret = ref('')
const error = ref('')
const isSubmitting = ref(false)

// Only same-origin absolute paths are honoured, so ?redirect= cannot be used to
// bounce a signed-in operator to another site.
const redirectTarget = computed(() => {
  const target = route.query.redirect
  return typeof target === 'string' && /^\/(?!\/)/.test(target) ? target : '/management'
})

async function submit() {
  isSubmitting.value = true
  error.value = ''
  try {
    await $fetch('/api/admin/login', { method: 'POST', body: { secret: secret.value } })
    secret.value = ''
    await navigateTo(redirectTarget.value)
  } catch (cause) {
    error.value = (cause as { data?: { message?: string } })?.data?.message ?? '登入失敗，請稍後再試。'
  } finally {
    isSubmitting.value = false
  }
}

useHead({ title: '管理登入｜Taiwan Lifestyle' })
definePageMeta({ layout: 'default' })
</script>

<template>
  <main id="main-content" class="login-page shell">
    <div class="login-card">
      <p class="eyebrow">OPERATIONS</p>
      <h1>管理登入</h1>
      <p class="login-lede">同步與來源管理僅限營運人員使用。</p>
      <!-- method="post" so a submit landing before hydration cannot put the
           secret in the URL and the browser history the way a GET form would. -->
      <form method="post" @submit.prevent="submit">
        <label class="login-field" for="admin-secret">管理金鑰</label>
        <input
          id="admin-secret"
          v-model="secret"
          type="password"
          name="admin-secret"
          autocomplete="current-password"
          required
          :aria-describedby="error ? 'login-error' : undefined"
        >
        <p v-if="error" id="login-error" class="notice notice-error" role="alert">{{ error }}</p>
        <button class="button button-primary" type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? '驗證中…' : '登入' }}
        </button>
      </form>
    </div>
  </main>
</template>
