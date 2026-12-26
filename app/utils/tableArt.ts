// The table itself: a race course under glass, seen from a stool. The ground is drawn on a
// tilt; the racers stand on it as flat tin cut-outs, turning with the track.
//
// It is told how far along each racer is, and nothing about who is going to win.
import type { Horse } from '~/engine/board'
import { HORSES } from '~/engine/board'
import { drawRacer } from './racerArt'
import type { Room } from './rooms'
import { SILKS } from './rooms'
import { drawAir, drawInfield, drawPlants, drawRoom } from './roomArt'

export const TABLE_W = 1000
export const TABLE_H = 560
const CX = 500
const CY = 336
const TILT = 0.5
/** half a straight, the inside lane and the space between lanes */
const HALF = 200
const INSIDE = 132
const LANE = 23
const MID = INSIDE + LANE * 2
const LINE_X = 110
const RAIL = 40

/** A spot on the table, on the screen. `z` runs toward you. */
export function project(x: number, z: number): { x: number, y: number, k: number } {
  const k = 1 + z * 0.00085
  return { x: CX + x * k, y: CY + z * TILT * k, k }
}
const STRAIGHT = 2 * HALF
const TURN = Math.PI * MID
export const ROUND = 2 * STRAIGHT + 2 * TURN

/** Where a lane is after so many laps from the line, and which way it runs. */
export function onTrack(lane: number, laps: number): { x: number, z: number, tx: number, tz: number } {
  const r = INSIDE + LANE * lane
  let d = (((laps * ROUND + HALF + LINE_X) % ROUND) + ROUND) % ROUND
  if (d < STRAIGHT) return { x: d - HALF, z: r, tx: 1, tz: 0 }
  d -= STRAIGHT
  if (d < TURN) return bend(HALF, r, Math.PI / 2 - d / TURN * Math.PI)
  d -= TURN
  if (d < STRAIGHT) return { x: HALF - d, z: -r, tx: -1, tz: 0 }
  return bend(-HALF, r, -Math.PI / 2 - (d - STRAIGHT) / TURN * Math.PI)
}
function bend(cx: number, r: number, a: number) {
  return { x: cx + r * Math.cos(a), z: r * Math.sin(a), tx: Math.sin(a), tz: -Math.cos(a) }
}

/** The outline of everything within `r` of the spine of the course. */
export function oval(r: number, lift = 0): Path2D {
  const p = new Path2D()
  for (let i = 0; i <= 96; i++) {
    const a = i / 96 * 2 * Math.PI
    const s = project((Math.cos(a) >= 0 ? HALF : -HALF) + r * Math.cos(a), r * Math.sin(a))
    if (i === 0) p.moveTo(s.x, s.y - lift)
    else p.lineTo(s.x, s.y - lift)
  }
  p.closePath()
  return p
}

const DIRT: Record<string, [string, string]> = {
  lounge: ['#a5744a', '#7c5230'], neon: ['#4b1d86', '#2c0c5c'], pyramid: ['#e0b56c', '#b98740'], crosstown: ['#4a4d57', '#2e3038']
}

