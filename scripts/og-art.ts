// The share picture, drawn by the game's own art. Bundled and run by og-image.mjs.
import { drawRacer } from '../app/utils/racerArt'
import { carpet, drawRoom } from '../app/utils/roomArt'
import { roomById } from '../app/utils/rooms'
import type { Horse } from '../app/engine/board'

const PAYS: [string, number][] = [['1-2', 5], ['1-3', 39], ['1-4', 200], ['2-5', 2], ['4-5', 79]]
const CLOTH: Record<string, [string, string]> = { 1: ['#e0242f', '#fff'], 2: ['#f7f3e8', '#14110f'], 3: ['#2459d6', '#fff'], 4: ['#ffd21f', '#14110f'], 5: ['#0c7a3a', '#fff'] }
type Ctx = CanvasRenderingContext2D

export function drawCard(g: Ctx): void {
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void => {
    g.fillStyle = fill
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const text = (s: string, x: number, y: number, font: string, fill: string | CanvasGradient): void => {
    g.font = font
    g.fillStyle = fill
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(s, x, y)
  }
  const down = (y0: number, y1: number, ...c: string[]): CanvasGradient => {
    const f = g.createLinearGradient(0, y0, 0, y1)
    c.forEach((s, i) => f.addColorStop(i / (c.length - 1), s))
    return f
  }
  const bulb = (x: number, y: number, dead: boolean, r = 4): void => {
    if (!dead) {
      const f = g.createRadialGradient(x, y, 0, x, y, r * 3.4)
      f.addColorStop(0, '#ffd98acc')
      f.addColorStop(1, 'transparent')
      g.fillStyle = f
      g.fillRect(x - 16, y - 16, 32, 32)
    }
    g.fillStyle = dead ? '#4a3626' : '#fff3c8'
    g.beginPath()
    g.arc(x, y, r, 0, 7)
    g.fill()
  }
  // the lounge, 1994
  g.save()
  g.scale(1.2, 1.2)
  drawRoom(g, roomById('lounge'))
  g.restore()
  g.save()
  g.translate(0, 250)
  carpet(g, 0, 0, 1200, 380)
  g.restore()
  g.fillStyle = down(0, 630, '#1a060caa', '#1a060c33', '#1a060ccc')
  g.fillRect(0, 0, 1200, 630)

  // five cabinets: center x, top, width, height
  const cabinet = (cx: number, top: number, w: number, h: number, name: string, metal: string[], paint: (x: number, y: number, w: number, h: number) => void): void => {
    const x = cx - w / 2
    g.shadowColor = '#000'
    g.shadowBlur = 26
    box(x, top, w, h, 18, down(top, top + h, ...metal))
    g.shadowBlur = 0
    g.strokeStyle = '#1a0a08'
    g.lineWidth = 3
    g.stroke()
    const k = w / 292
    box(x + 12, top + 12, w - 24, 48 * k + 6, 10, '#2a0a12')
    for (let i = 0; i < 17; i++) for (const y of [top + 17, top + 13 + 48 * k]) bulb(x + 20 + i * (w - 40) / 16, y, (i * 7 + Math.round(cx)) % 9 === 0, 1.6)
    text(name, cx, top + 16 + 24 * k, `${22 * k + 1}px Bungee`, '#ffe9b8')
    const [sy, sh] = [top + 26 + 48 * k, h - 48 * k - 26 - 58 * k]
    g.save()
    g.beginPath()
    g.roundRect(x + 12, sy, w - 24, sh, 8)
    g.clip()
    paint(x + 12, sy, w - 24, sh)
    g.fillStyle = '#ffffff16' // old glass
    g.beginPath()
    g.moveTo(x + w * 0.55, sy)
    g.lineTo(x + w * 0.8, sy)
    g.lineTo(x + w * 0.45, sy + sh)
    g.lineTo(x + w * 0.2, sy + sh)
    g.fill()
    g.restore()
    box(cx - 58 * k, top + h - 48 * k, 116 * k, 34 * k, 17 * k, '#b3122a')
    g.strokeStyle = '#ffe0a0'
    g.lineWidth = 2
    g.stroke()
    text('BET 25¢', cx, top + h - 30 * k, `${17 * k}px Bungee`, '#fff')
  }
  const racer = (room: string, h: Horse, phase: number, size: number, sx: number) => (x: number, y: number, w: number, tall: number): void => {
    const r = roomById(room)
    const z = tall / 330
    g.save()
    g.translate(x - sx * z, y - 24 * z)
    g.scale(z * 1.35, z * 1.35)
    drawRoom(g, r)
    g.restore()
    g.fillStyle = down(y + tall * 0.72, y + tall, r.id === 'lounge' ? '#a5744a' : r.id === 'neon' ? '#4b1d86' : r.id === 'pyramid' ? '#e0b56c' : '#4a4d57', '#1a0a08')
    g.fillRect(x, y + tall * 0.76, w, tall)
    g.fillStyle = '#0007'
    g.beginPath()
    g.ellipse(x + w / 2, y + tall * 0.9, w * 0.36, 7, 0, 0, 7)
    g.fill()
    g.save()
    g.translate(x + w / 2, y + tall * 0.89)
    g.scale(size, size)
    g.translate(-66, 0)
    drawRacer(g, r.racer, h, phase, false)
    g.restore()
  }
  const brass = ['#e8c46a', '#8a6420', '#4a300c', '#b08a3a']
  const board = (x: number, y: number, w: number, tall: number): void => {
    box(x, y, w, tall, 0, '#08140c')
    PAYS.slice(0, 5).forEach(([pair, pays], i) => {
      const cy = y + tall / 5 * (i + 0.5)
      pair.split('-').forEach((n, j) => {
        box(x + 20 + j * 32, cy - 13, 27, 27, 5, CLOTH[n]![0])
        text(n, x + 33.5 + j * 32, cy + 1.5, '17px Bungee', CLOTH[n]![1])
      })
      text(String(pays), x + w - 46, cy + 1, '700 25px Orbitron', '#ffb84a')
    })
  }
  cabinet(118, 318, 208, 240, 'NEON MILE', ['#ff8ad0', '#8a1c7a', '#3a0a4a', '#c04aa0'], racer('neon', 3, 0.12, 1.18, 60))
  cabinet(1082, 318, 208, 240, 'THE ODDS', brass, board)
  cabinet(340, 298, 236, 278, 'PYRAMID', ['#ffd97a', '#a8741e', '#5a360a', '#d8a040'], racer('pyramid', 1, 0.4, 1.36, 60))
  cabinet(860, 298, 236, 278, 'CROSSTOWN', ['#ffe25a', '#a88a10', '#3a3208', '#d8b820'], racer('crosstown', 4, 0, 1.36, 60))
  cabinet(600, 250, 296, 344, 'THE BACK LOUNGE', brass, racer('lounge', 5, 0.08, 1.78, 0))

  // the sign
  g.shadowColor = '#ff8a3a'
  g.shadowBlur = 40
  box(170, 22, 860, 204, 34, '#1c0a10')
  g.shadowBlur = 0
  box(180, 32, 840, 184, 26, down(32, 216, '#b32038', '#6a0f22'))
  g.save()
  g.globalAlpha = 0.5 // paint that has been touched up once too often
  let s = 3
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 70; i++) {
    g.fillStyle = r() < 0.5 ? '#3a0510' : '#d8505a'
    g.fillRect(186 + r() * 826, 38 + r() * 170, 2 + r() * 16, 1 + r() * 2)
  }
  g.restore()
  const n = 40
  for (let i = 0; i < n; i++) for (const y of [27, 221]) bulb(196 + i * 808 / (n - 1), y, [4, 5, 17, 29].includes((i + (y > 99 ? 8 : 0)) % n))
  for (let i = 0; i < 8; i++) for (const x of [175, 1025]) bulb(x, 48 + i * 22, i === (x > 500 ? 2 : 6))
  g.font = '99px Shrikhand'
  text('Two-Bit Downs', 603, 108, '99px Shrikhand', '#3a0510')
  text('Two-Bit Downs', 600, 101, '99px Shrikhand', down(50, 150, '#fff3c0', '#f0b23c', '#d8842a'))
  text('THE LITTLE HORSES. ALL THE MATH THE CASINO HIDES.', 600, 187, '23px Bungee', '#fff')
  text('METAINCOGNITA  ·  PLAY MONEY ONLY', 600, 613, '17px Bungee', '#ffe08a')
  // an old photograph of an old room
  const v = g.createRadialGradient(600, 315, 330, 600, 315, 720)
  v.addColorStop(0, 'transparent')
  v.addColorStop(1, '#1a0804b0')
  g.fillStyle = v
  g.fillRect(0, 0, 1200, 630)
  g.fillStyle = '#ffb05a12'
  g.fillRect(0, 0, 1200, 630)
}
