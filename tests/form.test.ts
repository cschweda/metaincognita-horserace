// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { HORSES, PAIRS } from '../app/engine/board'
import { betChances, betName, betWins, crowdChances, drawCard, drawFormRace, FORM_BETS, FORM_PLANS, formPick, formPrices, newStable, PAIR_AT, priceOf, recordRace, slipReturn, STABLE, suits, trueChances } from '../app/engine/form'
import type { Order } from '../app/engine/race'
import { makeRun, standings } from '../app/engine/race'
import { seededRng } from '../app/engine/rng'
import { formReturn, goalRun, labRun, planName } from '../app/engine/simulate'
import { readSave, SAVE_KEY, useTrackStore } from '../app/stores/track'
import { callRace, formCall } from '../app/utils/caller'
import { STABLE_NAMES } from '../app/utils/rooms'

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)
const at = (name: string): number => FORM_BETS.findIndex((_, i) => betName(i) === name)

describe('the form', () => {
  it('knows when a race suits a horse', () => {
    expect(suits({ style: 'front', likes: 'wet' }, { laps: 1, wet: true })).toEqual({ distance: 1, track: 1 })
    expect(suits({ style: 'closer', likes: 'dry' }, { laps: 1, wet: true })).toEqual({ distance: -1, track: -1 })
    expect(suits({ style: 'steady', likes: 'any' }, { laps: 2, wet: false })).toEqual({ distance: 0, track: 0 })
  })
  it('gives twelve horses a true record', () => {
    const stable = newStable(seededRng(1))
    expect([stable.length, STABLE_NAMES.length]).toEqual([STABLE, STABLE])
    for (const r of stable) {
      expect(r.last).toHaveLength(5)
      expect(r.starts).toBeGreaterThanOrEqual(5)
    }
    expect(sum(stable.map(r => r.wins))).toBe(sum(stable.map(r => r.starts)) / 5) // one winner in every five starts
    const card = drawCard(seededRng(2))
    const after = recordRace(stable, card, [3, 1, 2, 5, 4])
    expect(after[card.runners[2]!]).toMatchObject({ starts: stable[card.runners[2]!]!.starts + 1, wins: stable[card.runners[2]!]!.wins + 1 })
    expect(after[card.runners[3]!]!.last[0]).toEqual({ place: 5, laps: card.laps, wet: card.wet })
    expect(after.filter((r, i) => r !== stable[i])).toHaveLength(5)
  })
})

describe('the bets', () => {
  it('pays the right ones', () => {
    const order: Order = [4, 2, 1, 5, 3]
    const won = FORM_BETS.flatMap((_, i) => betWins(i, order) ? [betName(i)] : [])
    expect(won).toEqual(['Win 4', 'Place 2', 'Place 4', 'Quinella 2-4', 'Exacta 4→2'])
    expect(FORM_BETS).toHaveLength(40)
    expect(FORM_BETS.slice(PAIR_AT, PAIR_AT + 10).map(b => b.horses)).toEqual(PAIRS)
    const [slip, pays] = [FORM_BETS.map(() => 0), FORM_BETS.map(() => 2.25)]
    slip[at('Win 4')] = 8
    slip[at('Place 1')] = 4
    slip[at('Exacta 4→2')] = 4
    expect(slipReturn(slip, pays, order)).toBe(27)
    expect(slipReturn([0, 0, 0, 0, 0, 3, 0, 0, 0, 0], PAIRS.map(() => 7), order)).toBe(21) // and the classic slip
  })
  it('has the chances the races bear out', () => {
    const rng = seededRng(4)
    const stable = newStable(rng)
    const card = drawCard(rng)
    const chances = betChances(trueChances(stable, card))
    expect([0, 5, 10, 20].map((from, k) => sum(chances.slice(from, [5, 10, 20, 40][k])).toFixed(9))).toEqual(['1.000000000', '2.000000000', '1.000000000', '1.000000000'])
    const N = 60_000
    const came = FORM_BETS.map(() => 0)
    for (let n = 0; n < N; n++) {
      const order = drawFormRace(rng, stable, card)
      FORM_BETS.forEach((_, i) => betWins(i, order) && came[i]!++)
    }
    came.forEach((c, i) => expect(Math.abs(c / N - chances[i]!), betName(i)).toBeLessThan(4.5 * Math.sqrt(chances[i]! * (1 - chances[i]!) / N)))
  })
  it('prices in quarters, rounded down, with the cut taken out', () => {
    expect([priceOf(0.2, 0.15), priceOf(0.05, 0.15), priceOf(0.9, 0.15), priceOf(0.001, 0.15)]).toEqual([4.25, 17, 1.25, 200])
  })
})

