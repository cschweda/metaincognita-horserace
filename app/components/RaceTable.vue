<!-- The table. Runs the race the store has drawn, then says so. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Horse } from '~/engine/board'
import { HORSES } from '~/engine/board'
import { FORM_BETS } from '~/engine/form'
import type { Style } from '~/engine/form'
import type { Run } from '~/engine/race'
import { makeRun, standings } from '~/engine/race'
import { seededRng } from '~/engine/rng'
import { pairHorses, useTrackStore } from '~/stores/track'
import { useTrophyStore } from '~/stores/trophies'
import type { Call } from '~/utils/caller'
import { callRace, formCall, resultCall } from '~/utils/caller'
import { play } from '~/utils/casinoAudio'
import { roomById } from '~/utils/rooms'
import { drawTable, TABLE_H, TABLE_W } from '~/utils/tableArt'

const FULL_MS = 24_000
const QUICK_MS = 7_000
/** A one-lap race takes this much of that. */
const SPRINT = 0.62
/** The last of the race goes by slowly, close up. */
const SLOW_FROM = 0.93
const SLOW = 0.36
/** How far ahead of the field each kind likes to run, in laps, until the stretch. */
const LEAN: Record<Style, number> = { front: 0.04, steady: 0, closer: -0.04 }
const PHOTO_MS = 2_600
/** Everyone is over the line by here. */
const END = 1.09
/** Past the line they pull up, so the finish is still in view when the winners are lit. */
const PULL_UP = 0.075

const store = useTrackStore()
const pullUp = (l: number): number => l <= store.laps ? l : store.laps + PULL_UP * Math.tanh((l - store.laps) / PULL_UP)
const newRun = (): Run => makeRun(seededRng(store.seed), store.order!, store.laps, store.card === null ? undefined : store.field.map(r => LEAN[r.style]))
const trophies = useTrophyStore()
const emit = defineEmits<{ call: [text: string] }>()
const canvas = ref<HTMLCanvasElement | null>(null)
const photoEl = ref<HTMLCanvasElement | null>(null)
const showPhoto = ref(false)
/** laps run by whoever is in front, for the sign */
const leader = ref(0)
/** front to back, while they run */
const running = ref<Horse[]>([])
/** the slow, close-up finish */
const close = ref(false)
let looked = 0
const room = computed(() => roomById(store.room))

let ctx: CanvasRenderingContext2D | null = null
let [scale, frame, started, spoken, strides, snapped] = [1, 0, 0, 0, 0, false]
let run: Run | null = null
let calls: Call[] = []
let laps: number[] = HORSES.map(() => 0)
let photoTimer = 0
let lastLap = false
const still = window.matchMedia('(prefers-reduced-motion: reduce)')
let size: ResizeObserver | null = null

function fit(): void {
  const c = canvas.value
  if (c === null) return
  scale = Math.min(2, c.clientWidth / TABLE_W * Math.min(2, window.devicePixelRatio || 1)) || 1
  c.width = Math.round(TABLE_W * scale)
  c.height = Math.round(TABLE_H * scale)
  paint(performance.now())
}
function paint(now: number): void {
  if (ctx === null) return
  drawTable(ctx, scale, { room: room.value, laps, clock: now / 1000, running: run !== null, won: store.phase === 'result' ? pairHorses(store.winner) : [], mine: store.phase === 'result' ? [] : store.mine, wet: store.card?.wet === true, calm: still.matches })
}

function begin(): void {
  if (store.order === null) return
  run = newRun()
  calls = callRace(run, store.names)
  started = performance.now()
  ;[spoken, strides, snapped] = [0, 0, false]
  lastLap = store.laps === 1
  leader.value = 0
  looked = 0
  running.value = []
  showPhoto.value = false
  play('bell')
}

/** The camera on the line: what it saw when second place got there. */
function snap(): void {
  snapped = true
  const [from, to] = [canvas.value, photoEl.value]
  const g = to?.getContext('2d')
  if (!from || !to || !g) return
  const [w, h] = [290 * scale, 190 * scale]
  to.width = 580
  to.height = 380
  g.filter = 'grayscale(1) contrast(1.35) sepia(.35)'
  g.drawImage(from, 455 * scale, 320 * scale, w, h, 0, 0, 580, 380)
  g.filter = 'none'
  g.fillStyle = '#fff'
  g.fillRect((622 - 455) * 2, 0, 2, 380)
}

function finish(): void {
  const photo = run?.photo === true
  run = null
  close.value = false
  running.value = [...store.order!]
  const settle = (): void => {
    showPhoto.value = false
    if (store.phase !== 'running') return
    store.finish()
    const o = store.order!
    emit('call', store.form
      ? formCall(o, store.names, store.pays[FORM_BETS.findIndex(b => b.kind === 'exacta' && b.horses[0] === o[0] && b.horses[1] === o[1])]!, photo)
      : resultCall(o, store.names, store.pays[store.winner!]!, photo))
  }
  if (!photo) {
    settle()
    return
  }
  showPhoto.value = true
  trophies.earn('photo')
  emit('call', 'Hold your tickets! It\'s a photo for second.')
  play('shutter')
  photoTimer = window.setTimeout(settle, PHOTO_MS)
}

