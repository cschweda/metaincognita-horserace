// Who wins, and how the race is run. The winner is drawn once, after the last bet, from
// the board's own chances. The running is then made to fit, and until the final stretch
// nothing in it hints at the result.
import type { Horse } from './board'
import { boardChances, HORSES, PAIRS, pairIndex } from './board'
import type { Rng } from './rng'
import { pickWeighted } from './rng'

/** First to last. */
export type Order = readonly [Horse, Horse, Horse, Horse, Horse]

export function drawRace(rng: Rng, pays: readonly number[]): Order {
  const chances = boardChances(pays)
  const pair = PAIRS[pickWeighted(rng, chances)]!
  // a horse in likelier pairs is the likelier winner of its own
  const form = HORSES.map(h => PAIRS.reduce((sum, p, i) => sum + (p.includes(h) ? chances[i]! : 0), 0))
  const [a, b] = pair
  const first = pickWeighted(rng, [form[a - 1]!, form[b - 1]!]) === 0 ? a : b
  const order: Horse[] = [first, first === a ? b : a]
  const rest = HORSES.filter(h => !pair.includes(h))
  while (rest.length > 0) order.push(rest.splice(pickWeighted(rng, rest.map(h => form[h - 1]!)), 1)[0]!)
  return order as unknown as Order
}

export const winningPair = (order: Order): number => pairIndex(order[0], order[1])

/** Laps of the table. */
export const LAPS = 2
/** From here the horses start to sort themselves into the order they finish in. */
export const STRETCH = 0.76
/** Under this many laps between two horses at the line, it takes a photo. */
export const PHOTO_GAP = 0.0055

export interface Run {
  /** laps run by a horse when `t` of the race is over; the winner reaches the line at t = 1 */
  at: (horse: Horse, t: number) => number
  /** how far behind the winner each horse is at t = 1, in laps, first to last */
  gaps: readonly number[]
  /** second and third could not be told apart by eye: the pair hung on it */
  photo: boolean
  laps: number
}

const smooth = (x: number): number => {
  const c = Math.min(1, Math.max(0, x))
  return c * c * (3 - 2 * c)
}

/** `lean` is how far each horse likes to run ahead of the field, in laps, or behind it. It is
 * gone by the line, and it is no hint: it comes from the form, not from the draw. */
export function makeRun(rng: Rng, order: Order, laps = LAPS, lean: readonly number[] = [0, 0, 0, 0, 0]): Run {
  // a shorter race leaves less room to wander
  const room = laps === LAPS ? 1 : 0.4

  const gaps = [0]
  // one race in four is a photo for second, which is the place that decides the bet
  const photo = rng() < 0.25
  gaps.push(0.006 + rng() * 0.022)
  gaps.push(gaps[1]! + (photo ? 0.002 + rng() * (PHOTO_GAP - 0.0025) : 0.012 + rng() * 0.03))
  gaps.push(gaps[2]! + (0.012 + rng() * 0.035) * room)
  gaps.push(gaps[3]! + (0.012 + rng() * 0.05) * room)
  const sway = HORSES.map(() => [1.3, 2.4, 3.9].map((f, i) => ({
    f: f * (0.85 + rng() * 0.3),
    turn: rng() * 2 * Math.PI,
    size: [0.05, 0.03, 0.013][i]! * (0.7 + rng() * 0.6)
  })))
  const waves = (h: Horse, t: number): number => sway[h - 1]!.reduce((sum, s) => sum + s.size * Math.sin(2 * Math.PI * s.f * t + s.turn), 0)

  return {
    gaps,
    photo,
    laps,
    at: (h, t) => {
      if (t <= 0) return 0
      const place = order.indexOf(h)
      // they bunch up at the gate and at the line; in between it is anyone's race
      const loose = smooth(t / 0.16) * smooth((1 - t) / (1 - STRETCH))
      const run = laps * t + (waves(h, Math.min(1, t)) * loose + lean[h - 1]! * smooth(t / 0.16) * smooth((1 - t) / 0.7)) * room
      return run - gaps[place]! * smooth((t - STRETCH) / (1 - STRETCH))
    }
  }
}

/** Front to back, right now. */
export function standings(run: Run, t: number): Horse[] {
  return [...HORSES].sort((a, b) => run.at(b, t) - run.at(a, t))
}
