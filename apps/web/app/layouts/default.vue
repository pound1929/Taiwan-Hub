<template>
  <a class="skip-link" href="#main-content">跳至主要內容</a>
  <header class="site-header">
    <NuxtLink class="brand" to="/" aria-label="Taiwan Lifestyle 首頁"><span class="brand-mark" aria-hidden="true">T</span><span>taiwan<br><em>lifestyle</em></span></NuxtLink>
    <nav class="site-nav" aria-label="主要導覽"><NuxtLink to="/">活動</NuxtLink><NuxtLink to="/management">管理</NuxtLink></nav>
  </header>
  <slot />
</template>
