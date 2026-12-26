// One session at the table: the money, the slip, the race and what came of it.
// All money is in quarters.
import { defineStore } from 'pinia'
import { emptySlip, MAX_BET, slipCost, slipPays, slipTotal } from '~/engine/bets'
import type { Horse } from '~/engine/board'
import { cutById, DEFAULT_CUT, HORSES, makeBoard, MAX_PAY, MIN_PAY, PAIRS } from '~/engine/board'
import { freshDrought, nextDrought, pick } from '~/engine/plans'
import type { Order } from '~/engine/race'
import { drawRace, winningPair } from '~/engine/race'
import { liveRng } from '~/engine/rng'
import { BRING, DEFAULT_GOAL, GOALS, USUAL_BET } from '~/utils/money'
import { REGULARS } from '~/utils/regulars'
import { roomById, ROOMS } from '~/utils/rooms'

export const SAVE_KEY = 'two-bit-downs'
/** Races listed on the History page. The totals cover all of them. */
export const RECORDS_KEPT = 500

export type Phase = 'betting' | 'running' | 'result'
export interface RaceRecord {
  id: number
  /** when, in milliseconds */
  at: number
  room: string
  pays: number[]
  slip: number[]
  order: Order
  /** money in hand once it was paid */
  after: number
}
export interface Totals { races: number, bets: number, bet: number, paid: number, /** what the house could expect to keep */ cost: number, wins: number, best: number }
const noTotals = (): Totals => ({ races: 0, bets: 0, bet: 0, paid: 0, cost: 0, wins: 0, best: 0 })
export type RailBet = { id: string, pair: number | null }

interface Saved {
  room: string
  cut: string
  goal: number | null
  money: number
  brought: number
  over: boolean
  phase: Phase
  pays: number[]
  slip: number[]
  lastSlip: number[] | null
  order: Order | null
  /** how the race is run; it has no say in who wins */
  seed: number
  drought: number[]
  records: RaceRecord[]
  totals: Totals
  /** won or lost so far, by each regular */
  rail: Record<string, number>
}
const newSeed = (): number => Math.floor(liveRng() * 2 ** 32)
function fresh(room: string, cut: string, goal: number | null): Saved {
  return {
    room, cut, goal, money: BRING, brought: BRING, over: false, phase: 'betting',
    pays: makeBoard(liveRng, cutById(cut).keep), slip: emptySlip(), lastSlip: null, order: null, seed: newSeed(),
    drought: freshDrought(), records: [], totals: noTotals(), rail: Object.fromEntries(REGULARS.map(r => [r.id, 0]))
  }
}

const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)
const whole = (v: unknown, min = 0, max = 1e9): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
const ten = (v: unknown, min: number, max: number): v is number[] => Array.isArray(v) && v.length === PAIRS.length && v.every(x => whole(x, min, max))
const isOrder = (v: unknown): v is Order => Array.isArray(v) && v.length === 5 && HORSES.every(h => v.includes(h))
function readRecord(v: unknown): RaceRecord | null {
  return obj(v) && whole(v.id, 1) && whole(v.at, 0, 1e14) && typeof v.room === 'string' && ten(v.pays, MIN_PAY, MAX_PAY) && ten(v.slip, 0, MAX_BET) && isOrder(v.order) && whole(v.after)
    ? { id: v.id, at: v.at, room: roomById(v.room).id, pays: v.pays, slip: v.slip, order: v.order, after: v.after }
    : null
}
/** A save that doesn't add up is dropped, not repaired. */
export function readSave(text: string | null): Saved | null {
  let v: unknown
  try {
    v = JSON.parse(text ?? 'null')
  } catch {
    return null
  }
  if (!obj(v) || v.v !== 1 || !whole(v.money) || !whole(v.brought, 1) || !ten(v.pays, MIN_PAY, MAX_PAY) || !ten(v.slip, 0, MAX_BET) || !ten(v.drought, 0, 1e9)) return null
  if (v.phase !== 'betting' && v.phase !== 'running' && v.phase !== 'result') return null
  if (v.phase !== 'betting' && !isOrder(v.order)) return null
  const t = v.totals
  if (!obj(t) || !(['races', 'bets', 'bet', 'paid', 'wins', 'best'] as const).every(k => whole(t[k])) || typeof t.cost !== 'number' || !Number.isFinite(t.cost)) return null
  const rail = v.rail
  return {
    room: roomById(String(v.room)).id, cut: cutById(String(v.cut)).id,
    goal: GOALS.find(g => g === (v as Record<string, unknown>).goal) ?? null,
    money: v.money, brought: v.brought, over: v.over === true, phase: v.phase, pays: v.pays, slip: v.slip,
    lastSlip: ten(v.lastSlip, 0, MAX_BET) ? v.lastSlip : null, order: isOrder(v.order) ? v.order : null,
    seed: whole(v.seed, 0, 2 ** 32) ? v.seed : newSeed(), drought: v.drought,
    records: Array.isArray(v.records) ? v.records.map(readRecord).filter(r => r !== null).slice(-RECORDS_KEPT) : [],
    totals: { races: t.races, bets: t.bets, bet: t.bet, paid: t.paid, cost: t.cost, wins: t.wins, best: t.best } as Totals,
    rail: Object.fromEntries(REGULARS.map(r => [r.id, obj(rail) && whole(rail[r.id], -1e9) ? rail[r.id] as number : 0]))
  }
}

