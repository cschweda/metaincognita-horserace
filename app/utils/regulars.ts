// The regulars. Each bets a dollar a race on a system they'd defend to the grave.
import type { PlanId } from '~/engine/plans'

export interface Regular { id: string, name: string, plan: PlanId, creed: string, won: string }
export const REGULARS: readonly Regular[] = [
  { id: 'marge', name: 'Marge', plan: 'favorite', creed: 'Always the favorite', won: 'Told you. Favorites!' },
  { id: 'sal', name: 'Big Sal', plan: 'longest', creed: 'Always the longest shot', won: 'DRINKS ON ME!' },
  { id: 'dot', name: 'Dot', plan: 'number', creed: '2-5, her wedding date', won: 'Thank you, Harold.' },
  { id: 'vern', name: 'Vern', plan: 'due', creed: 'Whoever is due', won: 'It was DUE!' }
]
