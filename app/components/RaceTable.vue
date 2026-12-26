<!-- The table. Runs the race the store has drawn, then says so. -->
<script setup lang="ts">
import LapSign from '~/components/LapSign.vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Horse } from '~/engine/board'
import { HORSES } from '~/engine/board'
import type { Run } from '~/engine/race'
import { LAPS, makeRun } from '~/engine/race'
import { seededRng } from '~/engine/rng'
import { pairHorses, useTrackStore } from '~/stores/track'
import { useTrophyStore } from '~/stores/trophies'
import type { Call } from '~/utils/caller'
import { callRace, resultCall } from '~/utils/caller'
import { play } from '~/utils/casinoAudio'
import { roomById } from '~/utils/rooms'
import { drawTable, TABLE_H, TABLE_W } from '~/utils/tableArt'

const FULL_MS = 24_000
const QUICK_MS = 7_000
const PHOTO_MS = 2_600
/** Everyone is over the line by here. */
const END = 1.09
/** Past the line they pull up, so the finish is still in view when the winners are lit. */
const PULL_UP = 0.075
const pullUp = (l: number): number => l <= LAPS ? l : LAPS + PULL_UP * Math.tanh((l - LAPS) / PULL_UP)

const store = useTrackStore()
const trophies = useTrophyStore()
const emit = defineEmits<{ call: [text: string] }>()
const canvas = ref<HTMLCanvasElement | null>(null)
const photoEl = ref<HTMLCanvasElement | null>(null)
const showPhoto = ref(false)
/** laps run by whoever is in front, for the sign */
const leader = ref(0)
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
  drawTable(ctx, scale, { room: room.value, laps, clock: now / 1000, running: run !== null, won: store.phase === 'result' ? pairHorses(store.winner) : [], calm: still.matches })
}

function begin(): void {
  if (store.order === null) return
  run = makeRun(seededRng(store.seed), store.order)
  calls = callRace(run, room.value.names)
  started = performance.now()
  ;[spoken, strides, snapped] = [0, 0, false]
  lastLap = false
  leader.value = 0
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
  const settle = (): void => {
    showPhoto.value = false
    if (store.phase !== 'running') return
    store.finish()
    emit('call', resultCall(store.order!, room.value.names, store.pays[store.winner!]!, photo))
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
  let t = (now - started) / (store.quick ? QUICK_MS : FULL_MS)
  // without motion, the field moves up in a few plain steps
  if (still.matches) t = Math.floor(t * 12) / 12
  laps = HORSES.map((h: Horse) => pullUp(run!.at(h, Math.min(t, END))))
  leader.value = Math.max(...laps)
  if (!lastLap && leader.value >= LAPS - 1) { // the bell for the last lap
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
  if (!snapped && run.photo && t >= 1 + run.gaps[1]! / LAPS) snap()
  if (t >= END) finish()
}

onMounted(async () => {
  ctx = canvas.value?.getContext('2d') ?? null
  await Promise.all([document.fonts?.load('20px Bungee'), document.fonts?.load('20px Shrikhand')]).catch(() => {})
  if (canvas.value === null) return
  if (store.phase === 'result' && store.order !== null) { // reopened: put them back where they pulled up
    const over = makeRun(seededRng(store.seed), store.order)
    laps = HORSES.map(h => pullUp(over.at(h, END)))
    leader.value = LAPS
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
  }
  if (run === null) paint(performance.now())
})
watch(() => store.room, () => paint(performance.now()))
</script>

<template>
  <div class="course">
    <canvas
      ref="canvas"
      data-test="table"
      role="img"
      :aria-label="`${room.name}: five ${room.one}s on an oval track`"
    />
    <LapSign
      :state="store.phase === 'betting' ? 'waiting' : store.phase === 'result' || leader >= LAPS ? 'over' : 'running'"
      :leader="leader"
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
.course > canvas { display: block; width: 100%; height: auto; aspect-ratio: 1000 / 560; }
.photo { position: absolute; left: 50%; top: 50%; width: min(56%, 420px); padding: 8px 8px 0; background: #f6efdc; color: #2a1410; transform: translate(-50%, -50%) rotate(-3deg); box-shadow: 0 14px 40px #000c; }
.photo canvas { display: block; width: 100%; height: auto; aspect-ratio: 580 / 380; }
figcaption { padding: 4px; text-align: center; font: clamp(15px, 2.4vw, 24px)/1.2 var(--font-sign); }
</style>
