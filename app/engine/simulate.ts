// Races by the thousand, by the same rules as the table: same boards, same draw, same pays.
import { boardChances, makeBoard, PAIRS } from './board'
import type { Card as FormCard, FormPlanId } from './form'
import { betChances, drawCard, drawFormRace, FORM_BET, FORM_PLANS, formPick, formPrices, newStable, recordRace, trueChances } from './form'
import type { PlanId } from './plans'
import { freshDrought, pick, planById } from './plans'
import type { Rng } from './rng'
import { pickWeighted, seededRng } from './rng'

interface Card { pays: number[], chances: number[] }
/** Boards made in advance: far more than a person sees in a week, and quick to deal from. */
const DECK = 3000
const decks = new Map<number, Card[]>()
export function deckOf(keep: number): Card[] {
  let deck = decks.get(keep)
  if (deck === undefined) {
    const rng = seededRng(20261226)
    deck = Array.from({ length: DECK }, () => {
      const pays = makeBoard(rng, keep)
      return { pays, chances: boardChances(pays) }
    })
    decks.set(keep, deck)
  }
  return deck
}

// ── The same for Racing Form ────────────────────────────────────────────────
export type AnyPlan = PlanId | FormPlanId
export const isFormPlan = (plan: AnyPlan): plan is FormPlanId => plan.startsWith('f-')
/** The name of a plan from either game. */
export const planName = (plan: AnyPlan): string => isFormPlan(plan) ? FORM_PLANS.find(p => p.id === plan)!.name : planById(plan).name
/** Every plan makes one bet a race there, so all a race needs is that bet's chance and its price. */
type Offer = Record<FormPlanId, { chance: number, pays: number }>
const formDecks = new Map<number, Offer[]>()
const [STABLES, DAYS] = [120, 60]
export function formDeckOf(keep: number): Offer[] {
  let deck = formDecks.get(keep)
  if (deck === undefined) {
    const rng = seededRng(20261226)
    deck = []
    for (let s = 0; s < STABLES; s++) {
      let stable = newStable(rng)
      for (let d = 0; d < DAYS; d++) {
        const card: FormCard = drawCard(rng)
        const pays = formPrices(stable, card, keep, rng)
        const chances = betChances(trueChances(stable, card))
        deck.push(Object.fromEntries(FORM_PLANS.map((p) => {
          const i = formPick(p.id, stable, card, pays, rng)
          return [p.id, { chance: chances[i]!, pays: pays[i]! }]
        })) as Offer)
        stable = recordRace(stable, card, drawFormRace(rng, stable, card))
      }
    }
    formDecks.set(keep, deck)
  }
  return deck
}
/** What a plan gets back per dollar, by the exact chances. */
export const formReturn = (plan: FormPlanId, keep: number): number => {
  const deck = formDeckOf(keep)
  return deck.reduce((sum, o) => sum + o[plan].chance * o[plan].pays, 0) / deck.length
}

/** Plays one race after another. Each call returns what a bet of 1 got back. */
export function racegoer(plan: AnyPlan, keep: number, rng: Rng): () => number {
  if (isFormPlan(plan)) {
    const offers = formDeckOf(keep)
    return () => {
      const { chance, pays } = offers[Math.floor(rng() * offers.length)]![plan]
      return rng() < chance ? pays : 0
    }
  }
  const deck = deckOf(keep)
  const drought = freshDrought()
  return () => {
    const { pays, chances } = deck[Math.floor(rng() * deck.length)]!
    const mine = pick(plan, pays, drought, rng)
    const winner = pickWeighted(rng, chances)
    for (let i = 0; i < drought.length; i++) drought[i] = i === winner ? 0 : drought[i]! + 1
    return mine === null ? pays[winner]! / PAIRS.length : mine === winner ? pays[winner]! : 0
  }
}

// ── The lab: many people, each playing the same number of races ─────────────
export interface LabSetup { plan: AnyPlan, keep: number, races: number, people: number }
export interface LabResult extends LabSetup {
  /** share of the money bet that came back */
  returned: number
  /** share of races that paid anything */
  hits: number
  /** what each person ended with, in bets won or lost, lowest first */
  ends: number[]
  ahead: number
  longestDry: number
}

/** Step it until `done()`, a few people at a time, so the page can breathe. */
export function labRun(setup: LabSetup, seed: number) {
  const rng = seededRng(seed)
  const ends: number[] = []
  let [paid, hits, longestDry] = [0, 0, 0]
  return {
    people: () => ends.length,
    done: () => ends.length >= setup.people,
    playOne() {
      const race = racegoer(setup.plan, setup.keep, rng)
      let [mine, dry] = [0, 0]
      for (let i = 0; i < setup.races; i++) {
        const got = race()
        mine += got
        if (got > 0) {
          hits++
          dry = 0
        } else if (++dry > longestDry) longestDry = dry
      }
      paid += mine
      ends.push(mine - setup.races)
    },
    result(): LabResult {
      const sorted = ends.toSorted((a, b) => a - b)
      const bets = ends.length * setup.races
      return { ...setup, people: ends.length, returned: paid / bets, hits: hits / bets, ends: sorted, ahead: sorted.filter(e => e > 1e-9).length / ends.length, longestDry }
    }
  }
}

// ── The goal: play until you have it or the money is gone ───────────────────
export interface GoalOdds { /** in 100 */ made: number, /** the middle person's session */ races: number }
/** Everybody brings `bring`, bets `bet` a race and stops at the goal or when broke. One run answers every goal. */
export function goalRun(plan: AnyPlan, keep: number, bring: number, bet: number, goals: readonly number[], seed = 1985) {
  const rng = seededRng(seed)
  const made = goals.map(() => 0)
  const races = goals.map(() => [] as number[])
  let people = 0
  const least = isFormPlan(plan) ? FORM_BET : 1
  return {
    people: () => people,
    playOne() {
      const race = racegoer(plan, keep, rng)
      let [money, n, next] = [bring, 0, 0]
      while (next < goals.length && money >= least) {
        const stake = Math.min(bet, money)
        money += stake * race() - stake
        n++
        while (next < goals.length && money >= goals[next]!) {
          made[next]!++
          races[next++]!.push(n)
        }
      }
      for (; next < goals.length; next++) races[next]!.push(n)
      people++
    },
    results: (): GoalOdds[] => goals.map((_, i) => ({
      made: Math.round(made[i]! / people * 100),
      races: races[i]!.toSorted((a, b) => a - b)[people >> 1] ?? 0
    }))
  }
}
