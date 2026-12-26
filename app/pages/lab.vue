<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { CUTS, cutById, DEFAULT_CUT } from '~/engine/board'
import { FORM_PLANS } from '~/engine/form'
import { PLANS } from '~/engine/plans'
import type { AnyPlan, LabResult } from '~/engine/simulate'
import { formReturn, labRun, planName } from '~/engine/simulate'
import type { Mode } from '~/stores/track'
import { useTrophyStore } from '~/stores/trophies'

const PEOPLE = 2000
const LENGTHS = [50, 200, 1000] as const
const trophies = useTrophyStore()
const cut = ref(DEFAULT_CUT)
const races = ref<number>(200)
const share = ref<number | null>(null)
const results = ref<LabResult[]>([])
const shown = ref<AnyPlan>('favorite')
const mode = ref<Mode>('classic')
const plans = computed(() => mode.value === 'form' ? FORM_PLANS : PLANS)
watch([mode, () => cut.value], () => {
  window.clearTimeout(timer)
  results.value = []
  share.value = null
})
const keep = computed(() => cutById(cut.value).keep)
let timer = 0

function run(): void {
  window.clearTimeout(timer)
  results.value = []
  share.value = 0
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]!
  shown.value = mode.value === 'form' ? 'f-suited' : 'favorite'
  const jobs = plans.value.map((p, i) => labRun({ plan: p.id, keep: keep.value, races: races.value, people: PEOPLE }, seed + i * 7919))
  const slice = (): void => {
    const until = performance.now() + 14
    while (performance.now() < until) {
      const job = jobs.find(j => !j.done())
      if (job === undefined) {
        results.value = jobs.map(j => j.result())
        share.value = null
        trophies.earn('lab')
        return
      }
      job.playOne()
    }
    share.value = jobs.reduce((n, j) => n + j.people(), 0) / (PEOPLE * jobs.length)
    timer = window.setTimeout(slice)
  }
  slice()
}
onBeforeUnmount(() => window.clearTimeout(timer))

const verdict = computed(() => `Backing the horse that suits the day is worth $${(formReturn('f-suited', keep.value) * 100).toFixed(0)} of each $100 bet. Backing the best recent finishes is worth $${(formReturn('f-lately', keep.value) * 100).toFixed(0)}.`)
const total = computed(() => (PEOPLE * races.value * plans.value.length).toLocaleString('en-US'))
const rows = computed(() => results.value.map(r => ({
  id: r.plan,
  name: planName(r.plan),
  back: `$${(r.returned * 100).toFixed(1)}`,
  hits: r.hits >= 0.9995 ? '100%' : `${(r.hits * 100).toFixed(1)}%`,
  ahead: `${(r.ahead * 100).toFixed(1)}%`,
  dry: r.longestDry.toLocaleString('en-US')
})))
/** How the chosen plan's people ended, in 24 bars. */
const chart = computed(() => {
  const r = results.value.find(x => x.plan === shown.value)
  if (r === undefined) return null
  const [lo, hi] = [r.ends[0]!, r.ends[Math.floor(r.ends.length * 0.995)]!]
  const step = Math.max(1, (hi - lo) / 24)
  const bars = Array.from({ length: 24 }, (_, i) => ({ from: lo + i * step, n: 0 }))
  for (const e of r.ends) bars[Math.min(23, Math.max(0, Math.floor((e - lo) / step)))]!.n++
  const top = Math.max(...bars.map(b => b.n))
  const money = (x: number): string => `${x < 0 ? '−' : '+'}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`
  return {
    name: planName(r.plan),
    bars: bars.map((b, i) => ({ x: i * 25, h: b.n / top * 150, up: b.from + step / 2 > 0 })),
    zero: lo < 0 && hi > 0 ? -lo / (step * 24) * 600 : null,
    lo: money(lo), hi: `${money(hi)}${hi < r.ends.at(-1)! ? ' and up' : ''}`,
    middle: money(r.ends[r.ends.length >> 1]!)
  }
})
</script>

