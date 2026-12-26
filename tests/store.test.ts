// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pairIndex } from '../app/engine/board'
import { MAX_BET, slipTotal } from '../app/engine/bets'
import { makeRun, standings } from '../app/engine/race'
import { seededRng } from '../app/engine/rng'
import { readSave, RECORDS_KEPT, SAVE_KEY, useTrackStore } from '../app/stores/track'
import { TROPHY_KEY, useTrophyStore } from '../app/stores/trophies'
import { callRace, resultCall } from '../app/utils/caller'
import { dollars, oneIn, short, signed } from '../app/utils/money'
import { ROOMS } from '../app/utils/rooms'
import { LESSONS, TROPHIES } from '../app/utils/trophies'

const PAYS = [5, 39, 200, 19, 4, 20, 2, 160, 15, 79]
const reopen = () => {
  setActivePinia(createPinia())
  const t = useTrackStore()
  t.open()
  return t
}
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
/** Run the race with this pair in front. */
function race(first: number, second: number) {
  const t = useTrackStore()
  t.start()
  t.order = [first, second, ...[1, 2, 3, 4, 5].filter(h => h !== first && h !== second)] as never
  t.finish()
  return t
}

describe('a race', () => {
  it('takes the bet, pays "for one", and books it', () => {
    const t = useTrackStore()
    t.pays = [...PAYS]
    t.add(pairIndex(3, 5), 2)
    t.add(0)
    expect([t.money, t.onSlip, t.net]).toEqual([77, 3, 0])
    race(5, 3)
    expect([t.money, t.net, t.phase, t.winner]).toEqual([77 + 30, 27, 'result', 8])
    expect(t.totals).toMatchObject({ races: 1, bets: 1, bet: 3, paid: 30, wins: 1, best: 27 })
    expect(t.totals.cost).toBeCloseTo(3 * 0.1445, 2)
    expect(t.records[0]).toMatchObject({ id: 1, order: [5, 3, 1, 2, 4], after: 107 })
    t.next()
    expect([t.phase, t.onSlip, t.money, t.order]).toEqual(['betting', 0, 107, null])
  })

  it('draws nothing until the bell, and takes no bets after it', () => {
    const t = useTrackStore()
    t.add(1)
    expect(t.order).toBeNull()
    t.start()
    t.add(1)
    t.take(1)
    t.clear()
    expect([t.onSlip, t.money, t.order === null]).toEqual([1, 79, false])
  })

  it('cannot be escaped by closing the page', () => {
    const t = useTrackStore()
    t.add(0, 4)
    t.start()
    const order = t.order
    const again = reopen()
    expect(again.phase).toBe('result')
    expect(again.order).toEqual(order)
    expect(again.totals.races).toBe(1)
  })

  it('can be watched for nothing', () => {
    const t = race(1, 2)
    expect([t.money, t.totals.races, t.totals.bets, t.net]).toEqual([80, 1, 0, 0])
  })
})

describe('the slip', () => {
  it('stops at 20 quarters a pair and at the money you have', () => {
    const t = useTrackStore()
    for (let i = 0; i < 5; i++) t.add(i, 50)
    expect(t.slip.slice(0, 5)).toEqual([MAX_BET, MAX_BET, MAX_BET, MAX_BET, 0])
    expect([t.money, t.broke]).toEqual([0, false])
    t.take(0, 3)
    expect(t.money).toBe(3)
    t.clear()
    expect([t.money, t.onSlip]).toEqual([80, 0])
  })

  it('can be played again, if the money is there', () => {
    const t = useTrackStore()
    t.pays = [...PAYS]
    t.add(2, 20)
    t.add(3, 15)
    race(1, 2)
    t.next()
    t.same()
    expect([t.slip[2], t.slip[3], t.money]).toEqual([20, 15, 10])
    race(1, 2)
    t.next()
    t.same()
    expect([t.onSlip, t.money]).toEqual([0, 10])
  })
})