function tick(now: number): void {
  frame = requestAnimationFrame(tick)
  if (run === null) {
    if (!still.matches && !document.hidden) paint(now)
    return
  }
  let t = (now - started) / ((store.quick ? QUICK_MS : FULL_MS) * (store.laps === 1 ? SPRINT : 1))
  if (!store.quick && !still.matches && t > SLOW_FROM) {
    const line = SLOW_FROM + (1 - SLOW_FROM) / SLOW // when the winner gets there
    t = t < line ? SLOW_FROM + (t - SLOW_FROM) * SLOW : 1 + (t - line) * SLOW
    close.value = true
  }
  // without motion, the field moves up in a few plain steps
  if (still.matches) t = Math.floor(t * 12) / 12
  laps = HORSES.map((h: Horse) => pullUp(run!.at(h, Math.min(t, END))))
  leader.value = Math.max(...laps)
  if (now - looked > 220 && t > 0.05 && t < END) {
    looked = now
    running.value = standings(run, Math.min(t, 1))
  }
  if (!lastLap && leader.value >= store.laps - 1) { // the bell for the last lap
    lastLap = true
    play('bell')
  }
  while (spoken < calls.length && calls[spoken]!.t <= t) emit('call', calls[spoken++]!.text)
  paint(now)
  const beat = Math.floor(laps[0]! * (store.quick ? 18 : 48))
  if (beat > strides && t < 1) {
    strides = beat
    if (room.value.racer === 'taxi') {
      if (beat % 26 === 5) play('horn')
    } else play('hoof', beat % 4)
  }
  if (!snapped && run.photo && t >= 1 + run.gaps[1]! / store.laps) snap()
  if (t >= END) finish()
}

onMounted(async () => {
  ctx = canvas.value?.getContext('2d') ?? null
  await Promise.all([document.fonts?.load('20px Bungee'), document.fonts?.load('20px Shrikhand')]).catch(() => {})
  if (canvas.value === null) return
  if (store.phase === 'result' && store.order !== null) { // reopened: put them back where they pulled up
    const over = newRun()
    running.value = [...store.order]
    laps = HORSES.map(h => pullUp(over.at(h, END)))
    leader.value = store.laps
  }
  size = new ResizeObserver(fit)
  size.observe(canvas.value)
  fit()
  frame = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.clearTimeout(photoTimer)
  size?.disconnect()
  // leaving in mid-race: the draw was made at the bell, so it is paid all the same
  if (store.phase === 'running') store.finish()
})
watch(() => store.phase, (phase) => {
  if (phase === 'running') begin()
  if (phase === 'betting') {
    laps = HORSES.map(() => 0)
    leader.value = 0
    running.value = []
  }
  if (run === null) paint(performance.now())
})
watch([() => store.room, () => store.slip.join()], () => paint(performance.now()))
</script>

<template>
  <div class="course">
    <canvas
      ref="canvas"
      :class="{ close }"
      data-test="table"
      role="img"
      :aria-label="`${room.name}: five ${room.one}s on an oval track`"
    />
    <LapSign
      :state="store.phase === 'betting' ? 'waiting' : store.phase === 'result' || leader >= store.laps ? 'over' : 'running'"
      :leader="leader"
      :laps="store.laps"
      :track="store.card === null ? undefined : store.card.wet ? 'Wet track' : 'Dry track'"
    />
    <RunningOrder
      v-if="running.length > 0"
      :order="running"
      :mine="store.mine"
    />
    <figure
      v-show="showPhoto"
      class="photo"
      data-test="photo"
    >
      <canvas
        ref="photoEl"
        aria-hidden="true"
      />
      <figcaption>Photo finish</figcaption>
    </figure>
  </div>
</template>

<style scoped>
.course { container-type: inline-size; position: relative; overflow: hidden; border: 4px solid var(--trim); border-radius: 16px; background: #14060c; box-shadow: 0 10px 40px #000a; }
.course > canvas { display: block; width: 100%; height: auto; aspect-ratio: 1000 / 560; transform-origin: 62% 80%; transition: transform .9s ease-in-out; }
.course > .close { transform: scale(1.5); }
@media (prefers-reduced-motion: reduce) { .course > canvas { transition: none; } }
.photo { position: absolute; left: 50%; top: 50%; width: min(56%, 420px); padding: 8px 8px 0; background: #f6efdc; color: #2a1410; transform: translate(-50%, -50%) rotate(-3deg); box-shadow: 0 14px 40px #000c; }
.photo canvas { display: block; width: 100%; height: auto; aspect-ratio: 580 / 380; }
figcaption { padding: 4px; text-align: center; font: clamp(15px, 2.4vw, 24px)/1.2 var(--font-sign); }
</style>
