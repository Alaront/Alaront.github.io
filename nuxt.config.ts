export default defineNuxtConfig({
  compatibilityDate: '2026-11-05',
  ssr: true,
  modules: ['@nuxt/eslint'],
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
  },
  runtimeConfig: {
    public: {
      siteUrl: 'https://alaront.github.io',
      env: 'production',
      ymId: '',
      yandexVerification: '',
      googleVerification: '',
    },
  },
  nitro: {
    prerender: {
      routes: ['/', '/ru'],
      crawlLinks: true,
    },
  },
  css: ['~/assets/css/tokens.css', '~/assets/css/main.css'],
})
