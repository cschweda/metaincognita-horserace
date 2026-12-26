// Every trophy is for trying or learning something. None needs a bigger bet, a long
// session or a big win.
export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum'
export interface Trophy { id: string, name: string, how: string, tier: Tier }

export const LESSONS = ['/learn/board', '/learn/due', '/learn/long-shots', '/learn/form'] as const

export const TROPHIES: readonly Trophy[] = [
  { id: 'off', name: 'And They\'re Off', how: 'Bet on a race', tier: 'bronze' },
  { id: 'cashed', name: 'Two Bits Richer', how: 'Have the winning pair', tier: 'bronze' },
  { id: 'watched', name: 'Just Looking', how: 'Watch a race without betting', tier: 'bronze' },
  { id: 'home', name: 'Called It a Night', how: 'Finish a session with a goal, win or lose', tier: 'bronze' },
  { id: 'photo', name: 'By a Nose', how: 'See a photo finish', tier: 'bronze' },
  { id: 'form', name: 'Morning Paper', how: 'Bet on a race with the Racing Form', tier: 'bronze' },
  { id: 'story', name: 'Knows Its History', how: 'Read the story of the real machine', tier: 'bronze' },
  { id: 'xray', name: 'X-Ray Specs', how: 'Turn on the X-ray and see the true chances', tier: 'silver' },
  { id: 'eye', name: 'Good Eye', how: 'With the X-ray off, bet to win on a horse that suits the distance and the track', tier: 'silver' },
  { id: 'cover', name: 'Can\'t Lose', how: 'Bet all ten pairs in one race, and find out', tier: 'silver' },
  { id: 'ahead', name: 'Quit While Ahead', how: 'Go home with more than you brought', tier: 'silver' },
  { id: 'lab', name: 'Lab Coat', how: 'Run a test in the Race Lab', tier: 'silver' },
  { id: 'rooms', name: 'The Full Tour', how: 'See a race in all four rooms', tier: 'gold' },
  { id: 'lessons', name: 'Handicapper', how: 'Read every lesson to the end', tier: 'gold' },
  { id: 'all', name: 'Permanent Fixture', how: 'Earn every other trophy', tier: 'platinum' }
]
