// What search engines, link previews and AI assistants are told about each page.
// One table feeds the page tags, the sitemap and llms.txt, so they can't disagree.
export const SITE = 'https://horserace.metaincognita.com'
export const SITE_NAME = 'Two-Bit Downs'
const FIRST_PUBLISHED = '2026-12-26'

export interface PageInfo {
  title: string
  /** 160 characters at most: search results cut off the rest. */
  description: string
  /** Shows only the visitor's own play, so there is nothing for a searcher to find. */
  personal?: true
}

export const PAGES: Record<string, PageInfo> = {
  '/': { title: 'Two-Bit Downs: the mechanical horse race, free', description: 'Bet pretend quarters on five toy horses, like the mechanical racing tables of old Las Vegas. See the true odds, the house\'s cut and the story behind them.' },
  '/race/': { title: 'Race five toy horses for pretend quarters', description: 'Pick the two that finish first and second, in either order. Turn on the X-ray at any time to see how often each pair really comes in.' },
  '/lab/': { title: 'Race Lab: test seven ways to pick a winner', description: 'Favorites, long shots, lucky numbers, whoever is due: run hundreds of thousands of races and see what every betting system pays back.' },
  '/learn/': { title: 'Learn how mechanical horse racing works', description: 'Short, plain-English lessons on the casino horse race: how to read the odds board, why no horse is due, and what long shots cost.' },
  '/learn/board/': { title: 'How to read the odds board and find the house edge', description: 'The board on a mechanical horse race gives away the house\'s cut. How to work it out in a minute, with a real board from a Laughlin casino.' },
  '/learn/due/': { title: 'No horse is ever due', description: 'A pair that hasn\'t come in for forty races is no likelier in the next one. Two hundred thousand races put it to the test.' },
  '/learn/long-shots/': { title: 'Favorites or long shots: which bet is better?', description: 'Every pair on the board costs the same per dollar. What changes is the ride: how often you win, and how long you can go without.' },
  '/learn/form/': { title: 'How to read a racing form, with toy horses', description: 'Distance, track and recent finishes: what the form tells you, what the crowd gets wrong, and how much reading it is really worth.' },
  '/learn/glossary/': { title: 'Horse race glossary in plain English', description: 'Quinella, for one, house edge, takeout, photo finish and the other words you hear around a mechanical horse race, each explained simply.' },
  '/story/': { title: 'The story of the mechanical horse race', description: 'How a 1985 table of toy horses from Japan became a Las Vegas favorite, why the casinos took it out, and how it came back.' },
  '/history/': { title: 'Your races', description: 'Every race of your session: what you bet, what came in and what it paid. Kept only in your own browser.', personal: true },
  '/trophies/': { title: 'Your trophies', description: 'Trophies for trying things and learning how the race works. None needs a bigger bet.', personal: true }
}

const withSlash = (path: string): string => path.endsWith('/') ? path : `${path}/`

export interface PageSeo extends PageInfo { url: string }

/** What to say about an address, or null when it isn't one of our pages. */
export function pageSeo(path: string): PageSeo | null {
  const key = withSlash(path)
  const page = PAGES[key]
  return page ? { ...page, url: SITE + key } : null
}

/** Pages a searcher could want. */
export function publicUrls(): string[] {
  return Object.entries(PAGES).filter(([, p]) => !p.personal).map(([path]) => SITE + path)
}

/** schema.org facts: the site, who makes it, and this page. */
export function structuredData(page: PageSeo, updated: string): object {
  const maker = { '@type': 'Organization', '@id': 'https://metaincognita.com/#organization', 'name': 'Metaincognita', 'url': 'https://metaincognita.com/' }
  const app = {
    '@type': 'WebApplication',
    '@id': `${SITE}/#app`,
    'name': SITE_NAME,
    'url': `${SITE}/`,
    'description': PAGES['/']!.description,
    'applicationCategory': 'EducationalApplication',
    'operatingSystem': 'Any',
    'browserRequirements': 'Requires JavaScript',
    'isAccessibleForFree': true,
    'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' },
    'image': `${SITE}/og-image.png`,
    'datePublished': FIRST_PUBLISHED,
    'dateModified': updated,
    'author': { '@id': maker['@id'] },
    'publisher': { '@id': maker['@id'] }
  }
  const web = {
    '@type': 'WebPage',
    '@id': `${page.url}#webpage`,
    'url': page.url,
    'name': page.title,
    'description': page.description,
    'inLanguage': 'en',
    'dateModified': updated,
    'isPartOf': { '@id': app['@id'] },
    'author': { '@id': maker['@id'] }
  }
  return { '@context': 'https://schema.org', '@graph': [maker, app, web] }
}

export function sitemapXml(): string {
  const urls = publicUrls().map(u => `  <url><loc>${u}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/** A plain-text guide to the site for AI assistants (llmstxt.org). */
export function llmsTxt(): string {
  const line = (path: string): string => `- [${PAGES[path]!.title}](${SITE}${path}): ${PAGES[path]!.description}`
  const lessons = Object.keys(PAGES).filter(p => p.startsWith('/learn/') && p !== '/learn/')
  return `# ${SITE_NAME}

> A free, browser-based version of the mechanical horse-race tables found in casinos from 1985 on: five toy horses, ten pairs to bet on, pretend quarters. The true odds and the house's cut are always on show. No real money is wagered and there is no account. It is part of the Metaincognita casino simulators.

Two-Bit Downs is an educational tool, not a gambling product. The bet is a quinella: which two of five horses finish first and second, in either order. A board's return can be read from its prices as 1 divided by the sum of 1/price, and it is the same for every pair on the board.

## Pages

${['/', '/race/', '/lab/', '/story/', '/learn/'].map(line).join('\n')}

## Lessons

${lessons.map(line).join('\n')}

## Optional

- [Metaincognita](https://metaincognita.com): the suite of casino simulators this belongs to
`
}
