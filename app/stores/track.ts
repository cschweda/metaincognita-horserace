// One session at the table: the money, the slip, the race and what came of it.
// All money is in quarters.
import { defineStore } from 'pinia'
import { emptySlip, MAX_BET, slipCost, slipTotal } from '~/engine/bets'
import type { Horse } from '~/engine/board'
import { cutById, DEFAULT_CUT, HORSES, makeBoard, MAX_PAY, MIN_PAY, PAIRS } from '~/engine/board'
import type { Card, Finish, Runner } from '~/engine/form'
import { betChances, betWins, drawCard, drawFormRace, FORM_BET, FORM_BETS, FORM_MAX, FORM_MIN, formPick, formPrices, newStable, recordRace, slipReturn, STABLE, STYLES, TASTES, trueChances } from '~/engine/form'
import { freshDrought, nextDrought, pick } from '~/engine/plans'
import type { Order } from '~/engine/race'
import { drawRace, LAPS, winningPair } from '~/engine/race'
import { liveRng } from '~/engine/rng'
import { BRING, DEFAULT_GOAL, GOALS, USUAL_BET } from '~/utils/money'
import { REGULARS } from '~/utils/regulars'
import { roomById, ROOMS, STABLE_NAMES } from '~/utils/rooms'

export const SAVE_KEY = 'two-bit-downs'
/** Races listed on the History page. The totals cover all of them. */
export const RECORDS_KEPT = 500

/** classic: the real machine. form: ours, with horses that last. */
export type Mode = 'classic' | 'form'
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
/** a place in the slip of whichever game it is */
export type RailBet = { id: string, bet: number }

interface Saved {
  mode: Mode
  /** the twelve horses; they outlive the session */
  stable: Runner[]
  /** today's race, in Racing Form */
  card: Card | null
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
/** The next race and its prices. */
function deal(mode: Mode, cut: string, stable: Runner[]): Pick<Saved, 'pays' | 'slip' | 'card'> {
  const { keep } = cutById(cut)
  if (mode === 'classic') return { pays: makeBoard(liveRng, keep), slip: emptySlip(), card: null }
  const card = drawCard(liveRng)
  return { pays: formPrices(stable, card, keep, liveRng), slip: FORM_BETS.map(() => 0), card }
}
function fresh(room: string, cut: string, goal: number | null, mode: Mode = 'classic', old: Runner[] = []): Saved {
  const stable = mode === 'form' && old.length === 0 ? newStable(liveRng) : old
  return {
    mode, stable, ...deal(mode, cut, stable), room, cut, goal, money: BRING, brought: BRING, over: false, phase: 'betting',
    lastSlip: null, order: null, seed: newSeed(),
    drought: freshDrought(), records: [], totals: noTotals(), rail: Object.fromEntries(REGULARS.map(r => [r.id, 0]))
  }
}

const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)
const whole = (v: unknown, min = 0, max = 1e9): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
const ten = (v: unknown, min: number, max: number): v is number[] => Array.isArray(v) && v.length === PAIRS.length && v.every(x => whole(x, min, max))
const isOrder = (v: unknown): v is Order => Array.isArray(v) && v.length === 5 && HORSES.every(h => v.includes(h))
const isPays = (v: unknown, mode: Mode): v is number[] => mode === 'classic'
  ? ten(v, MIN_PAY, MAX_PAY)
  : Array.isArray(v) && v.length === FORM_BETS.length && v.every(x => typeof x === 'number' && x >= FORM_MIN && x <= FORM_MAX && Number.isInteger(x * 4))
const isSlip = (v: unknown, mode: Mode): v is number[] => mode === 'classic'
  ? ten(v, 0, MAX_BET)
  : Array.isArray(v) && v.length === FORM_BETS.length && v.every(x => whole(x, 0, MAX_BET) && x % FORM_BET === 0)
const isFinish = (v: unknown): v is Finish => obj(v) && whole(v.place, 1, 5) && whole(v.laps, 1, 2) && typeof v.wet === 'boolean'
const isRunner = (v: unknown): v is Runner => obj(v) && typeof v.ability === 'number' && Math.abs(v.ability) < 5
  && Object.hasOwn(STYLES, String(v.style)) && Object.hasOwn(TASTES, String(v.likes))
  && whole(v.starts) && whole(v.wins) && whole(v.seconds) && Array.isArray(v.last) && v.last.length <= 5 && v.last.every(isFinish)
