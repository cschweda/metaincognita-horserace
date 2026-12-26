import { onScopeDispose, ref, watch } from 'vue'
import { cutById } from '~/engine/board'
import type { PlanId } from '~/engine/plans'
import type { GoalOdds } from '~/engine/simulate'
import { goalRun } from '~/engine/simulate'
import { BRING, GOALS, USUAL_BET } from '~/utils/money'

export const GOAL_PLANS: readonly PlanId[] = ['favorite', 'middle', 'longest']
const PEOPLE = 4000
const known = new Map<string, GoalOdds[][]>()

/** How often each plan makes each goal, by playing it out. Null while it is still counting. */
export function useGoalOdds(cut: () => string) {
  const odds = ref<GoalOdds[][] | null>(null)
  let timer = 0
  function count(id: string): void {
    window.clearTimeout(timer)
    odds.value = known.get(id) ?? null
    if (odds.value !== null) return
    const runs = GOAL_PLANS.map(p => goalRun(p, cutById(id).keep, BRING, USUAL_BET, GOALS))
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
  watch(cut, count, { immediate: true })
  onScopeDispose(() => window.clearTimeout(timer))
  return odds
}
