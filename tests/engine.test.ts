import { describe, expect, it } from 'vitest'
import { boardChances, boardReturn, CUTS, HORSES, makeBoard, MAX_PAY, MIN_PAY, pairIndex, pairName, PAIRS } from '../app/engine/board'
import type { Horse } from '../app/engine/board'
import { emptySlip, slipCost, slipPays, slipTotal } from '../app/engine/bets'
import { nextDrought, pick, PLANS } from '../app/engine/plans'
import { drawRace, LAPS, makeRun, PHOTO_GAP, standings, STRETCH, winningPair } from '../app/engine/race'
import { pickWeighted, seededRng } from '../app/engine/rng'
import { goalRun, labRun } from '../app/engine/simulate'

/** A board the Wizard of Odds copied down at the Flamingo in Laughlin: 1-2 pays 5, 1-3 pays 39 … */
const LAUGHLIN = [5, 39, 200, 19, 4, 20, 2, 160, 15, 79]

describe('the board', () => {
  it('lists the ten pairs the way the real one does', () => {
    expect(PAIRS.map((_, i) => pairName(i))).toEqual(['1-2', '1-3', '1-4', '1-5', '2-3', '2-4', '2-5', '3-4', '3-5', '4-5'])
    expect(pairIndex(5, 2)).toBe(6)
  })

  it('reads the house\'s cut off a real board', () => {
    expect(1 - boardReturn(LAUGHLIN)).toBeCloseTo(0.145, 2)
    expect(boardChances(LAUGHLIN).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
  })

  it.each(CUTS)('keeps $name on every board, whichever pair you pick', ({ keep }) => {
    const rng = seededRng(7)
    let [low, high] = [MAX_PAY, 0]
    for (let n = 0; n < 3000; n++) {
      const pays = makeBoard(rng, keep)
      const chances = boardChances(pays)
      expect(Math.abs(boardReturn(pays) - (1 - keep))).toBeLessThanOrEqual(0.002)
      pays.forEach((p, i) => {
        expect(Number.isInteger(p) && p >= MIN_PAY && p <= MAX_PAY).toBe(true)
        expect(p * chances[i]!).toBeCloseTo(boardReturn(pays), 12)
      })
      low = Math.min(low, ...pays)
      high = Math.max(high, ...pays)
    }
    expect([low, high]).toEqual([MIN_PAY, MAX_PAY])
  })

  it('has no favorite saddlecloth', () => {
    const rng = seededRng(8)
    const wins = PAIRS.map(() => 0)
    for (let n = 0; n < 40000; n++) wins[winningPair(drawRace(rng, makeBoard(rng, 0.15)))]!++
    for (const w of wins) expect(w / 40000).toBeCloseTo(0.1, 1.9)
  })
})

describe('the draw', () => {
  it('brings each pair in as often as its price says', () => {
    const rng = seededRng(3)
    const N = 200_000
    const wins = PAIRS.map(() => 0)
    for (let n = 0; n < N; n++) {
      const order = drawRace(rng, LAUGHLIN)
      if (n < 100) expect([...order].sort()).toEqual([...HORSES])
      wins[winningPair(order)]!++
    }
    boardChances(LAUGHLIN).forEach((p, i) => {
      expect(Math.abs(wins[i]! / N - p)).toBeLessThan(4 * Math.sqrt(p * (1 - p) / N))
    })
  })

  it('weighs a pick', () => {
    expect(pickWeighted(() => 0, [1, 2])).toBe(0)
    expect(pickWeighted(() => 0.34, [1, 2])).toBe(1)
    expect(pickWeighted(() => 0.999999, [0, 1, 0])).toBe(1)
  })
})

describe('the running', () => {
  const races = Array.from({ length: 4000 }, (_, i) => {
    const rng = seededRng(i)
    const order = drawRace(rng, PAIRS.map(() => 9))
    return { order, run: makeRun(rng, order) }
  })

  it('finishes in the order drawn, and never runs backwards', () => {
    for (const { order, run } of races.slice(0, 400)) {
      expect(standings(run, 1)).toEqual([...order])
      expect(run.at(order[0], 1)).toBeCloseTo(LAPS, 10)
      for (const h of HORSES) {
        expect(run.at(h, 0)).toBe(0)
        for (let t = 0.005; t <= 1.1; t += 0.005) expect(run.at(h, t)).toBeGreaterThan(run.at(h, t - 0.005))
      }
    }
  })

  it('gives nothing away before the stretch', () => {
    const share = (hit: (o: readonly Horse[], s: Horse[]) => boolean): number =>
      races.filter(({ order, run }) => hit(order, standings(run, STRETCH))).length / races.length
    expect(share((o, s) => o[0] === s[0])).toBeCloseTo(0.2, 1.5)
    expect(share((o, s) => pairIndex(o[0]!, o[1]!) === pairIndex(s[0]!, s[1]!))).toBeCloseTo(0.1, 1.5)
  })

  it('has changes of lead, and a photo about one race in four', () => {
    let changes = 0
    for (const { run } of races) {
      let front = standings(run, 0.1)[0]
      for (let t = 0.1; t <= 1; t += 0.02) {
        const now = standings(run, t)[0]
        if (now !== front) changes++
        front = now
      }
      if (run.photo) expect(run.gaps[2]! - run.gaps[1]!).toBeLessThan(PHOTO_GAP)
    }
    expect(changes / races.length).toBeGreaterThan(2)
    expect(races.filter(r => r.run.photo).length / races.length).toBeCloseTo(0.25, 1.5)
  })
})

describe('bets', () => {
  it('pays "for one", in quarters, and costs the same on any pair', () => {
    const slip = emptySlip()
    slip[6] = 4
    slip[2] = 1
    expect(slipTotal(slip)).toBe(5)
    expect(slipPays(slip, LAUGHLIN, 6)).toBe(8)
    expect(slipPays(slip, LAUGHLIN, 0)).toBe(0)
    expect(slipCost(slip, LAUGHLIN)).toBeCloseTo(5 * (1 - boardReturn(LAUGHLIN)))
  })

  it('no plan beats the cut', () => {
    for (const { id } of PLANS) {
      const lab = labRun({ plan: id, keep: 0.15, races: 100, people: id === 'longest' ? 12000 : 3000 }, 5)
      while (!lab.done()) lab.playOne()
      const r = lab.result()
      expect(Math.abs(r.returned - 0.85), id).toBeLessThan(0.045)
      expect(r.ends).toHaveLength(r.people)
      if (id === 'all') expect(r.hits).toBe(1)
    }
  })

  it('picks what each plan says', () => {
    const rng = seededRng(1)
    const dry = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3]
    expect((['favorite', 'longest', 'number', 'due', 'all'] as const).map(p => pick(p, LAUGHLIN, dry, rng))).toEqual([6, 2, 6, 5, null])
    expect(LAUGHLIN[pick('middle', LAUGHLIN, dry, rng)!]).toBe(19)
    expect(nextDrought([1, 2], 0)).toEqual([0, 3])
  })
})

describe('reaching a goal', () => {
  it('is likelier for a smaller goal and never beats a fair game', () => {
    for (const plan of ['favorite', 'middle', 'longest'] as const) {
      const run = goalRun(plan, 0.15, 80, 4, [100, 120, 160])
      for (let i = 0; i < 1500; i++) run.playOne()
      const made = run.results().map(r => r.made)
      expect(made[0]!).toBeGreaterThanOrEqual(made[1]!)
      expect(made[1]!).toBeGreaterThanOrEqual(made[2]!)
      ;[80, 66.7, 50].forEach((fair, i) => expect(made[i]!).toBeLessThan(fair))
    }
  })
})