export const useTrackStore = defineStore('track', {
  state: () => ({ ...fresh(ROOMS[0]!.id, DEFAULT_CUT, DEFAULT_GOAL), xray: false, quick: false }),
  getters: {
    onSlip: (s): number => slipTotal(s.slip),
    /** a race has been run, or money is down */
    active: (s): boolean => !s.over && (s.totals.races > 0 || s.phase !== 'betting' || slipTotal(s.slip) > 0),
    winner: (s): number | null => s.phase === 'result' && s.order !== null ? winningPair(s.order) : null,
    net: (s): number => s.money + (s.phase === 'result' ? 0 : slipTotal(s.slip)) - s.brought,
    broke: (s): boolean => s.phase !== 'running' && s.money === 0 && (s.phase === 'result' || slipTotal(s.slip) === 0),
    made: (s): boolean => s.goal !== null && s.phase !== 'running' && s.money >= s.goal,
    /** what each regular has their dollar on */
    railBets: (s): RailBet[] => REGULARS.map(r => ({ id: r.id, pair: pick(r.plan, s.pays, s.drought, () => 0) }))
  },
  actions: {
    open() {
      let saved: Saved | null = null
      try {
        saved = readSave(localStorage.getItem(SAVE_KEY))
      } catch { /* no storage */ }
      if (saved === null) return
      Object.assign(this, saved)
      // the page was closed in mid-race: the draw was already made, so it stands
      if (this.phase === 'running') this.finish()
    },
    newSession(room: string, cut: string, goal: number | null) {
      Object.assign(this, fresh(roomById(room).id, cutById(cut).id, goal))
      this.save()
    },
    /** The table is the same in every room, so moving changes nothing but the view. */
    moveTo(room: string) {
      if (this.phase === 'running') return
      this.room = roomById(room).id
      this.save()
    },
    add(pair: number, quarters = 1) {
      if (this.phase !== 'betting' || this.over || PAIRS[pair] === undefined) return
      const n = Math.min(quarters, MAX_BET - this.slip[pair]!, this.money)
      if (n <= 0) return
      this.slip[pair]! += n
      this.money -= n
      this.save()
    },
    take(pair: number, quarters = 1) {
      if (this.phase !== 'betting') return
      const n = Math.min(quarters, this.slip[pair] ?? 0)
      if (n <= 0) return
      this.slip[pair]! -= n
      this.money += n
      this.save()
    },
    clear() {
      if (this.phase !== 'betting') return
      this.money += slipTotal(this.slip)
      this.slip = emptySlip()
      this.save()
    },
    same() {
      if (this.lastSlip === null || this.phase !== 'betting') return
      this.clear()
      if (slipTotal(this.lastSlip) > this.money) return
      this.lastSlip.forEach((n, i) => this.add(i, n))
    },
    /** The bell: no more bets, and only now is the winner drawn. */
    start() {
      if (this.phase !== 'betting' || this.over) return
      this.order = drawRace(liveRng, this.pays)
      this.seed = newSeed()
      this.phase = 'running'
      this.save()
    },
    finish() {
      if (this.phase !== 'running' || this.order === null) return
      const winner = winningPair(this.order)
      const bet = slipTotal(this.slip)
      const paid = slipPays(this.slip, this.pays, winner)
      this.money += paid
      const t = this.totals
      t.races++
      t.bet += bet
      t.paid += paid
      t.cost += slipCost(this.slip, this.pays)
      if (bet > 0) t.bets++
      if (paid > 0) t.wins++
      t.best = Math.max(t.best, paid - bet)
      for (const { id, pair } of this.railBets) this.rail[id] = (this.rail[id] ?? 0) - USUAL_BET + (pair === winner ? USUAL_BET * this.pays[winner]! : 0)
      this.drought = nextDrought(this.drought, winner)
      this.records.push({ id: t.races, at: Date.now(), room: this.room, pays: [...this.pays], slip: [...this.slip], order: this.order, after: this.money })
      if (this.records.length > RECORDS_KEPT) this.records.splice(0, this.records.length - RECORDS_KEPT)
      if (bet > 0) this.lastSlip = [...this.slip]
      this.phase = 'result'
      this.save()
    },
    next() {
      if (this.phase !== 'result' || this.over) return
      this.pays = makeBoard(liveRng, cutById(this.cut).keep)
      this.slip = emptySlip()
      this.order = null
      this.phase = 'betting'
      this.save()
    },
    /** Practice only: with a goal there is no cash machine. */
    addMoney() {
      if (this.goal !== null || this.over) return
      this.money += BRING
      this.brought += BRING
      this.save()
    },
    goHome() {
      if (this.phase === 'running' || this.over || this.totals.races === 0) return
      if (this.phase === 'betting') this.clear()
      this.over = true
      this.save()
    },
    save() {
      const { room, cut, goal, money, brought, over, phase, pays, slip, lastSlip, order, seed, drought, records, totals, rail } = this
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, room, cut, goal, money, brought, over, phase, pays, slip, lastSlip, order, seed, drought, records, totals, rail }))
      } catch { /* no storage, or it is full: play on without it */ }
    }
  }
})

/** Which horses are in a pair, for lighting them up. */
export const pairHorses = (pair: number | null): readonly Horse[] => pair === null ? [] : PAIRS[pair]!
