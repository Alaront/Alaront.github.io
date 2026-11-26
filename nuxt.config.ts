const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://alaront.github.io'
const isStaging = process.env.NUXT_PUBLIC_ENV === 'staging'
const sitemapLastmod = new Date().toISOString()
const projectImages = [
  '/projects/pobeda.jpg',
  '/projects/motherbear.jpg',
  '/projects/tom-tailor.jpg',
  '/projects/kiko-milano.jpg',
  '/projects/tglabs.jpg',
  '/projects/kart-apple.jpg',
  '/projects/progressive-media.jpg',
  '/projects/travelask.jpg',
  '/projects/silkway.jpg',
  '/projects/tg-mini-app.jpg',
].map((loc) => ({ loc: `${siteUrl}${loc}` }))

export default defineNuxtConfig({
  compatibilityDate: '2026-11-05',
  ssr: true,
  modules: [
    '@nuxt/eslint',
    '@nuxtjs/i18n',
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    'nuxt-schema-org',
  ],
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
  },
  components: [
    {
      path: '~/components',
      pathPrefix: false,
    },
  ],
  runtimeConfig: {
    public: {
      siteUrl,
      env: isStaging ? 'staging' : 'production',
      ymId: '',
      yandexVerification: '',
      googleVerification: '',
    },
  },
  site: {
    url: siteUrl,
    name: 'Alaront Portfolio',
    defaultLocale: 'en',
    trailingSlash: true,
  },
  i18n: {
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false,
    langDir: 'locales',
    locales: [
      { code: 'en', language: 'en-US', file: 'en.json', name: 'English' },
      { code: 'ru', language: 'ru-RU', file: 'ru.json', name: 'Русский' },
    ],
    baseUrl: siteUrl,
  },
  robots: isStaging
    ? { disallow: ['/'], sitemap: [], credits: false, metaTag: false }
    : { allow: ['/'], sitemap: ['/sitemap.xml'], credits: false },
  sitemap: {
    autoI18n: false,
    includeAppSources: false,
    urls: [
      {
        loc: '/',
        lastmod: sitemapLastmod,
        alternatives: [
          { hreflang: 'en', href: `${siteUrl}/` },
          { hreflang: 'ru', href: `${siteUrl}/ru/` },
          { hreflang: 'x-default', href: `${siteUrl}/` },
        ],
        images: projectImages,
      },
      {
        loc: '/ru/',
        lastmod: sitemapLastmod,
        alternatives: [
          { hreflang: 'en', href: `${siteUrl}/` },
          { hreflang: 'ru', href: `${siteUrl}/ru/` },
          { hreflang: 'x-default', href: `${siteUrl}/` },
        ],
        images: projectImages,
      },
    ],
    xsl: false,
    credits: false,
  },
  schemaOrg: {
    defaults: false,
  },
  typescript: {
    strict: true,
  },
  hooks: {
    'pages:extend'(pages) {
      if (process.env.NODE_ENV === 'production') {
        const devPage = pages.findIndex((page) =>
          page.path.startsWith('/__dev'),
        )
        if (devPage !== -1) pages.splice(devPage, 1)
      }
    },
  },
  nitro: {
    prerender: {
      routes: ['/', '/ru', '/sitemap.xml'],
      crawlLinks: true,
    },
  },
  css: [
    '~/assets/css/tokens.css',
    '~/assets/css/main.css',
    '~/assets/css/screens.css',
  ],
})