const isStable = (v: unknown): v is Runner[] => Array.isArray(v) && v.length === STABLE && v.every(isRunner)
const isCard = (v: unknown): v is Card => obj(v) && whole(v.laps, 1, 2) && typeof v.wet === 'boolean'
  && Array.isArray(v.runners) && v.runners.length === 5 && v.runners.every(x => whole(x, 0, STABLE - 1)) && new Set(v.runners).size === 5
function readRecord(v: unknown, mode: Mode): RaceRecord | null {
  return obj(v) && whole(v.id, 1) && whole(v.at, 0, 1e14) && typeof v.room === 'string' && isPays(v.pays, mode) && isSlip(v.slip, mode) && isOrder(v.order) && whole(v.after)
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
  if (!obj(v) || v.v !== 1) return null
  const mode: Mode = v.mode === 'form' ? 'form' : 'classic' // saves from before there were two games have none
  if (!whole(v.money) || !whole(v.brought, 1) || !isPays(v.pays, mode) || !isSlip(v.slip, mode) || !ten(v.drought, 0, 1e9)) return null
  if (mode === 'form' && (!isStable(v.stable) || !isCard(v.card))) return null
  if (v.phase !== 'betting' && v.phase !== 'running' && v.phase !== 'result') return null
  if (v.phase !== 'betting' && !isOrder(v.order)) return null
  const t = v.totals
  if (!obj(t) || !(['races', 'bets', 'bet', 'paid', 'wins', 'best'] as const).every(k => whole(t[k])) || typeof t.cost !== 'number' || !Number.isFinite(t.cost)) return null
  const rail = v.rail
  return {
    mode, stable: isStable(v.stable) ? v.stable : [], card: mode === 'form' ? v.card as Card : null,
    room: roomById(String(v.room)).id, cut: cutById(String(v.cut)).id,
    goal: GOALS.find(g => g === (v as Record<string, unknown>).goal) ?? null,
    money: v.money, brought: v.brought, over: v.over === true, phase: v.phase, pays: v.pays, slip: v.slip,
    lastSlip: isSlip(v.lastSlip, mode) ? v.lastSlip : null, order: isOrder(v.order) ? v.order : null,
    seed: whole(v.seed, 0, 2 ** 32) ? v.seed : newSeed(), drought: v.drought,
    records: Array.isArray(v.records) ? v.records.map(r => readRecord(r, mode)).filter(r => r !== null).slice(-RECORDS_KEPT) : [],
    totals: { races: t.races, bets: t.bets, bet: t.bet, paid: t.paid, cost: t.cost, wins: t.wins, best: t.best } as Totals,
    rail: Object.fromEntries(REGULARS.map(r => [r.id, obj(rail) && whole(rail[r.id], -1e9) ? rail[r.id] as number : 0]))
  }
}

