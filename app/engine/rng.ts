// A random number source: call it for a number from 0 up to, but not including, 1.
export type Rng = () => number

/** The one the races use: the browser's cryptographic generator, 53 bits at a time. */
export const liveRng: Rng = () => {
  const [a, b] = crypto.getRandomValues(new Uint32Array(2)) as unknown as [number, number]
  return ((a >>> 5) * 67108864 + (b >>> 6)) / 9007199254740992
}

/** Repeatable, for the lab's race cards, the running of a race and the tests. (mulberry32) */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Picks an index, each as likely as its weight. */
export function pickWeighted(rng: Rng, weights: readonly number[]): number {
  let r = rng() * weights.reduce((a, w) => a + w, 0)
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]!
    if (r < 0) return i
  }
  return weights.length - 1
}
