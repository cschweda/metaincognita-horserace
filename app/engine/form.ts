// Racing Form: the same table, but the horses last. Twelve of them make up a stable, five
// run at a time, and each has an ability, a way of running and a track it likes.
//
// Two sums are made for every race. The true one says how often each horse really wins. The
// crowd's sets the prices: it knows roughly who is good, leans hard on how a horse finished
// lately, and makes too little of the distance and the rain. The house takes its cut out of the
// crowd's sum. So a price can be wrong, and the form tells you which way.
//
// This is our own game. On the real machine there was no form to read.
import type { Horse } from './board'
import { slipPays } from './bets'
import { HORSES, PAIRS, pairIndex } from './board'
import type { Order } from './race'
import { winningPair } from './race'
import type { Rng } from './rng'
import { pickWeighted } from './rng'

export type Style = 'front' | 'steady' | 'closer'
export type Likes = 'dry' | 'wet' | 'any'
export interface Finish { place: number, laps: number, wet: boolean }
export interface Runner {
  /** out of sight, unless the X-ray is on */
  ability: number
  style: Style
  likes: Likes
  starts: number
  wins: number
  seconds: number
  /** the last five, newest first */
  last: Finish[]
}
export const STABLE = 12
export const STYLES: Record<Style, { name: string, about: string }> = {
  front: { name: 'Fast starter', about: 'better over 1 lap' },
  steady: { name: 'Steady', about: 'any distance' },
  closer: { name: 'Late closer', about: 'better over 2 laps' }
}
export const TASTES: Record<Likes, string> = { dry: 'Likes it dry', wet: 'Likes it wet', any: 'Any track' }

/** One race: who runs under each number, how far, and on what. */
export interface Card { runners: readonly number[], laps: 1 | 2, wet: boolean }

const DISTANCE = 0.4
const TRACK = 0.4
/** From −1, wrong race for it, to +1, just what it wants, for the distance and the track. */
export const suits = (r: Pick<Runner, 'style' | 'likes'>, card: Pick<Card, 'laps' | 'wet'>): { distance: number, track: number } => ({
  distance: r.style === 'steady' ? 0 : (r.style === 'front') === (card.laps === 1) ? 1 : -1,
  track: r.likes === 'any' ? 0 : (r.likes === 'wet') === card.wet ? 1 : -1
})
const bell = (rng: Rng): number => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
const shares = (scores: readonly number[]): number[] => {
  const w = scores.map(Math.exp)
  const all = w.reduce((a, b) => a + b, 0)
  return w.map(x => x / all)
}
/** How often each of the five really wins this race. */
export function trueChances(stable: readonly Runner[], card: Card): number[] {
  return shares(card.runners.map((id) => {
    const r = stable[id]!
    const s = suits(r, card)
    return r.ability + DISTANCE * s.distance + TRACK * s.track
  }))
}
/** What the crowd thinks. `rng` is its mood. */
export function crowdChances(stable: readonly Runner[], card: Card, rng: Rng): number[] {
  return shares(card.runners.map((id) => {
    const r = stable[id]!
    const s = suits(r, card)
    const lately = r.last.slice(0, 2).reduce((sum, f) => sum + 3 - f.place, 0) / Math.max(1, Math.min(2, r.last.length))
    return 0.8 * r.ability + 0.15 * lately + 0.6 * (DISTANCE * s.distance + TRACK * s.track) + 0.1 * bell(rng)
  }))
}

// ── The bets ────────────────────────────────────────────────────────────────
export type BetKind = 'win' | 'place' | 'quinella' | 'exacta'
export interface Bet { kind: BetKind, horses: readonly Horse[] }
export const KINDS: Record<BetKind, { name: string, about: string }> = {
  win: { name: 'Win', about: 'It comes first' },
  place: { name: 'Place', about: 'It comes first or second' },
  quinella: { name: 'Quinella', about: 'These two come first and second, either way round' },
  exacta: { name: 'Exacta', about: 'First and second, in this order' }
}
export const FORM_BETS: readonly Bet[] = [
  ...HORSES.map(h => ({ kind: 'win', horses: [h] }) as const),
  ...HORSES.map(h => ({ kind: 'place', horses: [h] }) as const),
  ...PAIRS.map(p => ({ kind: 'quinella', horses: p }) as const),
  ...HORSES.flatMap(a => HORSES.filter(b => b !== a).map(b => ({ kind: 'exacta', horses: [a, b] }) as const))
]
/** Where the ten pairs start. */
export const PAIR_AT = 10
export const betName = (i: number): string => {
  const { kind, horses } = FORM_BETS[i]!
  return `${KINDS[kind].name} ${horses.join(kind === 'exacta' ? '→' : '-')}`
}
export function betWins(i: number, order: Order): boolean {
  const { kind, horses: [a, b] } = FORM_BETS[i]!
  switch (kind) {
    case 'win': return order[0] === a
    case 'place': return order[0] === a || order[1] === a
    case 'quinella': return pairIndex(order[0], order[1]) === pairIndex(a!, b!)
    case 'exacta': return order[0] === a && order[1] === b
  }
}
/** What a slip gets back, in either game: ten pairs, or the whole of FORM_BETS. */
export const slipReturn = (slip: readonly number[], pays: readonly number[], order: Order): number => slip.length === PAIRS.length
  ? slipPays(slip, pays, winningPair(order))
  : slip.reduce((sum, n, i) => n > 0 && betWins(i, order) ? sum + n * pays[i]! : sum, 0)
