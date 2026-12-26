// The regulars. Each bets a dollar a race on a system they'd defend to the grave.
import type { FormPlanId } from '~/engine/form'
import type { PlanId } from '~/engine/plans'

export interface Regular { id: string, name: string, plan: PlanId, formPlan: FormPlanId, formCreed: string, creed: string, won: string }
export const REGULARS: readonly Regular[] = [
  { id: 'marge', name: 'Marge', plan: 'favorite', formPlan: 'f-favorite', formCreed: 'Always the favorite', creed: 'Always the favorite', won: 'Told you. Favorites!' },
  { id: 'sal', name: 'Big Sal', plan: 'longest', formPlan: 'f-longest', formCreed: 'Always the longest shot', creed: 'Always the longest shot', won: 'DRINKS ON ME!' },
  { id: 'dot', name: 'Dot', plan: 'number', formPlan: 'f-number', formCreed: 'Number 2, whoever wears it', creed: '2-5, her wedding date', won: 'Thank you, Harold.' },
  { id: 'vern', name: 'Vern', plan: 'due', formPlan: 'f-lately', formCreed: 'Whoever ran best lately', creed: 'Whoever is due', won: 'It was DUE!' }
]
