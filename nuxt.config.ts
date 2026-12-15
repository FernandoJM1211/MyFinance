// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

const isDev = process.env.NODE_ENV !== 'production'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',

  modules: ['@nuxt/fonts', '@nuxt/eslint', 'nuxt-auth-utils', 'nuxt-security'],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  devtools: { enabled: false },

  // Aplikasi pribadi (noindex): dirender di browser saja. Lihat docs/08 K-05.
  ssr: false,

  // Hanya helper server (sesi tersegel + hash scrypt). Endpoint sesi dibuat sendiri.
  auth: { serverUtilsOnly: true },

  fonts: {
    families: [{ name: 'Plus Jakarta Sans', provider: 'google', weights: [400, 500, 600, 700] }],
  },

  app: {
    head: {
      htmlAttrs: { lang: 'id', class: 'bg-bg' },
      title: 'MyFinance',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'robots', content: 'noindex, nofollow' },
        { name: 'theme-color', content: '#0E0E12' },
        { name: 'color-scheme', content: 'dark' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'apple-mobile-web-app-title', content: 'MyFinance' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  // Rahasia hanya di sini (bukan `public`). Diisi lewat env NUXT_*.
  runtimeConfig: {
    googleSaEmail: '',
    googleSaPrivateKey: '',
    spreadsheetId: '',
    gmailUser: '',
    gmailAppPassword: '',
    appUrl: '',
    setupToken: '',
    // `sheets` (produksi) | `lokal` (file JSON di .data/, khusus development).
    dataDriver: 'sheets',
    session: {
      // Cookie 7 hari. Batas absolut 7 hari sejak login dicek di server (loginAt).
      maxAge: 60 * 60 * 24 * 7,
      cookie: { sameSite: 'lax', httpOnly: true, secure: !isDev },
    },
    public: {},
  },

  security: {
    headers: {
      contentSecurityPolicy: {
        'default-src': ["'self'"],
        'base-uri': ["'none'"],
        'object-src': ["'none'"],
        'frame-ancestors': ["'none'"],
        'form-action': ["'self'"],
        'img-src': ["'self'", 'data:'],
        'font-src': ["'self'", 'data:'],
        'style-src': ["'self'", "'unsafe-inline'"],
        'script-src': ["'self'", "'strict-dynamic'", "'nonce-{{nonce}}'"],
        'connect-src': isDev ? ["'self'", 'ws:', 'wss:'] : ["'self'"],
        'upgrade-insecure-requests': !isDev,
      },
      strictTransportSecurity: isDev ? false : { maxAge: 31536000, includeSubdomains: true },
      xFrameOptions: 'DENY',
      xContentTypeOptions: 'nosniff',
      referrerPolicy: 'strict-origin-when-cross-origin',
      permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
      crossOriginEmbedderPolicy: isDev ? false : 'credentialless',
    },
    // Rate limit dasar per IP (memori per instance). Pembatasan login/PIN yang
    // sesungguhnya disimpan di sheet `keamanan` (lihat server/utils/auth.ts).
    rateLimiter: isDev ? false : { tokensPerInterval: 150, interval: 60_000 },
    removeLoggers: false,
    // CSRF ditangani sendiri: cookie sameSite=lax + cek header Origin (server/middleware/01.origin.ts).
    csrf: false,
    corsHandler: false,
    requestSizeLimiter: { maxRequestSizeInBytes: 64_000, maxUploadFileRequestInBytes: 64_000 },
    xssValidator: false,
  },

  routeRules: {
    '/api/**': { headers: { 'Cache-Control': 'no-store' } },
  },

  typescript: {
    strict: true,
  },
})
