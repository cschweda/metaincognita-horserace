// Ways of picking a pair. The regulars at the rail each swear by one, the goal table and
// the lab play them by the thousand, and they all cost the same per dollar.
import { PAIRS } from './board'
import type { Rng } from './rng'

export type PlanId = 'favorite' | 'middle' | 'longest' | 'number' | 'due' | 'random' | 'all'
export interface Plan { id: PlanId, name: string, about: string }
export const PLANS: readonly Plan[] = [
  { id: 'favorite', name: 'The favorite', about: 'The lowest price on the board, every race' },
  { id: 'middle', name: 'A middle price', about: 'The fifth lowest price of the ten' },
  { id: 'longest', name: 'The longest shot', about: 'The biggest price on the board, every race' },
  { id: 'number', name: 'Always 2-5', about: 'The same pair whatever it pays' },
  { id: 'due', name: 'Whoever is due', about: 'The pair that has gone longest without coming in' },
  { id: 'random', name: 'Eyes closed', about: 'Any pair, at random' },
  { id: 'all', name: 'All ten pairs', about: 'One tenth of the bet on each, so something always comes in' }
]
export const planById = (id: string): Plan => PLANS.find(p => p.id === id) ?? PLANS[0]!

const LUCKY = PAIRS.findIndex(p => p[0] === 2 && p[1] === 5)

function ranked(pays: readonly number[], place: number): number {
  return pays.map((pay, i) => ({ pay, i })).sort((a, b) => a.pay - b.pay || a.i - b.i)[place]!.i
}

/** `drought` is how many races ago each pair last came in. The pair picked, or null for all of them. */
export function pick(plan: PlanId, pays: readonly number[], drought: readonly number[], rng: Rng): number | null {
  switch (plan) {
    case 'favorite': return ranked(pays, 0)
    case 'middle': return ranked(pays, 4)
    case 'longest': return ranked(pays, 9)
    case 'number': return LUCKY
    case 'due': return drought.indexOf(Math.max(...drought))
    case 'random': return Math.floor(rng() * PAIRS.length)
    case 'all': return null
  }
}

export const freshDrought = (): number[] => PAIRS.map(() => 0)
export const nextDrought = (drought: readonly number[], winner: number): number[] => drought.map((d, i) => i === winner ? 0 : d + 1)
