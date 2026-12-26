import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { llmsTxt, PAGES, pageSeo, publicUrls, sitemapXml, SITE, structuredData } from '../app/utils/seo'
import { LESSONS } from '../app/utils/trophies'

describe('what search engines are told', () => {
  it('has a page behind every entry, and fits the search results', () => {
    for (const [path, p] of Object.entries(PAGES)) {
      const name = path.replace(/^\/|\/$/g, '') || 'index'
      expect(existsSync(`app/pages/${name}.vue`) || existsSync(`app/pages/${name}/index.vue`), path).toBe(true)
      expect(p.description.length, path).toBeLessThanOrEqual(160)
      expect(p.title.length, path).toBeLessThanOrEqual(65)
    }
  })
  it('builds every listed page ahead of time', () => {
    const config = readFileSync('nuxt.config.ts', 'utf8')
    for (const path of Object.keys(PAGES)) if (path !== '/') expect(config).toContain(`'${path.slice(0, -1)}'`)
  })
  it('keeps personal pages out of the sitemap', () => {
    expect(sitemapXml()).toContain(`${SITE}/story/`)
    expect(publicUrls().some(u => u.includes('history'))).toBe(false)
    expect(pageSeo('/nowhere')).toBeNull()
    expect(pageSeo('/race')!.url).toBe(`${SITE}/race/`)
    expect(JSON.stringify(structuredData(pageSeo('/')!, '2026-12-26'))).toContain('Two-Bit Downs')
    for (const l of LESSONS) expect(llmsTxt()).toContain(`${l}/`)
  })
})
