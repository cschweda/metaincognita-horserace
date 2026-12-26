import { onScopeDispose, ref, watch } from 'vue'
import { cutById } from '~/engine/board'
import type { AnyPlan, GoalOdds } from '~/engine/simulate'
import { goalRun } from '~/engine/simulate'
import type { Mode } from '~/stores/track'
import { BRING, GOALS, USUAL_BET } from '~/utils/money'

export const GOAL_PLANS: Record<Mode, readonly AnyPlan[]> = { classic: ['favorite', 'middle', 'longest'], form: ['f-lately', 'f-favorite', 'f-suited'] }
const PEOPLE = 4000
const known = new Map<string, GoalOdds[][]>()

/** How often each plan makes each goal, by playing it out. Null while it is still counting. */
export function useGoalOdds(cut: () => string, mode: () => Mode) {
  const odds = ref<GoalOdds[][] | null>(null)
  let timer = 0
  function count(): void {
    const id = `${mode()}/${cut()}`
    window.clearTimeout(timer)
    odds.value = known.get(id) ?? null
    if (odds.value !== null) return
    const runs = GOAL_PLANS[mode()].map(p => goalRun(p, cutById(cut()).keep, BRING, USUAL_BET, GOALS))
    const slice = (): void => {
      const until = performance.now() + 12
      while (performance.now() < until) {
        const run = runs.find(r => r.people() < PEOPLE)
        if (run === undefined) {
          known.set(id, runs.map(r => r.results()))
          odds.value = known.get(id)!
          return
        }
        run.playOne()
      }
      timer = window.setTimeout(slice)
    }
    timer = window.setTimeout(slice, 60)
  }
  watch([cut, mode], count, { immediate: true })
  onScopeDispose(() => window.clearTimeout(timer))
  return odds
}
