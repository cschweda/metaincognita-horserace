// Where the table stands. A room changes the look, the racers and their names.
// The boards, the odds and the draw are the same in all of them.
import type { Horse } from '~/engine/board'

export type Racer = 'horse' | 'camel' | 'taxi'
export interface Room {
  id: string
  name: string
  about: string
  racer: Racer
  /** what one of them is called */
  one: string
  names: readonly [string, string, string, string, string]
  /** the page around the table */
  wall: string
  /** trim, glow and lettering */
  trim: string
}

export const ROOMS: readonly Room[] = [
  {
    id: 'lounge', name: 'The Back Lounge, 1994', racer: 'horse', one: 'horse', wall: '#2a0f1c', trim: '#e8b64c',
    about: 'Loud carpet, tired brass, dead bulbs and a smell you never quite place. The original.',
    names: ['Second Mortgage', 'Comped Buffet', 'Ask My Wife', 'Loose Change', 'One More Race']
  },
  {
    id: 'neon', name: 'Neon Mile', racer: 'horse', one: 'horse', wall: '#1b0540', trim: '#ff4fb8',
    about: 'The Strip at midnight with every sign switched on.',
    names: ['Lucky Motel', 'Last Call', 'Valet Parking', 'Ice Machine', 'Sunrise Regret']
  },
  {
    id: 'pyramid', name: 'Pyramid Stakes', racer: 'camel', one: 'camel', wall: '#2b1503', trim: '#ffc94a',
    about: 'Camels under a glass pyramid. A Las Vegas casino really had these.',
    names: ['Hump Day', 'Dry Spell', 'Two Lumps', 'Mirage Discount', 'Spits at Strangers']
  },
  {
    id: 'crosstown', name: 'Crosstown Cabs', racer: 'taxi', one: 'cab', wall: '#0a1330', trim: '#ffd21f',
    about: 'Five cabs, no traffic laws. New York-New York raced taxis like these.',
    names: ['Off Duty', 'Exact Change', 'Airport Flat Rate', 'Meter\'s Running', 'No Such Address']
  }
]
/** The twelve that run in Racing Form, in every room. */
export const STABLE_NAMES = ['Rent Money', 'Small Print', 'Early Bird Special', 'Plan B', 'Tax Refund', 'Never Again', 'Free Parking', 'Good Behavior', 'Double Coupon', 'Ask Again Later', 'Slow News Day', 'Left at the Altar'] as const
export const roomById = (id: string): Room => ROOMS.find(r => r.id === id) ?? ROOMS[0]!

/** The colors American tracks use for these numbers. */
export const SILKS: Record<Horse, { cloth: string, ink: string, name: string }> = {
  1: { cloth: '#e0242f', ink: '#ffffff', name: 'red' },
  2: { cloth: '#f7f3e8', ink: '#14110f', name: 'white' },
  3: { cloth: '#2459d6', ink: '#ffffff', name: 'blue' },
  4: { cloth: '#ffd21f', ink: '#14110f', name: 'yellow' },
  5: { cloth: '#0c7a3a', ink: '#ffffff', name: 'green' }
}
