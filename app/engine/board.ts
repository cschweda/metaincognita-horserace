// The odds board. Five horses make ten pairs, and the only bet is which pair comes
// in first and second, in either order (a "quinella").
//
// The board is the whole of the math. Every pair wins exactly as often as its price
// says, less the same cut for the house: chance = return ÷ price. The ten chances add
// up to 1, so the return can be read straight off the board as 1 ÷ (the sum of
// 1 ÷ price). That is how the Wizard of Odds measured the real machines, and it means
// no pair is ever a better bet than another.
import type { Rng } from './rng'

export const HORSES = [1, 2, 3, 4, 5] as const
export type Horse = typeof HORSES[number]
export type Pair = readonly [Horse, Horse]

/** In the order the real board lists them: 1-2, 1-3 … 4-5. */
export const PAIRS: readonly Pair[] = HORSES.flatMap((a, i) => HORSES.slice(i + 1).map(b => [a, b] as const))
export const pairName = (i: number): string => PAIRS[i]!.join('-')
export function pairIndex(a: Horse, b: Horse): number {
  return PAIRS.findIndex(p => p.includes(a) && p.includes(b))
}

/** The smallest and biggest prices on the real machines, for one coin and counting that coin. */
export const MIN_PAY = 2
export const MAX_PAY = 200

/** What the house keeps: the best and worst real machines, and two in between. */
export interface Cut { id: string, keep: number, name: string, about: string }
export const CUTS: readonly Cut[] = [
  { id: 'new', keep: 0.06, name: '6%', about: 'The kindest setting on the 2026 remake' },
  { id: 'hilton', keep: 0.10, name: '10%', about: 'About what the Las Vegas Hilton kept, the best measured' },
  { id: 'strip', keep: 0.15, name: '15%', about: 'About what Caesars, Luxor and Bally\'s kept' },
  { id: 'downtown', keep: 0.20, name: '20%', about: 'About what the Frontier and the D kept, the worst measured' }
]
export const DEFAULT_CUT = 'strip'
export const cutById = (id: string): Cut => CUTS.find(c => c.id === id) ?? CUTS.find(c => c.id === DEFAULT_CUT)!

const over = (pays: readonly number[]): number => pays.reduce((sum, p) => sum + 1 / p, 0)
/** The share of every bet this board pays back, whichever pair you pick. */
export const boardReturn = (pays: readonly number[]): number => 1 / over(pays)
/** How often each pair really comes in. */
export function boardChances(pays: readonly number[]): number[] {
  const sum = over(pays)
  return pays.map(p => 1 / p / sum)
}

/** Close enough to the setting: a fifth of a cent on the dollar. */
const NEAR = 0.002

/** Prices for the next race: five horses of different ability, priced to keep the house's cut. */
export function makeBoard(rng: Rng, keep: number): number[] {
  const want = 1 / (1 - keep)
  for (;;) {
    // ability, spread so that most boards have a clear favorite and a hopeless pair or two
    const w = HORSES.map(() => Math.exp(1.15 * Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())))
    const all = w.reduce((a, b) => a + b, 0)
    const share = w.map(x => x / all)
    const pays = PAIRS.map(([a, b]) => {
      const [p, q] = [share[a - 1]!, share[b - 1]!]
      const chance = p * q / (1 - p) + q * p / (1 - q)
      return Math.min(MAX_PAY, Math.max(MIN_PAY, Math.round((1 - keep) / chance)))
    })
    // whole-number prices miss the cut by a little: nudge one price at a time until they don't
    for (let step = 0; step < 60; step++) {
      const off = over(pays) - want
      if (Math.abs(1 / over(pays) - (1 - keep)) <= NEAR) return pays
      let [best, bestOff] = [-1, Math.abs(off)]
      const by = off > 0 ? 1 : -1
      for (let i = 0; i < pays.length; i++) {
        const next = pays[i]! + by
        if (next < MIN_PAY || next > MAX_PAY) continue
        const left = Math.abs(off - 1 / pays[i]! + 1 / next)
        if (left < bestOff) [best, bestOff] = [i, left]
      }
      if (best < 0) break
      pays[best]! += by
    }
  }
}