describe('the crowd', () => {
  it('leans on recent finishes and makes too little of the day', () => {
    const rng = seededRng(6)
    const base = { ability: 0, starts: 9, wins: 1, seconds: 1, style: 'steady', likes: 'any' } as const
    const past = (place: number) => Array.from({ length: 5 }, () => ({ place, laps: 1, wet: false }))
    const stable = Array.from({ length: STABLE }, (_, i) => i === 0 ? { ...base, style: 'front' as const, likes: 'dry' as const, last: past(3) } : { ...base, last: past(i === 1 ? 1 : 3) })
    const card = { runners: [0, 1, 2, 3, 4], laps: 1, wet: false } as const
    const crowd = HORSES.map(() => 0)
    for (let i = 0; i < 400; i++) crowdChances(stable, card, rng).forEach((c, h) => crowd[h]! += c / 400)
    const real = trueChances(stable, card)
    expect(real[0]!).toBeGreaterThan(crowd[0]! + 0.05)
    expect(real[1]!).toBeLessThan(crowd[1]! - 0.02)
  })
  it('leaves reading the form about even, and habits well behind', () => {
    const back = Object.fromEntries(FORM_PLANS.map(p => [p.id, formReturn(p.id, 0.15)]))
    expect(back['f-suited']).toBeGreaterThan(0.95)
    expect(back['f-suited']).toBeLessThan(1.03)
    for (const id of ['f-eyes', 'f-favorite', 'f-longest', 'f-number', 'f-lately']) expect(back[id], id).toBeLessThan(0.88)
    expect(back['f-perfect']).toBeGreaterThan(back['f-suited']!)
  })
  it('is what the lab and the goal table play', () => {
    const run = labRun({ plan: 'f-suited', keep: 0.15, races: 400, people: 1000 }, 5)
    while (!run.done()) run.playOne()
    expect(Math.abs(run.result().returned - formReturn('f-suited', 0.15))).toBeLessThan(0.02)
    const goal = goalRun('f-lately', 0.15, 80, 4, [100, 160])
    for (let i = 0; i < 1500; i++) goal.playOne()
    const [near, far] = goal.results()
    expect(near!.made).toBeGreaterThan(far!.made)
    expect([planName('f-suited'), planName('favorite')]).toEqual(['Suited today', 'The favorite'])
  })
  it('gives every plan a bet it can make', () => {
    const rng = seededRng(9)
    const stable = newStable(rng)
    const card = drawCard(rng)
    const pays = formPrices(stable, card, 0.15, rng)
    for (const p of FORM_PLANS) expect(FORM_BETS[formPick(p.id, stable, card, pays, rng)]).toBeDefined()
    expect(pays[formPick('f-favorite', stable, card, pays, rng)]).toBe(Math.min(...pays.slice(0, 5)))
    expect(pays[formPick('f-longest', stable, card, pays, rng)]).toBe(Math.max(...pays.slice(0, 5)))
  })
})

describe('the running', () => {
  const lean = [0.04, -0.04, 0, 0.04, -0.04]
  it('shows how a horse runs, never who will win, over one lap or two', () => {
    for (const laps of [1, 2]) {
      const early = HORSES.map(() => 0)
      for (let seed = 0; seed < 250; seed++) {
        const [a, b] = [makeRun(seededRng(seed), [3, 1, 5, 2, 4], laps, lean), makeRun(seededRng(seed), [2, 4, 1, 3, 5], laps, lean)]
        for (const h of HORSES) {
          for (let t = 0; t <= 0.76; t += 0.04) expect(a.at(h, t)).toBeCloseTo(b.at(h, t), 10)
          for (let t = 0.02; t <= 1; t += 0.02) expect(a.at(h, t)).toBeGreaterThanOrEqual(a.at(h, t - 0.02) - 1e-9)
          early[h - 1]! += a.at(h, 0.3) / 250
        }
        expect(standings(a, 1)).toEqual([3, 1, 5, 2, 4])
        expect(a.at(3, 1)).toBeCloseTo(laps, 10)
        expect(callRace(a, ['a', 'b', 'c', 'd', 'e']).some(c => c.text.startsWith('One lap to go'))).toBe(laps === 2)
      }
      expect(Math.min(early[0]!, early[3]!)).toBeGreaterThan(Math.max(early[1]!, early[4]!))
    }
    expect(formCall([2, 1, 3, 4, 5], ['A', 'B', 'C', 'D', 'E'], 14, false)).toBe('B wins, with A second! The exacta pays 14.')
  })
})