const still = new Map<string, HTMLCanvasElement>()
/** Everything that doesn't move, painted once for each room and size. */
function backdrop(room: Room, scale: number): HTMLCanvasElement {
  const key = `${room.id}@${scale.toFixed(3)}`
  let c = still.get(key)
  if (c !== undefined) return c
  if (still.size > 5) still.clear() // resizing a window makes many
  c = document.createElement('canvas')
  c.width = Math.ceil(TABLE_W * scale)
  c.height = Math.ceil(TABLE_H * scale)
  const g = c.getContext('2d')
  if (g === null) return c
  g.scale(scale, scale)
  drawRoom(g, room)

  const out = INSIDE + LANE * 4 + 20
  // the cabinet: wood below, a brass rail, a padded edge
  g.save()
  g.translate(0, 34)
  g.fillStyle = '#000000aa'
  g.shadowColor = '#000'
  g.shadowBlur = 40
  g.fill(oval(out + RAIL))
  g.restore()
  for (let i = 30; i >= 0; i -= 2) {
    g.save()
    g.translate(0, i)
    g.fillStyle = i > 24 ? '#1c0d06' : `rgb(${92 - i}, ${50 - i * 0.7}, ${24 - i * 0.4})`
    g.fill(oval(out + RAIL))
    g.restore()
  }
  const pad = g.createLinearGradient(0, 190, 0, 540)
  const [soft, dark] = room.id === 'lounge' ? ['#7a2432', '#431019'] : room.id === 'neon' ? ['#7a1c9c', '#350a55'] : room.id === 'pyramid' ? ['#1f6f78', '#0c3a44'] : ['#23263a', '#0e1020']
  pad.addColorStop(0, dark!)
  pad.addColorStop(0.6, soft!)
  pad.addColorStop(1, dark!)
  g.fillStyle = pad
  g.fill(oval(out + RAIL))
  g.lineWidth = 6
  g.strokeStyle = room.id === 'lounge' ? '#8f6a26' : room.trim
  g.stroke(oval(out + 8))
  g.lineWidth = 1.5
  g.strokeStyle = '#fff2c0aa'
  g.stroke(oval(out + 9.5))
  if (room.id === 'lounge') wear(g, out)

  const dirt = g.createLinearGradient(0, 210, 0, 510)
  dirt.addColorStop(0, DIRT[room.id]![1])
  dirt.addColorStop(1, DIRT[room.id]![0])
  g.fillStyle = dirt
  g.fill(oval(out))
  // the slots the racers run in
  for (let lane = 0; lane < 5; lane++) {
    g.lineWidth = 3.4
    g.strokeStyle = '#00000085'
    g.stroke(oval(INSIDE + LANE * lane))
    g.lineWidth = 1
    g.strokeStyle = room.id === 'neon' ? '#5cf0ff99' : '#ffffff38'
    g.stroke(oval(INSIDE + LANE * lane + 2))
  }
  // the line
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 2; j++) {
      const z0 = INSIDE - 15 + i * 11
      const [a, b, d, e] = [project(LINE_X + j * 8, z0), project(LINE_X + j * 8 + 8, z0), project(LINE_X + j * 8 + 8, z0 + 11), project(LINE_X + j * 8, z0 + 11)]
      g.fillStyle = (i + j) % 2 ? '#111' : '#f5f0e2'
      g.beginPath()
      for (const s of [a, b, d, e]) g.lineTo(s.x, s.y)
      g.fill()
    }
  }
  g.fillStyle = '#e9e2cf'
  g.fill(oval(INSIDE - 15, 5))
  g.save()
  g.clip(oval(INSIDE - 19, 5))
  drawInfield(g, room)
  g.restore()
  drawPlants(g, room)
  still.set(key, c)
  return c
}

/** Thirty years of elbows. */
function wear(g: CanvasRenderingContext2D, out: number): void {
  let seed = 9
  const r = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 26; i++) {
    const a = r() * 2 * Math.PI
    const s = project((Math.cos(a) >= 0 ? HALF : -HALF) + (out + 24) * Math.cos(a), (out + 24) * Math.sin(a))
    g.strokeStyle = `rgba(255, 220, 190, ${0.05 + r() * 0.13})`
    g.lineWidth = 0.8 + r()
    g.beginPath()
    g.moveTo(s.x, s.y)
    g.lineTo(s.x + (r() - 0.5) * 34, s.y + (r() - 0.5) * 9)
    g.stroke()
  }
  for (const [x, z] of [[-120, out + 25], [262, out + 6], [-330, 160]] as const) { // cigarette burns
    const s = project(x, z)
    g.fillStyle = '#1a0a06'
    g.beginPath()
    g.ellipse(s.x, s.y, 9, 2.6, 0.3, 0, 7)
    g.fill()
    g.fillStyle = '#c89a6a55'
    g.beginPath()
    g.ellipse(s.x - 2, s.y - 1, 12, 4, 0.3, 0, 7)
    g.fill()
  }
}

