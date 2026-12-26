// Money is counted in quarters throughout, as on the real machine.
import { PAIRS, boardReturn } from './board'

export const QUARTER_CENTS = 25
/** The real machine took up to 20 quarters on each pair. */
export const MAX_BET = 20

/** Quarters on each of the ten pairs. */
export type Slip = readonly number[]
export const emptySlip = (): number[] => PAIRS.map(() => 0)
export const slipTotal = (slip: Slip): number => slip.reduce((a, b) => a + b, 0)
/** Prices are "for one": a winning quarter at 15 gets 15 quarters back, itself included. */
export const slipPays = (slip: Slip, pays: readonly number[], winner: number): number => slip[winner]! * pays[winner]!
/** What the house can expect to keep of this slip. Which pairs it is on makes no difference. */
export const slipCost = (slip: Slip, pays: readonly number[]): number => slipTotal(slip) * (1 - boardReturn(pays))
