// The trophy shelf. Saved apart from the session, so starting over doesn't clear it.
import { defineStore } from 'pinia'
import { ROOMS } from '~/utils/rooms'
import { LESSONS, TROPHIES } from '~/utils/trophies'

export const TROPHY_KEY = 'two-bit-downs-trophies'

interface Shelf { earned: string[], rooms: string[], lessons: string[] }
const known = (raw: unknown, allowed: readonly string[]): string[] => Array.isArray(raw) ? allowed.filter(id => raw.includes(id)) : []
function load(): Shelf {
  let raw: Record<string, unknown> | null = null
  try {
    raw = JSON.parse(localStorage.getItem(TROPHY_KEY) ?? 'null') as Record<string, unknown> | null
  } catch { /* unreadable: an empty shelf */ }
  return { earned: known(raw?.earned, TROPHIES.map(t => t.id)), rooms: known(raw?.rooms, ROOMS.map(r => r.id)), lessons: known(raw?.lessons, LESSONS) }
}

export const useTrophyStore = defineStore('trophies', {
  state: () => ({ ...load(), /** earned, not yet shown */ waiting: [] as string[] }),
  actions: {
    earn(id: string) {
      this.merge()
      if (this.earned.includes(id) || !TROPHIES.some(t => t.id === id)) return
      this.earned.push(id)
      this.waiting.push(id)
      if (id !== 'all' && TROPHIES.every(t => t.id === 'all' || this.earned.includes(t.id))) this.earn('all')
      this.save()
    },
    sawRoom(id: string) {
      if (!this.rooms.includes(id)) this.rooms.push(id)
      if (ROOMS.every(r => this.rooms.includes(r.id))) this.earn('rooms')
      this.save()
    },
    read(path: string) {
      const lesson = LESSONS.find(l => path.replace(/\/$/, '') === l)
      if (lesson === undefined || this.lessons.includes(lesson)) return
      this.lessons.push(lesson)
      if (this.lessons.length === LESSONS.length) this.earn('lessons')
      this.save()
    },
    /** Another tab may have earned some too. */
    merge() {
      const saved = load()
      for (const key of ['earned', 'rooms', 'lessons'] as const) this[key] = [...new Set([...this[key], ...saved[key]])]
    },
    save() {
      this.merge()
      try {
        localStorage.setItem(TROPHY_KEY, JSON.stringify({ earned: this.earned, rooms: this.rooms, lessons: this.lessons }))
      } catch { /* no storage: they last until the page closes */ }
    }
  }
})