describe('a Racing Form session', () => {
  const reopen = () => {
    setActivePinia(createPinia())
    const t = useTrackStore()
    t.open()
    return t
  }
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    useTrackStore().newSession('lounge', 'strip', 120, 'form')
  })
  it('takes whole dollars, pays every winning bet and updates the form', () => {
    const t = useTrackStore()
    t.pays = FORM_BETS.map(() => 2.25)
    t.add(at('Win 4'))
    t.add(at('Win 4'), 7) // only whole dollars: 4
    t.add(at('Place 2'))
    t.add(40)
    expect([t.money, t.onSlip, t.mine]).toEqual([68, 12, [2, 4]])
    const [stable, runners, cost] = [t.stable, t.card!.runners, sum(t.slip.map((n, i) => n * (1 - t.chances[i]! * 2.25)))]
    t.start()
    t.order = [4, 2, 1, 5, 3]
    t.finish()
    expect([t.paid, t.money, t.totals.wins]).toEqual([27, 95, 1])
    expect(t.totals.cost).toBeCloseTo(cost, 9)
    expect(t.stable[runners[3]!]!.wins).toBe(stable[runners[3]!]!.wins + 1)
    expect(t.names[3]).toBe(STABLE_NAMES[runners[3]!])
    t.next()
    expect([t.phase, t.onSlip, t.slip.length]).toEqual(['betting', 0, 40])
    t.same()
    expect(t.onSlip).toBe(12)
  })
  it('stops at $5 a bet and calls it broke under a dollar', () => {
    const t = useTrackStore()
    t.add(0, 60)
    expect(t.slip[0]).toBe(20)
    t.clear()
    t.money = 3
    t.add(0)
    expect([t.onSlip, t.broke]).toEqual([0, true])
  })
  it('keeps the same horses through a reload and a new session, in either game', () => {
    const t = useTrackStore()
    t.add(3)
    const [stable, card] = [JSON.stringify(t.stable), JSON.stringify(t.card)]
    const again = reopen()
    expect([JSON.stringify(again.stable), JSON.stringify(again.card), again.mode, again.slip[3]]).toEqual([stable, card, 'form', 4])
    again.newSession('neon', 'new', null, 'classic')
    expect([again.card, again.slip.length, again.laps, again.names[0]]).toEqual([null, 10, 2, 'Lucky Motel'])
    again.newSession('neon', 'new', null, 'form')
    expect(JSON.stringify(again.stable)).toBe(stable)
  })
  it('finishes a race that was closed in the middle', () => {
    const t = useTrackStore()
    t.add(0)
    t.start()
    const { order } = t
    expect(reopen()).toMatchObject({ phase: 'result', order, totals: { races: 1 } })
  })
  it('opens a save from before Racing Form, and drops a broken one', () => {
    const good = JSON.parse(localStorage.getItem(SAVE_KEY)!)
    expect(readSave(JSON.stringify(good))).toMatchObject({ mode: 'form' })
    const { stable, card } = good
    for (const change of [{ stable: stable.slice(1) }, { stable: [{ ...stable[0], style: 'toString' }, ...stable.slice(1)] }, { card: null }, { card: { ...card, runners: [0, 0, 1, 2, 3] } }, { slip: FORM_BETS.map(() => 3) }, { pays: FORM_BETS.map(() => 2.1) }]) expect(readSave(JSON.stringify({ ...good, ...change }))).toBeNull()
    const t = useTrackStore()
    t.newSession('lounge', 'strip', 120, 'classic')
    const { mode, stable: s, card: c, ...old } = JSON.parse(localStorage.getItem(SAVE_KEY)!)
    expect([mode, s.length, c]).toEqual(['classic', STABLE, null])
    expect(readSave(JSON.stringify(old))).toMatchObject({ mode: 'classic', stable: [], card: null })
  })
})
