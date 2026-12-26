// The race caller. He sees what you see: the order right now, and nothing more.
import type { Horse } from '~/engine/board'
import type { Order, Run } from '~/engine/race'
import { standings, STRETCH } from '~/engine/race'

export interface Call { t: number, text: string }

/** Every line he will say, and when. `names` are the five racers, 1 to 5. */
export function callRace(run: Run, names: readonly string[]): Call[] {
  const n = (h: Horse): string => names[h - 1]!
  const calls: Call[] = [{ t: 0, text: 'And they\'re off!' }]
  const say = (t: number, text: string): void => void calls.push({ t, text })
  let front = standings(run, 0.08)[0]!
  say(0.08, `${n(front)} is first away`)
  const ways = [(h: Horse) => `${n(h)} takes the lead`, (h: Horse) => `Here comes ${n(h)}!`, (h: Horse) => `${n(h)} goes to the front`, (h: Horse) => `Now it's ${n(h)}`]
  let [last, way, half] = [0.08, 0, run.laps === 1]
  for (let t = 0.1; t < STRETCH - 0.02; t += 0.01) {
    const now = standings(run, t)
    if (!half && run.at(now[0]!, t) >= run.laps - 1) { // as the leader crosses the line, with the lap sign
      half = true
      last = t
      front = now[0]!
      say(t, `One lap to go! ${n(now[0]!)}, then ${n(now[1]!)}`)
    } else if (now[0] !== front && t - last > 0.07) {
      front = now[0]!
      last = t
      say(t, ways[way++ % ways.length]!(front))
    }
  }
  say(STRETCH, 'Into the stretch, and it\'s anybody\'s race!')
  const late = standings(run, 0.9)
  say(0.9, `${n(late[0]!)} and ${n(late[1]!)}, with ${n(late[2]!)} right there!`)
  return calls
}

export function resultCall(order: Order, names: readonly string[], pays: number, photo: boolean): string {
  return `${photo ? 'The photo says' : 'It\'s'} ${names[order[0] - 1]} and ${names[order[1] - 1]}! ${[order[0], order[1]].sort().join('-')} pays ${pays}.`
}

/** Racing Form: who won matters there, so the order is said as well. */
export function formCall(order: Order, names: readonly string[], exacta: number, photo: boolean): string {
  return `${names[order[0] - 1]} wins${photo ? ', and the photo gives second to' : ', with'} ${names[order[1] - 1]}${photo ? '' : ' second'}! The exacta pays ${exacta}.`
}
