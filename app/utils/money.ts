import { QUARTER_CENTS } from '~/engine/bets'

/** Quarters as dollars: 5 → "$1.25". */
export const dollars = (quarters: number): string => (Math.abs(quarters) * QUARTER_CENTS / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
/** The same without empty cents: 80 → "$20". */
export const short = (quarters: number): string => dollars(quarters).replace('.00', '')
export const signed = (quarters: number): string => `${quarters < -0.02 ? '−' : quarters > 0.02 ? '+' : ''}${dollars(quarters)}`
/** 0.043 → "1 in 23". */
export const oneIn = (chance: number): string => `1 in ${(1 / chance).toLocaleString('en-US', { maximumFractionDigits: 1 / chance < 10 ? 1 : 0 })}`

/** What you walk in with, and what you could walk out with, in quarters. */
export const BRING = 80
export const GOALS = [100, 120, 160] as const
export const DEFAULT_GOAL = 120
/** What the goal table and the regulars bet on each race. */
export const USUAL_BET = 4
