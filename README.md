<p align="center">
  <img src="public/og-image.png" alt="Two-Bit Downs: five toy horses race around a worn 1990s casino table" width="820">
</p>

[![CI](https://github.com/cschweda/metaincognita-horserace/actions/workflows/ci.yml/badge.svg?branch=staging)](https://github.com/cschweda/metaincognita-horserace/actions/workflows/ci.yml)
![Nuxt 4](https://img.shields.io/badge/Nuxt-4-00DC82)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6)
![License: MIT](https://img.shields.io/badge/license-MIT-1f6feb)

# Two-Bit Downs

Five toy horses run around a table. You bet pretend quarters on which two finish first and second. It is a free, playable tribute to the mechanical horse-race machines of old Las Vegas, with the true odds on show. Part of [Metaincognita](https://metaincognita.com).

**No real money, no account, no tracking.** Your session stays in your own browser.

![A race in the Back Lounge](docs/screenshots/race.png)

## What's in it

- **The race.** Ten pairs to bet on, 25¢ to $5 each, prices from 2 to 200. The winner is drawn after the last bet, and nothing in the running hints at it until the final stretch. Second place sometimes takes a photo.
- **Two games.** Classic follows the casino's table. Racing Form is our own: twelve lasting horses with records and habits, wet and dry tracks, win, place, quinella and exacta bets, and a crowd whose prices can be wrong. At a 15% cut, backing the horse that suits the day gets back about 99¢ of each dollar; backing last week's winner, about 69¢.
- **Four rooms.** The Back Lounge, 1994 (loud carpet, tired brass, dead bulbs), Neon Mile, Pyramid Stakes with camels, and Crosstown Cabs with taxis. Only the look changes.
- **The house's cut is yours to choose.** 6%, 10%, 15% or 20%, spanning the kindest new machine and the worst old one that was measured.
- **Money that means something.** Bring $20, pick a goal, and see your chance of making it beside your chance of going broke. When you go home, you see how much was the house's cut and how much was luck.
- **X-ray.** How often each pair really comes in.
- **The rail.** Marge bets favorites, Big Sal bets long shots, Dot has a lucky number and Vern bets on whoever is due. Watch how that goes.
- **Race Lab.** Betting systems for both games, up to 14 million races, in your browser.
- **Lessons, glossary, story, race history and trophies.**

| | |
|---|---|
| ![Choosing a room](docs/screenshots/rooms.png) | ![Race Lab](docs/screenshots/lab.png) |
| ![Pyramid Stakes](docs/screenshots/pyramid.png) | ![The story](docs/screenshots/story.png) |

## Learn the game

**A short history.** Sigma, a Japanese company, brought out its horse-race table in 1985: five mechanical horses, up to ten players, quarters only. As the Strip took on themes, Luxor raced camels, New York-New York raced taxis and Caesars Palace had chariots. The tables were slow and took the room of a bank of slots, so casinos pulled them out. The MGM Grand's went in 2018. The last original, first at the New Frontier and later at The D, moved to the Golden Gate in June 2026, with a parade. By then a new version was already running at the Four Queens. The app's Story page tells it in full, with sources.

**Good to know**

- 15 "for one" means 15 coins back *including* yours. 15 "to one" would be 16.
- In Classic, nothing you know about a horse helps. The real machine's horses had no form.
- The prices give the house's cut away. Hardly anyone at the table does the sum.
- At a real track, long shots are worse bets than favorites. Here they cost exactly the same.

**Variations.** The new machines take bets from 25¢ to $5 and can be set to return 86% to 94%. The 6% cut here is their kindest setting.

## The math

Every pair's chance is its price turned upside down, less the same cut for all ten:

```
return      = 1 ÷ (the sum of 1 ÷ price over all ten pairs)
chance      = return ÷ price
```

So no pair is a better bet than another. It is how the [Wizard of Odds](https://wizardofodds.com/games/derby/) measured the real machines, which kept between about 10% and 20%.

Prices are whole numbers, so each board is adjusted until its return is within 0.2 points of the chosen cut. The tests check that on 12,000 boards, compare 200,000 draws with the stated chances, and check that the order of running before the stretch says nothing about the result.

Live races use the browser's cryptographic random numbers.

## Running it

Node 22 and pnpm 10.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # lint, types, tests
pnpm generate     # the static site, in dist/
pnpm smoke:csp    # boots dist/ under the production security headers
pnpm og           # redraws the share picture
```

Work goes to `staging`; `main` is what is live. `netlify.toml` holds the build and the security headers.

## Where things are

| Folder | What |
|---|---|
| `app/engine` | boards, the draw, the running of a race, betting plans, simulation; no browser code |
| `app/stores` | the session and the trophies, saved in localStorage |
| `app/utils/*Art.ts` | the rooms, the table and the racers, drawn on a canvas |
| `app/pages` | the pages |
| `tests` | engine, session and page-data tests |

## Credits

The casino crowd is a recording; see [public/audio/CREDITS.md](public/audio/CREDITS.md). Every other sound and all the art are made in code. Fonts: Bungee, Shrikhand and Orbitron, under the SIL Open Font License.

An original educational simulator. Not connected to Sigma or to any casino. MIT licensed.
