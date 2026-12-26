// The rooms behind the table, the scenery on the infield, and what hangs in the air.
import type { Room } from './rooms'

type Ctx = CanvasRenderingContext2D
const [W, H] = [1000, 560]

/** The same "random" every time, so a room doesn't rearrange itself. */
function dice(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
function fade(g: Ctx, y0: number, y1: number, ...stops: string[]): CanvasGradient {
  const f = g.createLinearGradient(0, y0, 0, y1)
  stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c))
  return f
}
function rect(g: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0): void {
  g.fillStyle = fill
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
function glow(g: Ctx, x: number, y: number, r: number, color: string): void {
  const f = g.createRadialGradient(x, y, 0, x, y, r)
  f.addColorStop(0, color)
  f.addColorStop(1, 'transparent')
  g.fillStyle = f
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
function sign(g: Ctx, text: string, x: number, y: number, size: number, color: string, off = ''): void {
  g.save()
  g.font = `${size}px Bungee, sans-serif`
  g.textBaseline = 'middle'
  const wide = g.measureText(text).width
  let at = x - wide / 2
  for (const [i, ch] of [...text].entries()) {
    const dead = off.includes(String.fromCharCode(97 + i))
    g.shadowColor = dead ? 'transparent' : color
    g.shadowBlur = dead ? 0 : size * 0.7
    g.fillStyle = dead ? '#5a4650' : '#fff'
    g.fillText(ch, at, y)
    g.shadowBlur = 0
    g.lineWidth = size * 0.06
    g.strokeStyle = dead ? '#3a2b33' : color
    g.strokeText(ch, at, y)
    at += g.measureText(ch).width
  }
  g.restore()
}

export function drawRoom(g: Ctx, room: Room): void {
  g.save()
  if (room.id === 'neon') neon(g)
  else if (room.id === 'pyramid') pyramid(g)
  else if (room.id === 'crosstown') crosstown(g)
  else lounge(g)
  g.restore()
}

// ── 1994 ────────────────────────────────────────────────────────────────────
/** Casino carpet: no two shapes agree and none of them shows a stain. */
export function carpet(g: Ctx, x: number, y: number, w: number, h: number): void {
  const r = dice(1994)
  rect(g, x, y, w, h, '#1d1038')
  const colors = ['#e0357f', '#1fb7a8', '#f0a32a', '#6a3fd0', '#d8402a', '#3a8be0']
  for (let i = 0; i < w * h / 620; i++) {
    g.save()
    g.translate(x + r() * w, y + r() * h)
    g.scale(1, 0.55)
    g.rotate(r() * 7)
    g.fillStyle = g.strokeStyle = colors[Math.floor(r() * colors.length)]!
    g.lineWidth = 3
    g.beginPath()
    const kind = Math.floor(r() * 5)
    if (kind === 0) g.arc(0, 0, 8 + r() * 7, 0, 4.2)
    if (kind === 1) for (let k = 0; k < 7; k++) g.lineTo(k * 6 - 18, k % 2 ? 6 : -6)
    if (kind === 2) for (const [a, b] of [[0, -11], [10, 8], [-10, 8], [0, -11]]) g.lineTo(a!, b!)
    if (kind === 3) g.ellipse(0, 0, 12, 4, 0, 0, 7)
    if (kind === 4) g.bezierCurveTo(-18, -14, -4, 18, 18, 2)
    if (kind === 3 || (kind === 2 && r() < 0.5)) g.fill()
    else g.stroke()
    g.restore()
  }
}
function lounge(g: Ctx): void {
  rect(g, 0, 0, W, 250, fade(g, 0, 250, '#3a1420', '#6b2430', '#4a1622'))
  for (let x = 0; x < W; x += 50) { // striped wallpaper, one strip coming away
    rect(g, x, 26, 25, 170, '#7d2c3a55')
    g.fillStyle = '#d8a24a55'
    for (let y = 44; y < 190; y += 30) g.fillRect(x + 11, y, 3, 9)
  }
  g.fillStyle = '#c9a27a'
  g.beginPath()
  g.moveTo(885, 26)
  g.quadraticCurveTo(872, 62, 903, 88)
  g.quadraticCurveTo(912, 60, 910, 26)
  g.fill()
  for (let x = 0; x < W; x += 100) { // drop ceiling, with a leak nobody has called about
    rect(g, x + 1, 0, 98, 24, x === 700 ? '#a58a5c' : '#b9ad95')
    rect(g, x + 1, 22, 98, 3, '#6f6553')
  }
  const stain = g.createRadialGradient(752, 10, 4, 752, 10, 42)
  stain.addColorStop(0, '#5e4118')
  stain.addColorStop(0.7, '#7a5a28aa')
  stain.addColorStop(1, 'transparent')
  g.fillStyle = stain
  g.fillRect(700, 0, 100, 23)
  rect(g, 200, 4, 96, 15, '#fff8dc') // a strip light, and its dead twin
  glow(g, 248, 20, 130, '#fff3c044')
  rect(g, 500, 4, 96, 15, '#8d866f')
  // a bank of slots along the wall
  for (let i = 0; i < 11; i++) {
    const x = 6 + i * 92
    if (i > 2 && i < 8) continue
    const off = i === 9
    rect(g, x, 82, 78, 132, fade(g, 82, 214, '#c7a14e', '#7b5a22', '#3b260d'), 9)
    rect(g, x + 6, 88, 66, 26, off ? '#2b2522' : fade(g, 88, 114, ['#ff6a4a', '#ffbe3a', '#46c8d8'][i % 3]!, '#7a1a3a'), 4)
    rect(g, x + 8, 122, 62, 36, off ? '#1a1716' : '#f2ead2', 3)
    if (!off) {
      g.font = '20px Bungee, sans-serif'
      g.textAlign = 'center'
      for (let k = 0; k < 3; k++) {
        g.fillStyle = ['#c3202f', '#1d6a3a', '#24409a'][(i + k) % 3]!
        g.fillText(['7', '$', '7', '*'][(i * 2 + k) % 4]!, x + 19 + k * 20, 148)
        rect(g, x + 28 + k * 20, 122, 1.4, 36, '#0005')
      }
      glow(g, x + 39, 104, 60, '#ffcf6a33')
    } else {
      g.save()
      g.translate(x + 39, 142)
      g.rotate(-0.12)
      rect(g, -33, -13, 66, 26, '#efe6c8', 2)
      g.fillStyle = '#7a1020'
      g.font = '10px Bungee, sans-serif'
      g.textAlign = 'center'
      g.fillText('OUT OF', 0, -1)
      g.fillText('ORDER', 0, 9)
      g.restore()
    }
    rect(g, x + 14, 168, 50, 8, '#2a1a0a', 3)
    rect(g, x + 10, 190, 58, 14, '#8c8a86', 6)
  }
  // the sign: bulbs around a painted board
  rect(g, 292, 38, 416, 118, '#1c0a10', 16)
  rect(g, 299, 45, 402, 104, fade(g, 45, 149, '#a81f33', '#6a0f22'), 12)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '46px Shrikhand, serif'
  g.fillStyle = '#3a0510'
  g.fillText('Two-Bit Downs', 503, 87)
  g.fillStyle = fade(g, 60, 110, '#fff0b8', '#f0b23c')
  g.fillText('Two-Bit Downs', 500, 83)
  g.font = '15px Bungee, sans-serif'
  g.fillStyle = '#ffe8c0'
  g.fillText('PICK TWO · 25¢ A PAIR', 500, 126)
  for (let i = 0; i < 52; i++) {
    const p = i < 20 ? [306 + i * 20.4, 41.5] : i < 26 ? [704, 52 + (i - 20) * 18] : i < 46 ? [694 - (i - 26) * 20.4, 152.5] : [296, 142 - (i - 46) * 18]
    const dead = [4, 5, 13, 24, 33, 40, 41].includes(i)
    if (!dead) glow(g, p[0]!, p[1]!, 11, '#ffd98a88')
    g.fillStyle = dead ? '#4a3a2a' : '#fff0c0'
    g.beginPath()
    g.arc(p[0]!, p[1]!, 3.4, 0, 7)
    g.fill()
  }
  rect(g, 0, 204, W, 9, fade(g, 204, 213, '#8f6a26', '#f0d58a', '#7a561a'))
  carpet(g, 0, 213, W, H - 213)
  g.fillStyle = fade(g, 213, H, '#1a0a1499', '#1a0a1400', '#1a0a1440')
  g.fillRect(0, 213, W, H - 213)
}

// ── Neon ────────────────────────────────────────────────────────────────────
function neon(g: Ctx): void {
  rect(g, 0, 0, W, H, fade(g, 0, 330, '#150338', '#5a0f8c', '#ff3f9e', '#ff9a4a'))
  const r = dice(77)
  g.fillStyle = '#fff'
  for (let i = 0; i < 70; i++) g.fillRect(r() * W, r() * 90, 1.6, 1.6)
  for (const [x, y, s, c] of [[150, 20, 300, '#29e0ff33'], [820, 40, 320, '#ffd23f2e'], [500, 90, 380, '#ff4fb855']] as const) glow(g, x, y, s, c)
  for (let i = 0; i < 17; i++) { // towers
    const [x, h, w] = [i * 62 - 14, 80 + r() * 105, 44 + r() * 20]
    rect(g, x, 232 - h, w, h + 30, i % 2 ? '#24084f' : '#340c66', i % 3 ? 3 : 22)
    for (let wy = 240 - h; wy < 226; wy += 9) for (let wx = x + 6; wx < x + w - 6; wx += 8) if (r() < 0.62) rect(g, wx, wy, 4, 5, ['#ffd86a', '#8af0ff', '#ff9ad8'][Math.floor(r() * 3)]!)
    g.strokeStyle = ['#29e0ff', '#ff4fb8', '#ffd23f', '#8dff6a'][i % 4]!
    g.shadowColor = g.strokeStyle
    g.shadowBlur = 14
    g.lineWidth = 2.5
    g.strokeRect(x + 1, 233 - h, w - 2, h + 28)
    g.shadowBlur = 0
  }
  rect(g, 268, 26, 464, 96, '#12042e', 48)
  for (const [inset, c] of [[0, '#ff4fb8'], [8, '#29e0ff']] as const) {
    g.strokeStyle = g.shadowColor = c
    g.shadowBlur = 24
    g.lineWidth = 4
    g.beginPath()
    g.roundRect(268 + inset, 26 + inset, 464 - inset * 2, 96 - inset * 2, 48 - inset)
    g.stroke()
  }
  g.shadowBlur = 0
  sign(g, 'NEON MILE', 500, 76, 56, '#ff4fb8')
  for (const [x, s, c] of [[90, 1.15, '#8dff6a'], [905, 1.2, '#29e0ff'], [218, 0.8, '#29e0ff'], [778, 0.82, '#8dff6a']] as const) neonPalm(g, x, 236, s, c)
  rect(g, 0, 226, W, H - 226, fade(g, 226, H, '#3a0a6a', '#12042e'))
  g.strokeStyle = '#ff4fb866' // a floor of light
  g.lineWidth = 2
  for (let x = -1400; x <= 2400; x += 95) {
    g.beginPath()
    g.moveTo(500 + (x - 500) * 0.45, 226)
    g.lineTo(x, H)
    g.stroke()
  }
  for (let i = 0; i < 9; i++) {
    const y = 226 + (i / 8) ** 1.9 * 334
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
  }
}
function neonPalm(g: Ctx, x: number, y: number, s: number, c: string): void {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  g.lineCap = 'round'
  g.shadowBlur = 18
  g.lineWidth = 4
  g.strokeStyle = g.shadowColor = '#ff9a4a'
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(10, -50, 0, -104)
  g.stroke()
  g.strokeStyle = g.shadowColor = c
  for (const [a, b, d, e] of [[-24, -132, -50, -100], [-34, -116, -56, -78], [24, -132, 50, -100], [34, -116, 56, -78], [-6, -142, -18, -146], [8, -142, 24, -146]]) {
    g.beginPath()
    g.moveTo(0, -104)
    g.quadraticCurveTo(a!, b!, d!, e!)
    g.stroke()
  }
  g.restore()
}

// ── Pyramid ─────────────────────────────────────────────────────────────────
function pyramid(g: Ctx): void {
  rect(g, 0, 0, W, H, fade(g, 0, 240, '#0b0a2e', '#3a1a52', '#c2542a', '#ffb347'))
  const r = dice(31)
  g.fillStyle = '#fff6cf'
  for (let i = 0; i < 90; i++) g.fillRect(r() * W, r() * 120, 1.5, 1.5)
  g.fillStyle = '#7a3a1c'
  for (const [x, s] of [[170, 70], [860, 86]] as const) tri(g, x, 226, s * 1.5, s)
  g.fillStyle = fade(g, 0, 60, '#ffffff', '#cfe6ff66') // the beam
  g.beginPath()
  g.moveTo(497, 42)
  g.lineTo(484, 0)
  g.lineTo(516, 0)
  g.lineTo(503, 42)
  g.fill()
  glow(g, 500, 42, 150, '#dff0ffaa')
  g.fillStyle = fade(g, 40, 226, '#2a3550', '#0c1020')
  tri(g, 500, 228, 270, 188)
  g.save()
  g.beginPath()
  g.moveTo(230, 228)
  g.lineTo(500, 40)
  g.lineTo(770, 228)
  g.clip()
  g.strokeStyle = '#ffcf6a55'
  g.lineWidth = 1
  for (let y = 48; y < 228; y += 10) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
  }
  for (let x = -300; x < 1300; x += 15) {
    g.beginPath()
    g.moveTo(500, 40)
    g.lineTo(x, 228)
    g.stroke()
  }
  for (let i = 0; i < 150; i++) rect(g, 230 + r() * 540, 60 + Math.floor(r() * 17) * 10, 7, 6, '#ffd97a')
  g.restore()
  for (const x of [40, 118, 882, 960]) { // painted columns
    rect(g, x - 22, 60, 44, 170, fade(g, 60, 230, '#ffdf7a', '#c98a2a', '#7a4a12'), 3)
    for (let y = 78; y < 224; y += 24) rect(g, x - 22, y, 44, 9, ['#1f8f9a', '#c3322a', '#24409a'][(y / 6) % 3]!)
    g.fillStyle = '#1f8f9a'
    g.beginPath()
    g.moveTo(x - 32, 46)
    g.lineTo(x + 32, 46)
    g.lineTo(x + 22, 66)
    g.lineTo(x - 22, 66)
    g.fill()
    glow(g, x, 40, 44, '#ff9a3a88')
    g.fillStyle = '#ffcf4a'
    g.beginPath()
    g.moveTo(x - 9, 46)
    g.quadraticCurveTo(x - 12, 28, x, 14)
    g.quadraticCurveTo(x + 12, 28, x + 9, 46)
    g.fill()
  }
  rect(g, 330, 142, 340, 62, '#241003ee', 8)
  g.strokeStyle = '#ffc94a'
  g.lineWidth = 4
  g.strokeRect(336, 148, 328, 50)
  sign(g, 'PYRAMID STAKES', 500, 174, 31, '#ffb02a')
  rect(g, 0, 224, W, H, fade(g, 224, H, '#e0a24a', '#8a5218', '#4a260a'))
  g.strokeStyle = '#ffd98a44'
  g.lineWidth = 3
  for (let i = 0; i < 26; i++) {
    const y = 236 + i * 13
    g.beginPath()
    g.moveTo(-20, y)
    for (let x = 0; x <= W + 60; x += 60) g.quadraticCurveTo(x - 30, y - 7 + (i % 3) * 5, x, y)
    g.stroke()
  }
}
function tri(g: Ctx, x: number, y: number, half: number, h: number): void {
  g.beginPath()
  g.moveTo(x - half, y)
  g.lineTo(x, y - h)
  g.lineTo(x + half, y)
  g.fill()
}

// ── Crosstown ───────────────────────────────────────────────────────────────
function crosstown(g: Ctx): void {
  rect(g, 0, 0, W, H, fade(g, 0, 240, '#050a24', '#17307a', '#7a4aa0', '#ff8f5a'))
  const r = dice(212)
  glow(g, 130, 60, 60, '#fff6cf66')
  g.fillStyle = '#fff6df'
  g.beginPath()
  g.arc(130, 60, 24, 0, 7)
  g.fill()
  for (const [deep, base] of [['#13205a', 60], ['#0b1338', 30]] as const) {
    for (let x = -20; x < W;) {
      const [w, h] = [46 + r() * 42, base + 50 + r() * 100]
      rect(g, x, 230 - h, w, h, deep)
      if (r() < 0.4) rect(g, x + w * 0.3, 218 - h, w * 0.4, 14, deep)
      if (r() < 0.3) rect(g, x + w / 2 - 1.5, 190 - h, 3, 42, deep)
      for (let y = 238 - h; y < 224; y += 11) for (let wx = x + 5; wx < x + w - 7; wx += 10) if (r() < 0.5) rect(g, wx, y, 5, 6, r() < 0.8 ? '#ffd97a' : '#bfe6ff')
      x += w + 2
    }
  }
  // billboards
  rect(g, 306, 28, 388, 92, '#0a0a12', 6)
  for (let i = 0; i < 2; i++) for (let k = 0; k < 38; k++) rect(g, 306 + k * 10.2, i ? 110 : 28, 10.2, 10, k % 2 ? '#ffd21f' : '#14110f')
  sign(g, 'CROSSTOWN CABS', 500, 72, 36, '#ffd21f')
  for (const [x, y, w, h, c, t] of [[214, 116, 84, 100, '#e0357f', 'EAT'], [720, 108, 92, 108, '#1fb7a8', 'OPEN'], [838, 80, 70, 132, '#d8402a', 'HOT']] as const) {
    rect(g, x, y, w, h, '#0a0a12', 6)
    rect(g, x + 5, y + 5, w - 10, h - 10, c, 4)
    sign(g, t, x + w / 2, y + h / 2, 24, '#ffd21f')
  }
  rect(g, 0, 226, W, H, fade(g, 226, H, '#3a3d4a', '#1a1c26'))
  g.fillStyle = '#e9e2cf' // crosswalk
  for (let i = 0; i < 9; i++) {
    g.beginPath()
    g.moveTo(20 + i * 16, 540)
    g.lineTo(32 + i * 16, 540)
    g.lineTo(80 + i * 14, 470)
    g.lineTo(72 + i * 14, 470)
    g.fill()
  }
  for (const [x, y] of [[905, 505], [60, 300]] as const) {
    g.fillStyle = '#0c0d14'
    g.beginPath()
    g.ellipse(x, y, 32, 11, 0, 0, 7)
    g.fill()
    g.strokeStyle = '#5a5d6a'
    g.lineWidth = 2
    g.stroke()
  }
}

// ── Inside the track ────────────────────────────────────────────────────────
export function drawInfield(g: Ctx, room: Room): void {
  const r = dice(5)
  const ground = { lounge: ['#2f6b3a', '#1d4a28'], neon: ['#15044a', '#2a0a6a'], pyramid: ['#d8a24f', '#c08a3a'], crosstown: ['#2f6b3a', '#24512c'] }[room.id]!
  rect(g, 0, 200, W, 300, fade(g, 250, 410, ground[1]!, ground[0]!))
  if (room.id === 'neon') {
    g.strokeStyle = '#29e0ff66'
    for (let i = 0; i < 30; i++) {
      g.beginPath()
      g.moveTo(150 + i * 25, 250)
      g.lineTo(-100 + i * 42, 420)
      g.moveTo(100, 262 + i * 7)
      g.lineTo(900, 262 + i * 7)
      g.stroke()
    }
  } else for (let i = 0; i < 900; i++) rect(g, 190 + r() * 620, 262 + r() * 150, 2, 2.5, r() < 0.5 ? '#ffffff14' : '#00000022')
  if (room.id === 'lounge') { // bald patches in the plastic grass
    for (const [x, y] of [[330, 372], [612, 300], [690, 382]] as const) {
      g.fillStyle = '#8a7a4a88'
      g.beginPath()
      g.ellipse(x, y, 30, 7, 0, 0, 7)
      g.fill()
    }
  }
  // the pond, and what stands in it
  g.fillStyle = room.id === 'neon' ? '#29e0ff' : room.id === 'lounge' ? '#5b8f96' : '#3aa6d0'
  g.beginPath()
  g.ellipse(500, 352, 104, 25, 0, 0, 7)
  g.fill()
  g.lineWidth = 5
  g.strokeStyle = room.id === 'neon' ? '#ff4fb8' : '#cfc6b0'
  g.stroke()
  g.strokeStyle = '#ffffff66'
  g.lineWidth = 1.5
  for (const [x, w] of [[460, 30], [520, 44], [485, 60]] as const) {
    g.beginPath()
    g.moveTo(x, 348 + w / 6)
    g.lineTo(x + w, 348 + w / 6)
    g.stroke()
  }
}
/** Drawn after the infield, so they can stand taller than it. */
export function drawPlants(g: Ctx, room: Room): void {
  const things: [number, number, string][] = room.id === 'pyramid'
    ? [[270, 318, 'palm'], [330, 372, 'palm'], [720, 300, 'palm'], [690, 376, 'palm']]
    : room.id === 'crosstown' ? [[266, 324, 'tree'], [330, 376, 'tree'], [735, 312, 'tree'], [700, 372, 'tree'], [380, 306, 'tree']] : [[262, 322, 'bush'], [318, 372, 'bush'], [372, 384, 'bush'], [736, 316, 'bush'], [708, 366, 'bush'], [640, 384, 'bush']]
  if (room.id !== 'neon') for (const [x, y, what] of things) plant(g, x, y, what)
}
function plant(g: Ctx, x: number, y: number, what: string): void {
  g.fillStyle = '#0003'
  g.beginPath()
  g.ellipse(x, y, 20, 5, 0, 0, 7)
  g.fill()
  if (what === 'bush') {
    for (const [dx, dy, s, c] of [[-9, -7, 11, '#2c7a3a'], [9, -7, 11, '#256b32'], [0, -13, 13, '#3a9048']] as const) {
      g.fillStyle = c
      g.beginPath()
      g.arc(x + dx, y + dy, s, 0, 7)
      g.fill()
    }
    g.fillStyle = '#ff8ab0'
    for (const [dx, dy] of [[-8, -10], [4, -17], [10, -8]] as const) g.fillRect(x + dx, y + dy, 3, 3)
    return
  }
  g.strokeStyle = '#6b431c'
  g.lineWidth = 5
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(x + 6, y - 20, x + 1, y - 40)
  g.stroke()
  if (what === 'tree') {
    g.fillStyle = '#3a9048'
    g.beginPath()
    g.arc(x, y - 46, 18, 0, 7)
    g.arc(x - 12, y - 36, 12, 0, 7)
    g.arc(x + 13, y - 36, 12, 0, 7)
    g.fill()
    return
  }
  g.strokeStyle = '#2f8a3a'
  g.lineWidth = 4
  g.lineCap = 'round'
  for (const [a, b, c, d] of [[-14, -56, -28, -36], [14, -56, 30, -36], [-18, -48, -26, -24], [18, -48, 28, -24], [0, -58, -6, -62]]) {
    g.beginPath()
    g.moveTo(x + 1, y - 40)
    g.quadraticCurveTo(x + a!, y + b!, x + c!, y + d!)
    g.stroke()
  }
}

// ── In the air: the fountain, smoke, and light on the glass ─────────────────
export function drawAir(ctx: Ctx, room: Room, clock: number, calm: boolean): void {
  const t = calm ? 0.4 : clock
  if (room.id !== 'crosstown') {
    for (let i = 0; i < 42; i++) { // the lounge fountain manages about half
      const age = (t * 0.9 + i / 42) % 1
      const side = ((i * 37) % 21 - 10) / 10
      const tall = room.id === 'lounge' ? 34 : 62
      ctx.fillStyle = room.id === 'neon' ? `hsla(${(i * 25 + t * 80) % 360}, 100%, 72%, ${1 - age})` : `rgba(230, 246, 255, ${0.85 * (1 - age)})`
      ctx.beginPath()
      ctx.arc(500 + side * age * 44, 344 - 4 * tall * age * (1 - age) - 2, 2.4, 0, 7)
      ctx.fill()
    }
  }
  if (room.id === 'neon' && !calm) {
    ctx.globalCompositeOperation = 'screen'
    for (const [x, c, s] of [[180, '#29e0ff', 0.5], [500, '#ff4fb8', 0.37], [820, '#ffd23f', 0.44]] as const) {
      const a = Math.sin(clock * s + x) * 0.5
      const f = ctx.createLinearGradient(x, 230, x + Math.sin(a) * 260, 0)
      f.addColorStop(0, `${c}55`)
      f.addColorStop(1, `${c}00`)
      ctx.fillStyle = f
      ctx.beginPath()
      ctx.moveTo(x - 4, 230)
      ctx.lineTo(x + Math.sin(a) * 300 - 36, 0)
      ctx.lineTo(x + Math.sin(a) * 300 + 36, 0)
      ctx.lineTo(x + 4, 230)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  if (room.id === 'lounge') {
    for (let i = 0; i < 3; i++) { // smoke
      const x = (i * 380 + t * 9) % 1300 - 150
      glow(ctx, x, 190 + Math.sin(t * 0.3 + i) * 14, 170, '#e8dcc01c')
    }
  }
  // glass: two streaks of reflected ceiling light
  ctx.fillStyle = room.id === 'lounge' ? '#fff6dc12' : '#ffffff0d'
  for (const [x, w] of [[250, 70], [345, 22], [640, 46]] as const) {
    ctx.beginPath()
    ctx.moveTo(x, 236)
    ctx.lineTo(x + w, 236)
    ctx.lineTo(x + w - 150, 505)
    ctx.lineTo(x - 150, 505)
    ctx.fill()
  }
}