export interface TableView {
  room: Room
  /** laps run by each racer, 1 to 5 */
  laps: readonly number[]
  /** seconds, for lights and strides */
  clock: number
  running: boolean
  /** the racers in the winning pair, once the race is over */
  won: readonly Horse[]
  /** the racers you have money on */
  mine: readonly Horse[]
  /** rain */
  wet: boolean
  /** no blinking and no moving lights */
  calm: boolean
}

/** Draws one frame, `scale` device pixels to one unit of the 1000 × 560 table. */
export function drawTable(ctx: CanvasRenderingContext2D, scale: number, v: TableView): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(backdrop(v.room, scale), 0, 0)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  bulbs(ctx, v)

  const field = HORSES.map(h => ({ h, laps: v.laps[h - 1]!, ...onTrack(h - 1, v.laps[h - 1]!) })).sort((a, b) => a.z - b.z)
  let post = false
  for (const r of field) {
    if (!post && r.z > INSIDE - 30) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      finishPost(ctx, v)
      post = true
    }
    racer(ctx, scale, v, r)
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  if (!post) finishPost(ctx, v)
  drawAir(ctx, v.room, v.clock, v.calm)
  if (v.wet) rain(ctx, v)
}

function rain(ctx: CanvasRenderingContext2D, v: TableView): void {
  ctx.fillStyle = '#10204a30'
  ctx.fillRect(0, 0, TABLE_W, TABLE_H)
  ctx.strokeStyle = '#cfe6ff66'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  for (let i = 0; i < 90; i++) {
    const fall = v.calm ? 0 : v.clock * (520 + i % 7 * 40)
    const y = (i * 97 + fall) % (TABLE_H + 40) - 20
    const x = (i * 173.3) % (TABLE_W + 60) - y * 0.12
    ctx.moveTo(x, y)
    ctx.lineTo(x - 2.6, y + 20)
  }
  ctx.stroke()
}