<template>
  <div class="px-4 py-8 max-w-[980px] mx-auto space-y-6">
    <header class="space-y-2">
      <h1 class="text-4xl font-bold tracking-tight">
        <span class="text-amber-400">Race</span> Lab
      </h1>
      <p class="text-neutral-300 max-w-2xl leading-relaxed">
        Ways to pick a bet, tried by 2,000 pretend people each, betting $1 a race. The boards, the draw and the pays are the ones on the table.
      </p>
    </header>

    <div class="panel controls">
      <label>Game
        <select
          v-model="mode"
          data-test="lab-mode"
        >
          <option value="classic">Classic</option>
          <option value="form">Racing Form</option>
        </select>
      </label>
      <label>House keeps
        <select
          v-model="cut"
          data-test="lab-cut"
        >
          <option
            v-for="c in CUTS"
            :key="c.id"
            :value="c.id"
          >{{ c.name }}</option>
        </select>
      </label>
      <label>Races each
        <select
          v-model.number="races"
          data-test="lab-races"
        >
          <option
            v-for="n in LENGTHS"
            :key="n"
            :value="n"
          >{{ n.toLocaleString('en-US') }}</option>
        </select>
      </label>
      <button
        type="button"
        data-test="lab-run"
        :disabled="share !== null"
        @click="run"
      >
        {{ share === null ? 'Run the races' : `Running… ${Math.round(share * 100)}%` }}
      </button>
    </div>

    <div aria-live="polite">
      <template v-if="results.length">
        <div class="panel">
          <p
            class="verdict"
            data-test="lab-verdict"
          >
            {{ mode === 'form' ? verdict : `Every plan got back about $${((1 - keep) * 100).toFixed(0)} of each $100 bet.` }}
          </p>
          <div class="scroll">
            <table data-test="lab-table">
              <caption class="sr-only">
                How each plan did
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    Plan
                  </th><th scope="col">
                    Back from $100
                  </th><th scope="col">
                    Races that paid
                  </th><th scope="col">
                    People ahead
                  </th><th scope="col">
                    Longest dry spell
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="r in rows"
                  :key="r.id"
                  :class="{ on: r.id === shown }"
                >
                  <th scope="row">
                    <button
                      type="button"
                      :aria-pressed="r.id === shown"
                      @click="shown = r.id"
                    >
                      {{ r.name }}
                    </button>
                  </th>
                  <td>{{ r.back }}</td><td>{{ r.hits }}</td><td>{{ r.ahead }}</td><td>{{ r.dry }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="small">
            That was {{ total }} races. {{ mode === 'form' ? 'The X-ray plan sees each horse\'s true ability, which no player can. Its bets are mostly exactas that' : 'The small differences in the second column are luck: long shots' }} pay so seldom that even {{ (PEOPLE * races).toLocaleString('en-US') }} races leave them a few dollars out. Run it again and they move.
          </p>
        </div>
        <figure
          v-if="chart"
          class="panel"
        >
          <figcaption><b>{{ chart.name }}:</b> where 2,000 people ended up after {{ races.toLocaleString('en-US') }} races. The middle one: <b>{{ chart.middle }}</b>.</figcaption>
          <svg
            viewBox="0 0 600 160"
            role="img"
            :aria-label="`${chart.name}: from ${chart.lo} to ${chart.hi}, the middle person at ${chart.middle}`"
          >
            <rect
              v-for="b in chart.bars"
              :key="b.x"
              :x="b.x + 1"
              :y="158 - b.h"
              width="23"
              :height="b.h"
              :fill="b.up ? '#4ade80' : '#f87171'"
            />
            <path
              v-if="chart.zero !== null"
              :d="`M${chart.zero} 0V160`"
              stroke="#fff"
              stroke-width="2"
              stroke-dasharray="5 4"
            />
          </svg>
          <p class="ends">
            <span>{{ chart.lo }}</span><span>Green ended ahead, red behind</span><span>{{ chart.hi }}</span>
          </p>
        </figure>
      </template>
      <p
        v-else-if="share === null"
        class="panel"
      >
        Before you run it, guess: {{ mode === 'form' ? 'does reading the form beat the house?' : 'which plan loses least?' }}
      </p>
    </div>

    <div class="panel about">
      <h2>The plans</h2>
      <dl>
        <div
          v-for="p in plans"
          :key="p.id"
        >
          <dt>{{ p.name }}</dt><dd>{{ p.about }}.</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<style scoped>
.panel { padding: 16px; border: 1px solid #404040; border-radius: 12px; background: #171717; margin-bottom: 16px; }
.controls { display: flex; flex-wrap: wrap; align-items: end; gap: 14px; }
label { display: grid; gap: 4px; font-size: 14px; }
select { min-height: 44px; min-width: 120px; padding: 4px 12px; border: 1px solid #737373; border-radius: 8px; background: #0a0a0a; color: #fff; font-size: 16px; }
.controls button { min-height: 44px; min-width: 190px; padding: 4px 22px; border-radius: 22px; background: #fbbf24; color: #1a1206; font-weight: 700; font-size: 16px; cursor: pointer; }
.controls button:disabled { background: #a3a3a3; cursor: default; }
button:focus-visible, select:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.verdict { margin-bottom: 10px; font-size: 20px; font-weight: 700; color: #fcd34d; }
.scroll { overflow-x: auto; }
table { width: 100%; min-width: 560px; border-collapse: collapse; font-size: 15px; }
th, td { padding: 7px 10px; border-top: 1px solid #333; text-align: right; font-variant-numeric: tabular-nums; }
thead th { border: 0; font-size: 13px; color: #d4d4d4; }
th:first-child { text-align: left; }
td { color: #fff; }
.on { background: #fbbf2418; }
tbody button { min-height: 28px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.on button { color: #fcd34d; }
.small { margin-top: 10px; font-size: 14px; line-height: 1.45; }
figcaption { margin-bottom: 10px; font-size: 15px; }
svg { display: block; width: 100%; height: auto; }
.ends { display: flex; justify-content: space-between; gap: 10px; margin-top: 4px; font-size: 13px; }
h2 { margin-bottom: 8px; font-size: 18px; font-weight: 700; color: #fbbf24; }
dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(270px, 100%), 1fr)); gap: 10px 24px; font-size: 15px; }
dt { font-weight: 700; color: #fff; }
</style>
