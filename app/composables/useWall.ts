import { computed } from 'vue'
import { carpet } from '~/utils/roomArt'
import { roomById } from '~/utils/rooms'

let rug = ''
function rugUrl(): string {
  if (rug === '') {
    const c = document.createElement('canvas')
    c.width = 640
    c.height = 420
    const g = c.getContext('2d')
    if (g === null) return ''
    carpet(g, 0, 0, 640, 420)
    g.fillStyle = '#160818a6' // dim enough to read over
    g.fillRect(0, 0, 640, 420)
    rug = `url(${c.toDataURL('image/png')})`
  }
  return rug
}

/** The page behind the table, to match the room. */
export function useWall(room: () => string) {
  return computed(() => {
    const r = roomById(room())
    const images: Record<string, () => string> = {
      lounge: () => rugUrl(),
      neon: () => 'radial-gradient(60% 40% at 15% 0, #ff4fb866, transparent), radial-gradient(60% 45% at 90% 5%, #29e0ff55, transparent), repeating-linear-gradient(90deg, #ff4fb81f 0 2px, transparent 2px 64px), repeating-linear-gradient(0deg, #29e0ff1a 0 2px, transparent 2px 64px)',
      pyramid: () => 'radial-gradient(70% 45% at 50% 0, #ff9a3a77, transparent), repeating-linear-gradient(90deg, #ffc94a14 0 34px, #1f8f9a1f 34px 44px, transparent 44px 90px)',
      crosstown: () => 'repeating-conic-gradient(#ffd21f 0 25%, #14110f 0 50%), radial-gradient(60% 50% at 80% 0, #7a4aa088, transparent), radial-gradient(60% 50% at 10% 10%, #ff8f5a44, transparent)'
    }
    const image = images[r.id]?.() ?? 'none'
    return {
      '--trim': r.trim,
      'backgroundColor': r.wall,
      'backgroundImage': image,
      ...(r.id === 'crosstown' ? { backgroundSize: '24px 24px, auto, auto', backgroundRepeat: 'repeat-x, no-repeat, no-repeat' } : {})
    }
  })
}