describe('a session', () => {
  it('ends when you go home, and stays ended', () => {
    const t = useTrackStore()
    t.goHome()
    expect(t.over).toBe(false)
    race(1, 2).next()
    t.add(0, 5)
    t.goHome()
    expect([t.over, t.money, t.active]).toEqual([true, 80, false])
    const again = reopen()
    again.start()
    again.add(0)
    expect([again.over, again.phase, again.onSlip]).toEqual([true, 'betting', 0])
    again.newSession('neon', 'new', null)
    expect([again.over, again.room, again.cut, again.goal, again.money]).toEqual([false, 'neon', 'new', null, 80])
  })

  it('has no cash machine with a goal, and one in practice', () => {
    const t = useTrackStore()
    t.addMoney()
    expect(t.money).toBe(80)
    t.newSession('lounge', 'strip', null)
    t.addMoney()
    expect([t.money, t.brought, t.net]).toEqual([160, 160, 0])
  })

  it('moves to another room with everything it has', () => {
    const t = race(1, 2)
    t.next()
    t.add(4, 3)
    t.moveTo('pyramid')
    expect([t.room, t.money, t.onSlip, t.totals.races]).toEqual(['pyramid', 77, 3, 1])
  })

  it('knows when the goal is reached and when the money is gone', () => {
    const t = race(1, 2)
    t.money = 120
    expect([t.made, t.broke]).toEqual([true, false])
    t.money = 0
    expect([t.made, t.broke]).toEqual([false, true])
  })

  it('keeps the regulars\' books', () => {
    const t = useTrackStore()
    t.pays = [...PAYS]
    race(2, 5) // the favorite, and Dot's pair
    expect(t.rail).toMatchObject({ marge: 4, sal: -4, dot: 4 })
  })

  it('keeps only so many races on the list, but counts them all', () => {
    const t = useTrackStore()
    vi.spyOn(t, 'save').mockImplementation(() => {})
    for (let i = 0; i < RECORDS_KEPT + 5; i++) race(1, 2).next()
    expect([t.records.length, t.totals.races, t.records[0]!.id]).toEqual([RECORDS_KEPT, RECORDS_KEPT + 5, 6])
  })

  it('drops a save that makes no sense', () => {
    race(1, 2)
    const good = JSON.parse(localStorage.getItem(SAVE_KEY)!)
    expect(readSave(JSON.stringify(good))).not.toBeNull()
    const bad = [{ money: -5 }, { money: 1.5 }, { v: 2 }, { pays: [1] }, { slip: PAYS }, { phase: 'nap' }, { order: [1, 1, 2, 3, 4] }, { totals: null }]
    for (const change of bad) expect(readSave(JSON.stringify({ ...good, ...change })), JSON.stringify(change)).toBeNull()
    for (const junk of [null, '', '{', '[]', '7']) expect(readSave(junk)).toBeNull()
    expect(readSave(JSON.stringify({ ...good, records: [{ id: 'x' }], room: 'nowhere', rail: 4 }))).toMatchObject({ records: [], room: 'lounge', rail: { marge: 0 } })
  })
})

describe('trophies', () => {
  it('are kept, once each, and finish with the platinum', () => {
    const s = useTrophyStore()
    s.earn('off')
    s.earn('off')
    s.earn('nonsense')
    expect([s.earned, s.waiting]).toEqual([['off'], ['off']])
    for (const r of ROOMS) s.sawRoom(r.id)
    for (const l of LESSONS) s.read(`${l}/`)
    s.read('/learn')
    expect(s.earned).toEqual(['off', 'rooms', 'lessons'])
    for (const t of TROPHIES) if (t.id !== 'all') s.earn(t.id)
    expect(s.earned).toHaveLength(TROPHIES.length)
    setActivePinia(createPinia())
    expect(useTrophyStore().earned).toHaveLength(TROPHIES.length)
  })

  it('survive two tabs and a damaged save', () => {
    const one = useTrophyStore()
    setActivePinia(createPinia())
    const two = useTrophyStore()
    one.earn('off')
    two.earn('photo')
    expect(JSON.parse(localStorage.getItem(TROPHY_KEY)!).earned.sort()).toEqual(['off', 'photo'])
    localStorage.setItem(TROPHY_KEY, '{oops')
    setActivePinia(createPinia())
    expect(useTrophyStore().earned).toEqual([])
  })
})

describe('the caller', () => {
  it('only ever says what is true at that moment', () => {
    const names = ['One', 'Two', 'Three', 'Four', 'Five']
    for (let seed = 0; seed < 300; seed++) {
      const run = makeRun(seededRng(seed), [3, 1, 5, 2, 4])
      const calls = callRace(run, names)
      expect(calls[0]!.text).toContain('off')
      calls.slice(1).forEach((c, i) => {
        expect(c.t).toBeGreaterThanOrEqual(calls[i]!.t)
        const said = names.filter(n => c.text.includes(n))
        if (said.length === 1) expect(said[0]).toBe(names[standings(run, c.t)[0]! - 1])
      })
      const bell = calls.filter(c => c.text.startsWith('One lap to go'))
      expect(bell).toHaveLength(1) // said as the leader crosses the line, no sooner
      const leader = (t: number): number => run.at(standings(run, t)[0]!, t)
      expect(leader(bell[0]!.t)).toBeGreaterThanOrEqual(1)
      expect(leader(bell[0]!.t - 0.011)).toBeLessThan(1)
    }
    expect(resultCall([5, 3, 1, 2, 4], names, 15, true)).toBe('The photo says Five and Three! 3-5 pays 15.')
  })
})

describe('money', () => {
  it('reads as dollars', () => {
    expect([dollars(5), short(80), short(5), signed(-3), signed(4), signed(0), dollars(4000)]).toEqual(['$1.25', '$20', '$1.25', '−$0.75', '+$1.00', '$0.00', '$1,000.00'])
    expect([oneIn(0.5), oneIn(1 / 235)]).toEqual(['1 in 2', '1 in 235'])
  })
  it('counts a slip', () => expect(slipTotal([1, 2, 3])).toBe(6))
})