const SIZE = 0.72
function racer(ctx: CanvasRenderingContext2D, scale: number, v: TableView, r: { h: Horse, laps: number, x: number, z: number, tx: number, tz: number }): void {
  const s = project(r.x, r.z)
  const flip = r.tx < 0
  const k = s.k * SIZE
  // edge-on, tin all but vanishes; keep a sliver of it in view through the bends
  const wide = (flip ? -1 : 1) * Math.max(Math.abs(r.tx), 0.3)
  const stride = r.laps * 26 + r.h * 0.37
  const bounce = v.running && v.room.racer !== 'taxi' ? Math.abs(Math.sin(Math.round(stride * 8) / 8 * Math.PI)) * 5 : v.running ? Math.sin(stride * 9) * 0.9 : 0
  const winner = v.won.includes(r.h)

  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.fillStyle = '#00000066'
  ctx.beginPath()
  ctx.ellipse(s.x, s.y + 1, 44 * k * Math.abs(wide) + 6, 6 * s.k + 8 * Math.abs(r.tz), 0, 0, 7)
  ctx.fill()
  if (v.mine.includes(r.h)) { // yours: a gold spot underfoot and an arrow overhead
    ctx.fillStyle = '#ffe27a59'
    ctx.strokeStyle = '#ffe27a'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(s.x, s.y + 1, 50 * s.k * SIZE + 8, 13, 0, 0, 7)
    ctx.fill()
    ctx.stroke()
    const y = s.y - 104 * k - (v.calm ? 0 : Math.abs(Math.sin(v.clock * 4)) * 4)
    ctx.fillStyle = '#ffe27a'
    ctx.strokeStyle = '#2a1408'
    ctx.beginPath()
    ctx.moveTo(s.x - 9, y - 12)
    ctx.lineTo(s.x + 9, y - 12)
    ctx.lineTo(s.x, y)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
  }
  if (winner) {
    ctx.strokeStyle = SILKS[r.h].cloth
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(s.x, s.y + 1, 58, 17, 0, 0, 7)
    ctx.stroke()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  if (v.running && v.laps[r.h - 1]! > 0.02) dust(ctx, v, r, s)
  // the tin has a thickness, seen more as it turns
  const lean = r.tz * TILT * 0.35
  const edge = 3 + 7 * (1 - Math.abs(r.tx))
  for (const back of [edge, 0]) {
    ctx.setTransform(scale * wide * k, scale * lean * k, 0, scale * k, scale * (s.x - back), scale * (s.y - bounce * k))
    ctx.translate(-64, 0)
    if (back > 0) {
      ctx.globalAlpha = 0.55
      ctx.filter = 'brightness(0.25)'
    }
    drawRacer(ctx, v.room.racer, r.h, v.running ? stride : 0.12, flip)
    ctx.globalAlpha = 1
    ctx.filter = 'none'
  }
}

function dust(ctx: CanvasRenderingContext2D, v: TableView, r: { h: Horse, tx: number }, s: { x: number, y: number, k: number }): void {
  const neon = v.room.id === 'neon'
  for (let i = 0; i < 5; i++) {
    const age = (v.clock * 2.6 + i / 5 + r.h * 0.13) % 1
    ctx.fillStyle = neon ? `hsla(${190 + r.h * 40}, 100%, 70%, ${0.5 * (1 - age)})` : v.room.racer === 'taxi' ? `rgba(210, 215, 225, ${0.28 * (1 - age)})` : `rgba(225, 190, 140, ${0.42 * (1 - age)})`
    ctx.beginPath()
    ctx.arc(s.x - r.tx * (34 + age * 42) * s.k, s.y - 2 - age * 13, (2 + age * 8) * s.k, 0, 7)
    ctx.fill()
  }
}

function finishPost(ctx: CanvasRenderingContext2D, v: TableView): void {
  const s = project(LINE_X + 8, INSIDE - 24)
  ctx.fillStyle = '#c9a24a'
  ctx.fillRect(s.x - 2.5, s.y - 88, 5, 88)
  ctx.fillStyle = v.won.length > 0 && !v.calm && Math.floor(v.clock * 5) % 2 ? '#fff6cf' : '#c3202f'
  ctx.beginPath()
  ctx.arc(s.x, s.y - 96, 14, 0, 7)
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#f0d58a'
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(s.x, s.y - 96, 5, 0, 7)
  ctx.fill()
}

/** Lights around the rail. In the lounge, some gave up years ago and one is thinking about it. */
function bulbs(ctx: CanvasRenderingContext2D, v: TableView): void {
  const r = INSIDE + LANE * 4 + 20 + 22
  const n = 64
  for (let i = 0; i < n; i++) {
    const d = i / n * (4 * HALF + 2 * Math.PI * r)
    const p = d < 2 * HALF
      ? [d - HALF, r]
      : d < 2 * HALF + Math.PI * r
        ? [HALF + r * Math.sin((d - 2 * HALF) / r), r * Math.cos((d - 2 * HALF) / r)]
        : d < 4 * HALF + Math.PI * r ? [HALF - (d - 2 * HALF - Math.PI * r), -r] : [-HALF - r * Math.sin((d - 4 * HALF - Math.PI * r) / r), -r * Math.cos((d - 4 * HALF - Math.PI * r) / r)]
    const s = project(p[0]!, p[1]!)
    const old = v.room.id === 'lounge'
    const dead = old && [3, 17, 18, 31, 44, 58].includes(i)
    const failing = old && i === 9 && !v.calm && Math.sin(v.clock * 31) + Math.sin(v.clock * 17) < 0.2
    const lit = !dead && !failing && (v.calm || (i + Math.floor(v.clock * (v.running ? 9 : 2.5))) % 3 !== 0)
    const hue = v.room.id === 'neon' ? `hsl(${(i * 34 + v.clock * (v.calm ? 0 : 60)) % 360}, 100%, 68%)` : v.room.id === 'pyramid' ? '#ffdf7a' : v.room.id === 'crosstown' ? (i % 2 ? '#ffd21f' : '#ffffff') : '#ffd98a'
    if (lit) {
      ctx.globalAlpha = 0.28
      ctx.fillStyle = hue
      ctx.beginPath()
      ctx.arc(s.x, s.y, 9 * s.k, 0, 7)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = lit ? hue : dead ? '#3a2b20' : '#8a6a3a'
    ctx.beginPath()
    ctx.arc(s.x, s.y, 3.6 * s.k, 0, 7)
    ctx.fill()
  }
}
