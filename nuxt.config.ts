import { readFileSync } from 'node:fs'

// the newest release in the changelog is when the site last changed
const updated = readFileSync(new URL('./CHANGELOG.md', import.meta.url), 'utf8').match(/^## \[[\d.]+\] - (\d{4}-\d{2}-\d{2})/m)![1]!

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt'
  ],

  ssr: false,

  devtools: {
    enabled: true
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      // inline so the first paint is dark even before any stylesheet arrives
      bodyAttrs: { style: 'background-color: #0a0a0a' },
      title: 'Two-Bit Downs',
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      // titles, descriptions and canonical links are per page: app/utils/seo.ts
      meta: [
        { name: 'author', content: 'Metaincognita' },
        { property: 'og:site_name', content: 'Two-Bit Downs' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:image', content: 'https://horserace.metaincognita.com/og-image.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Two-Bit Downs: five toy horses race around a worn 1990s casino table. All the math the casino hides.' },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://horserace.metaincognita.com/og-image.png' },
        { name: 'twitter:image:alt', content: 'Two-Bit Downs: five toy horses race around a worn 1990s casino table. All the math the casino hides.' }
      ]
    }
  },

  css: ['~/assets/css/main.css'],

  colorMode: {
    preference: 'dark',
    fallback: 'dark'
  },

  spaLoadingTemplate: true,

  runtimeConfig: { updated },

  compatibilityDate: '2025-01-15',

  nitro: {
    preset: 'netlify_static',
    // Belt-and-suspenders: these routes are also linked from the nav/index so
    // the crawler finds them, but list them explicitly so each prerenders to
    // its own HTML (and the CSP-hash script covers them).
    prerender: {
      routes: [
        '/sitemap.xml',
        '/llms.txt',
        '/race',
        '/lab',
        '/learn',
        '/learn/board',
        '/learn/due',
        '/learn/long-shots',
        '/learn/form',
        '/learn/glossary',
        '/story',
        '/history',
        '/trophies'
      ]
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  icon: {
    clientBundle: {
      // Nuxt UI's Modal names its close icon in its own config, where `scan` can't see it
      icons: ['lucide:x'],
      scan: true
    }
  }
})