export const useTrackStore = defineStore('track', {
  state: () => ({ ...fresh(ROOMS[0]!.id, DEFAULT_CUT, DEFAULT_GOAL), xray: false, quick: false }),
  getters: {
    form: (s): boolean => s.mode === 'form',
    /** the smallest bet, in quarters */
    step: (s): number => s.mode === 'form' ? FORM_BET : 1,
    laps: (s): number => s.card?.laps ?? LAPS,
    names: (s): readonly string[] => s.card === null ? roomById(s.room).names : s.card.runners.map(id => STABLE_NAMES[id]!),
    /** the five in today's race, by number */
    field: (s): Runner[] => s.card === null ? [] : s.card.runners.map(id => s.stable[id]!),
    /** how often each bet really wins; for the X-ray and the books */
    chances: (s): number[] => s.card === null ? [] : betChances(trueChances(s.stable, s.card)),
    /** the horses you have money on */
    mine: (s): Horse[] => HORSES.filter(h => s.slip.some((n, i) => n > 0 && (s.mode === 'form' ? FORM_BETS[i]!.horses : PAIRS[i]!).includes(h))),
    paid: (s): number => s.phase === 'result' && s.order !== null ? slipReturn(s.slip, s.pays, s.order) : 0,
    onSlip: (s): number => slipTotal(s.slip),
    /** a race has been run, or money is down */
    active: (s): boolean => !s.over && (s.totals.races > 0 || s.phase !== 'betting' || slipTotal(s.slip) > 0),
    winner: (s): number | null => s.phase === 'result' && s.order !== null ? winningPair(s.order) : null,
    net: (s): number => s.money + (s.phase === 'result' ? 0 : slipTotal(s.slip)) - s.brought,
    broke: (s): boolean => s.phase !== 'running' && s.money < (s.mode === 'form' ? FORM_BET : 1) && (s.phase === 'result' || slipTotal(s.slip) === 0),
    made: (s): boolean => s.goal !== null && s.phase !== 'running' && s.money >= s.goal,
    /** what each regular has their dollar on */
    railBets: (s): RailBet[] => REGULARS.map(r => ({ id: r.id, bet: s.card === null ? pick(r.plan, s.pays, s.drought, () => 0)! : formPick(r.formPlan, s.stable, s.card, s.pays, () => 0) }))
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
    newSession(room: string, cut: string, goal: number | null, mode?: Mode) {
      Object.assign(this, fresh(roomById(room).id, cutById(cut).id, goal, mode ?? this.mode, this.stable))
      this.save()
    },
    /** The table is the same in every room, so moving changes nothing but the view. */
    moveTo(room: string) {
      if (this.phase === 'running') return
      this.room = roomById(room).id
      this.save()
    },
    add(bet: number, quarters?: number) {
      if (this.phase !== 'betting' || this.over || this.slip[bet] === undefined) return
      const most = Math.min(quarters ?? this.step, MAX_BET - this.slip[bet]!, this.money)
      const n = most - most % this.step
      if (n <= 0) return
      this.slip[bet]! += n
      this.money -= n
      this.save()
    },
    take(bet: number, quarters?: number) {
      if (this.phase !== 'betting') return
      const n = Math.min(quarters ?? this.step, this.slip[bet] ?? 0)
      if (n <= 0) return
      this.slip[bet]! -= n
      this.money += n
      this.save()
    },
    clear() {
      if (this.phase !== 'betting') return
      this.money += slipTotal(this.slip)
      this.slip = this.slip.map(() => 0)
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
      this.order = this.card === null ? drawRace(liveRng, this.pays) : drawFormRace(liveRng, this.stable, this.card)
      this.seed = newSeed()
      this.phase = 'running'
      this.save()
    },
    finish() {
      if (this.phase !== 'running' || this.order === null) return
      const order = this.order
      const winner = winningPair(order)
      const bet = slipTotal(this.slip)
      const paid = slipReturn(this.slip, this.pays, order)
      this.money += paid
      const t = this.totals
      t.races++
      t.bet += bet
      t.paid += paid
      // in Racing Form a well-read bet can cost less than nothing
      t.cost += this.card === null ? slipCost(this.slip, this.pays) : this.slip.reduce((sum, n, i) => sum + n * (1 - this.chances[i]! * this.pays[i]!), 0)
      if (bet > 0) t.bets++
      if (paid > 0) t.wins++
      t.best = Math.max(t.best, paid - bet)
      for (const { id, bet: b } of this.railBets) this.rail[id] = (this.rail[id] ?? 0) - USUAL_BET + ((this.form ? betWins(b, order) : b === winner) ? USUAL_BET * this.pays[b]! : 0)
      this.drought = nextDrought(this.drought, winner)
      this.records.push({ id: t.races, at: Date.now(), room: this.room, pays: [...this.pays], slip: [...this.slip], order: this.order, after: this.money })
      if (this.records.length > RECORDS_KEPT) this.records.splice(0, this.records.length - RECORDS_KEPT)
      if (bet > 0) this.lastSlip = [...this.slip]
      if (this.card !== null) this.stable = recordRace(this.stable, this.card, order)
      this.phase = 'result'
      this.save()
    },
    next() {
      if (this.phase !== 'result' || this.over) return
      Object.assign(this, deal(this.mode, this.cut, this.stable))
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
      const { mode, stable, card, room, cut, goal, money, brought, over, phase, pays, slip, lastSlip, order, seed, drought, records, totals, rail } = this
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, mode, stable, card, room, cut, goal, money, brought, over, phase, pays, slip, lastSlip, order, seed, drought, records, totals, rail }))
      } catch { /* no storage, or it is full: play on without it */ }
    }
  }
})

/** Which horses are in a pair, for lighting them up. */
export const pairHorses = (pair: number | null): readonly Horse[] => pair === null ? [] : PAIRS[pair]!