/** The chance of every bet, from the chance of each horse to win. */
export function betChances(win: readonly number[]): number[] {
  const both = (a: Horse, b: Horse): number => win[a - 1]! * win[b - 1]! / (1 - win[a - 1]!)
  return FORM_BETS.map(({ kind, horses: [a, b] }) => {
    switch (kind) {
      case 'win': return win[a! - 1]!
      case 'place': return win[a! - 1]! + HORSES.reduce((sum, h) => h === a ? sum : sum + both(h, a!), 0)
      case 'quinella': return both(a!, b!) + both(b!, a!)
      case 'exacta': return both(a!, b!)
    }
  })
}
/** A bet is in dollars here, and prices come in quarters, so every payout is whole quarters. */
export const FORM_BET = 4
export const FORM_MIN = 1.25
export const FORM_MAX = 200
/** Prices for each dollar, that dollar included. Rounded down, as a racetrack does. */
export const priceOf = (chance: number, keep: number): number => {
  const p = (1 - keep) / chance
  return Math.min(FORM_MAX, Math.max(FORM_MIN, p >= 10 ? Math.floor(p) : Math.floor(p * 4) / 4))
}

// ── The day ─────────────────────────────────────────────────────────────────
export function drawCard(rng: Rng): Card {
  const ids = Array.from({ length: STABLE }, (_, i) => i)
  const runners = HORSES.map(() => ids.splice(Math.floor(rng() * ids.length), 1)[0]!)
  return { runners, laps: rng() < 0.5 ? 1 : 2, wet: rng() < 0.4 }
}
export const formPrices = (stable: readonly Runner[], card: Card, keep: number, rng: Rng): number[] => betChances(crowdChances(stable, card, rng)).map(c => priceOf(c, keep))
/** First to last: the winner by its chance, then the next of those left, and so on. */
export function drawFormRace(rng: Rng, stable: readonly Runner[], card: Card): Order {
  const win = trueChances(stable, card)
  const left: Horse[] = [...HORSES]
  const order: Horse[] = []
  while (left.length > 0) order.push(left.splice(pickWeighted(rng, left.map(h => win[h - 1]!)), 1)[0]!)
  return order as unknown as Order
}
/** The stable after a race, with the result in everybody's record. */
export function recordRace(stable: readonly Runner[], card: Card, order: Order): Runner[] {
  return stable.map((r, id) => {
    const at = card.runners.indexOf(id)
    if (at < 0) return r
    const place = order.indexOf(at + 1 as Horse) + 1
    return { ...r, starts: r.starts + 1, wins: r.wins + (place === 1 ? 1 : 0), seconds: r.seconds + (place === 2 ? 1 : 0), last: [{ place, laps: card.laps, wet: card.wet }, ...r.last].slice(0, 5) }
  })
}
/** Twelve new horses, with a few weeks of real races behind them. */
export function newStable(rng: Rng): Runner[] {
  const styles: Style[] = ['front', 'front', 'front', 'front', 'closer', 'closer', 'closer', 'closer', 'steady', 'steady', 'steady', 'steady']
  const likes: Likes[] = ['dry', 'wet', 'any', 'wet', 'dry', 'wet', 'any', 'dry', 'dry', 'wet', 'any', 'any']
  const deal = <T>(xs: T[]): T => xs.splice(Math.floor(rng() * xs.length), 1)[0]!
  let stable: Runner[] = Array.from({ length: STABLE }, () => ({ ability: 0.55 * Math.max(-2, Math.min(2, bell(rng))), style: deal(styles), likes: deal(likes), starts: 0, wins: 0, seconds: 0, last: [] }))
  while (stable.some(r => r.last.length < 5)) {
    const card = drawCard(rng)
    stable = recordRace(stable, card, drawFormRace(rng, stable, card))
  }
  return stable
}

// ── Ways to pick a winner ───────────────────────────────────────────────────
export type FormPlanId = 'f-eyes' | 'f-favorite' | 'f-longest' | 'f-number' | 'f-lately' | 'f-suited' | 'f-perfect'
export const FORM_PLANS: readonly { id: FormPlanId, name: string, about: string }[] = [
  { id: 'f-eyes', name: 'Eyes closed', about: 'Any horse to win, at random' },
  { id: 'f-favorite', name: 'The favorite', about: 'The lowest price to win' },
  { id: 'f-longest', name: 'The longest shot', about: 'The biggest price to win' },
  { id: 'f-number', name: 'Always number 2', about: 'The same saddlecloth, whoever wears it' },
  { id: 'f-lately', name: 'Won last time', about: 'The horse with the best last two finishes, to win' },
  { id: 'f-suited', name: 'Suited today', about: 'The horse that suits the distance and the track best, to win' },
  { id: 'f-perfect', name: 'X-ray', about: 'The bet worth the most on the whole board, seen with the X-ray' }
]
/** The bet a plan makes, as a place in FORM_BETS. */
export function formPick(plan: FormPlanId, stable: readonly Runner[], card: Card, pays: readonly number[], rng: Rng): number {
  const best = (score: (i: number) => number, n: number = HORSES.length): number => {
    let [at, top] = [0, -Infinity]
    for (let i = 0; i < n; i++) if (score(i) > top) [at, top] = [i, score(i)]
    return at
  }
  const horse = (i: number): Runner => stable[card.runners[i]!]!
  switch (plan) {
    case 'f-eyes': return Math.floor(rng() * HORSES.length)
    case 'f-longest': return best(i => pays[i]!)
    case 'f-number': return 1
    case 'f-favorite': return best(i => -pays[i]!)
    case 'f-lately': return best(i => -horse(i).last.slice(0, 2).reduce((s, f) => s + f.place, 0))
    case 'f-suited': return best((i) => {
      const s = suits(horse(i), card)
      return (s.distance + s.track) * 100 + pays[i]!
    })
    case 'f-perfect': {
      const c = betChances(trueChances(stable, card))
      return best(i => c[i]! * pays[i]!, FORM_BETS.length)
    }
  }
}
