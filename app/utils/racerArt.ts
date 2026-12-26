// The racers: painted tin cut-outs, 130 wide, feet at y = 0 and up is negative.
import type { Horse } from '~/engine/board'
import type { Racer } from './rooms'
import { SILKS } from './rooms'

type Ctx = CanvasRenderingContext2D
type Pt = readonly [number, number]

const COATS: Record<Horse, [coat: string, shade: string, mane: string]> = {
  1: ['#8a4a22', '#5e2e12', '#2a1408'],
  2: ['#4a3327', '#2e1d15', '#120a07'],
  3: ['#c9c4bd', '#948d85', '#f4f1ec'],
  4: ['#b5702f', '#7e4817', '#f0d9a8'],
  5: ['#33302f', '#1b1918', '#0a0909']
}
const CAMELS: Record<Horse, [string, string, string]> = {
  1: ['#c98f4e', '#94622c', '#7a4a1e'], 2: ['#b07a40', '#7f5324', '#5e3a16'], 3: ['#dcb27a', '#a67d46', '#8a5f2c'],
  4: ['#a3683a', '#734320', '#522c12'], 5: ['#e6c796', '#b08f5a', '#93703c']
}

function path(ctx: Ctx, pts: readonly Pt[], close = false): void {
  ctx.beginPath()
  pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, -y) : ctx.lineTo(x, -y))
  if (close) ctx.closePath()
}
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]

// each leg stretched out, and gathered under the belly
const LEGS: readonly (readonly [Pt, Pt, Pt])[][] = [
  [[[36, 50], [18, 34], [2, 20]], [[36, 50], [46, 30], [58, 14]]],
  [[[88, 50], [110, 40], [128, 28]], [[88, 50], [98, 32], [84, 16]]],
  [[[42, 48], [26, 27], [10, 8]], [[42, 48], [54, 28], [70, 10]]],
  [[[82, 48], [103, 32], [120, 14]], [[82, 48], [88, 28], [72, 12]]]
]
function legs(ctx: Ctx, which: readonly number[], k: number, color: string, hoof: string, width: number): void {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const n of which) {
    const [out, under] = LEGS[n]!
    const [hip, knee, foot] = [0, 1, 2].map(i => mix(out![i]!, under![i]!, n % 2 === 0 ? k : 1 - k)) as [Pt, Pt, Pt]
    ctx.strokeStyle = color
    ctx.lineWidth = width
    path(ctx, [hip, knee])
    ctx.stroke()
    ctx.lineWidth = width * 0.62
    path(ctx, [knee, foot])
    ctx.stroke()
    ctx.strokeStyle = hoof
    ctx.lineWidth = width * 0.8
    path(ctx, [foot, mix(foot, [foot[0] + (foot[0] - knee[0]) * 0.25, foot[1] - 5], 1)])
    ctx.stroke()
  }
}

function jockey(ctx: Ctx, h: Horse, lift: number): void {
  const { cloth, ink } = SILKS[h]
  ctx.save()
  ctx.translate(0, -lift)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#fbf7ee' // breeches
  ctx.lineWidth = 8
  path(ctx, [[54, 72], [68, 62], [60, 50]])
  ctx.stroke()
  ctx.strokeStyle = '#1b1513' // boot
  ctx.lineWidth = 6.5
  path(ctx, [[61, 53], [58, 43], [65, 41]])
  ctx.stroke()
  ctx.strokeStyle = cloth
  ctx.lineWidth = 15
  path(ctx, [[56, 75], [73, 85]])
  ctx.stroke()
  ctx.lineWidth = 6
  path(ctx, [[74, 85], [82, 74], [92, 77]])
  ctx.stroke()
  ctx.strokeStyle = ink === '#ffffff' ? '#ffffffcc' : '#14110fcc' // sash
  ctx.lineWidth = 3
  path(ctx, [[60, 84], [68, 74]])
  ctx.stroke()
  ctx.fillStyle = '#e2ab82'
  ctx.beginPath()
  ctx.arc(85, -91, 6.5, 0, 7)
  ctx.fill()
  ctx.fillStyle = cloth
  ctx.beginPath()
  ctx.arc(84, -93.5, 7.6, Math.PI, 0)
  ctx.lineTo(98, -92)
  ctx.lineTo(77, -91)
  ctx.fill()
  ctx.strokeStyle = '#00000055'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
}

function horseBody(ctx: Ctx, coat: string, shade: string, mane: string): void {
  ctx.fillStyle = mane // tail
  ctx.beginPath()
  ctx.moveTo(26, -62)
  ctx.bezierCurveTo(8, -72, -4, -60, -14, -46)
  ctx.bezierCurveTo(-4, -52, 0, -48, -4, -40)
  ctx.bezierCurveTo(8, -46, 18, -52, 26, -52)
  ctx.fill()
  const body = new Path2D('M25-60C34-70 50-65 62-64C74-64 80-68 88-78C95-88 100-95 106-97L108-104L112-97C117-94 124-82 130-74C132-69 127-65 122-67C117-70 112-73 108-73C105-66 104-58 99-50C92-41 78-42 66-40C52-38 40-42 33-40C24-42 18-52 25-60Z')
  const g = ctx.createLinearGradient(0, -100, 0, -36)
  g.addColorStop(0, coat)
  g.addColorStop(0.6, coat)
  g.addColorStop(1, shade)
  ctx.fillStyle = g
  ctx.fill(body)
  ctx.strokeStyle = '#0000006b'
  ctx.lineWidth = 1.6
  ctx.stroke(body)
  ctx.fillStyle = mane
  ctx.beginPath()
  ctx.moveTo(108, -101)
  ctx.bezierCurveTo(94, -100, 86, -84, 76, -66)
  ctx.bezierCurveTo(88, -70, 96, -82, 106, -95)
  ctx.fill()
  ctx.fillStyle = '#120a07'
  ctx.beginPath()
  ctx.arc(116, -86, 1.9, 0, 7)
  ctx.arc(127, -72, 1.3, 0, 7)
  ctx.fill()
  ctx.strokeStyle = '#2a1408' // bridle and rein
  ctx.lineWidth = 1.8
  path(ctx, [[110, 95], [121, 70]])
  ctx.stroke()
  path(ctx, [[121, 73], [93, 77]])
  ctx.stroke()
}
function camelBody(ctx: Ctx, coat: string, shade: string, mane: string): void {
  ctx.strokeStyle = shade
  ctx.lineWidth = 3.5
  path(ctx, [[24, 60], [12, 52], [10, 38]])
  ctx.stroke()
  const body = new Path2D('M24-58C28-66 34-68 38-80C42-92 50-92 55-80C58-73 62-71 66-78C70-90 79-90 83-78C86-68 92-64 98-68C104-74 102-86 106-94C108-101 115-103 121-100L133-95C137-92 135-87 130-87L118-87C115-84 116-74 112-62C108-50 100-42 88-41C70-40 46-42 34-41C24-42 20-50 24-58Z')
  const g = ctx.createLinearGradient(0, -96, 0, -36)
  g.addColorStop(0, coat)
  g.addColorStop(1, shade)
  ctx.fillStyle = g
  ctx.fill(body)
  ctx.strokeStyle = '#0000006b'
  ctx.lineWidth = 1.6
  ctx.stroke(body)
  ctx.fillStyle = mane
  ctx.beginPath()
  ctx.ellipse(46, -87, 8, 4.5, 0, 0, 7)
  ctx.ellipse(75, -85, 8, 4.5, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#120a07'
  ctx.beginPath()
  ctx.arc(118, -95, 2, 0, 7)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(108, -101, 3, 5, -0.5, 0, 7)
  ctx.fill()
}

function cloth(ctx: Ctx, h: Horse, flip: boolean, x: number, y: number, w: number, tall: number): void {
  const { cloth, ink } = SILKS[h]
  ctx.fillStyle = cloth
  ctx.strokeStyle = '#000000aa'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(x, -y - tall, w, tall, 3)
  ctx.fill()
  ctx.stroke()
  number(ctx, h, flip, x + w / 2, y + tall / 2, tall * 0.95, ink)
}
function number(ctx: Ctx, h: Horse, flip: boolean, x: number, y: number, size: number, ink: string): void {
  ctx.save()
  ctx.translate(x, -y)
  if (flip) ctx.scale(-1, 1) // the paint is on both sides of the tin
  ctx.fillStyle = ink
  ctx.font = `${size}px Bungee, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(h), 0, size * 0.06)
  ctx.restore()
}

function taxi(ctx: Ctx, h: Horse, flip: boolean, phase: number): void {
  const { cloth, ink } = SILKS[h]
  const body = new Path2D('M2-20C1-32 6-38 16-40L30-42L44-62C47-66 51-67 56-67L84-67C90-67 94-65 97-61L108-43L122-39C130-36 132-30 131-20L128-14L4-14Z')
  const g = ctx.createLinearGradient(0, -68, 0, -10)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.12, cloth)
  g.addColorStop(0.75, cloth)
  g.addColorStop(1, '#00000088')
  ctx.fillStyle = cloth
  ctx.fill(body)
  ctx.fillStyle = g
  ctx.fill(body)
  ctx.strokeStyle = '#000000aa'
  ctx.lineWidth = 2
  ctx.stroke(body)
  ctx.fillStyle = '#9fd4ee'
  ctx.fill(new Path2D('M37-43L48-59C50-61 52-62 55-62L68-62L68-43Z M73-43L73-62L84-62C88-62 91-61 93-58L102-43Z'))
  ctx.fillStyle = '#ffffff88'
  ctx.fill(new Path2D('M44-43L56-62L62-62L50-43Z'))
  for (let i = 0; i < 24; i++) { // checkers
    ctx.fillStyle = (i + Math.floor(i / 12)) % 2 ? '#14110f' : '#f7f3e8'
    ctx.fillRect(14 + (i % 12) * 8.6, -37 + Math.floor(i / 12) * 4, 8.6, 4)
  }
  ctx.fillStyle = '#fff6cf'
  ctx.beginPath()
  ctx.ellipse(127, -31, 4, 5, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#ff5340'
  ctx.fillRect(2, -36, 4, 9)
  ctx.fillStyle = '#d7d2c6'
  ctx.fillRect(-1, -20, 134, 5)
  for (const x of [30, 104]) {
    ctx.save()
    ctx.translate(x, -12)
    ctx.fillStyle = '#17130f'
    ctx.beginPath()
    ctx.arc(0, 0, 12.5, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#d7d2c6'
    ctx.beginPath()
    ctx.arc(0, 0, 6.5, 0, 7)
    ctx.fill()
    ctx.rotate(phase * 6)
    ctx.fillStyle = '#57514a'
    ctx.fillRect(-6, -1.2, 12, 2.4)
    ctx.fillRect(-1.2, -6, 2.4, 12)
    ctx.restore()
  }
  ctx.fillStyle = '#fff3b0' // the roof light carries the number
  ctx.strokeStyle = '#14110f'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(52, -92, 36, 25, 5)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = cloth
  ctx.beginPath()
  ctx.roundRect(55, -89, 30, 19, 3)
  ctx.fill()
  number(ctx, h, flip, 70, 79.5, 20, ink)
}

/** `phase` counts strides, `flip` says it is running to the left (so its number can be put right). */
export function drawRacer(ctx: Ctx, racer: Racer, h: Horse, phase: number, flip: boolean): void {
  if (racer === 'taxi') {
    taxi(ctx, h, flip, phase)
    return
  }
  // clockwork: eight positions to a stride, not a smooth glide
  const k = 0.5 - 0.5 * Math.cos(Math.round(phase * 8) / 8 * 2 * Math.PI)
  const [coat, shade, mane] = (racer === 'horse' ? COATS : CAMELS)[h]
  const hoof = racer === 'horse' ? '#1b120c' : '#6b4a28'
  legs(ctx, [0, 1], k, shade, hoof, 11)
  if (racer === 'horse') horseBody(ctx, coat, shade, mane)
  else camelBody(ctx, coat, shade, mane)
  legs(ctx, [2, 3], k, coat, hoof, 12)
  cloth(ctx, h, flip, 42, 40, 25, 24)
  jockey(ctx, h, racer === 'camel' ? 6 + k * 2 : k * 2.5)
}
