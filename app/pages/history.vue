<script setup lang="ts">
import { computed, ref } from 'vue'
import { slipTotal } from '~/engine/bets'
import type { Horse } from '~/engine/board'
import { pairName } from '~/engine/board'
import { betName, PAIR_AT, slipReturn } from '~/engine/form'
import { winningPair } from '~/engine/race'
import { useTrackStore } from '~/stores/track'
import { dollars, signed } from '~/utils/money'
import { roomById } from '~/utils/rooms'

const PAGE = 50
const store = useTrackStore()
const shown = ref(PAGE)
const t = computed(() => store.totals)
const rows = computed(() => store.records.slice(-shown.value).toReversed().map((r) => {
  const winner = winningPair(r.order)
  const bet = slipTotal(r.slip)
  return {
    id: r.id, room: roomById(r.room).name, first: store.form ? r.order.slice(0, 2) as Horse[] : undefined, winner, pays: r.pays[store.form ? PAIR_AT + winner : winner]!,
    bets: r.slip.flatMap((n, i) => n > 0 ? [`${store.form ? betName(i) : pairName(i)} ${dollars(n)}`] : []).join(', ') || 'None',
    net: slipReturn(r.slip, r.pays, r.order) - bet, bet, after: r.after
  }
}))
/** Money after each race, as a line. */
const line = computed(() => {
  const m = store.records.map(r => r.after)
  if (m.length < 2) return null
  const top = Math.max(...m, store.brought, store.goal ?? 0) * 1.05
  const y = (v: number): number => 150 - v / top * 145
  return { d: m.map((v, i) => `${i ? 'L' : 'M'}${(i / (m.length - 1) * 600).toFixed(1)} ${y(v).toFixed(1)}`).join(''), start: y(store.brought), goal: store.goal === null ? null : y(store.goal) }
})
const luck = computed(() => t.value.paid - t.value.bet + t.value.cost)
</script>

<template>
  <div class="px-4 py-8 max-w-[1000px] mx-auto space-y-6">
    <h1 class="text-4xl font-bold tracking-tight">
      <span class="text-amber-400">Your</span> races
    </h1>
    <p
      v-if="t.races === 0"
      class="text-neutral-300"
    >
      No races yet this session. <NuxtLink
        class="underline text-amber-400"
        to="/race"
      >Go and watch one</NuxtLink>.
    </p>
    <template v-else>
      <dl
        class="stats"
        data-test="stats"
      >
        <div><dt>Races</dt><dd>{{ t.races }}</dd></div>
        <div><dt>Bet in all</dt><dd>{{ dollars(t.bet) }}</dd></div>
        <div><dt>Paid back</dt><dd>{{ dollars(t.paid) }}</dd></div>
        <div><dt>Winning races</dt><dd>{{ t.wins }} of {{ t.bets }}</dd></div>
        <div><dt>Best race</dt><dd>{{ signed(t.best) }}</dd></div>
        <div><dt>{{ store.form ? 'What the prices cost' : 'The house\'s cut' }}</dt><dd>{{ signed(-t.cost) }}</dd></div>
        <div><dt>Your luck</dt><dd>{{ signed(luck) }}</dd></div>
        <div><dt>How you're doing</dt><dd>{{ signed(store.net) }}</dd></div>
      </dl>
      <figure v-if="line">
        <figcaption>Your money after each race. White is what you brought{{ line.goal === null ? '' : ', green is your goal' }}.</figcaption>
        <svg
          viewBox="0 0 600 152"
          role="img"
          :aria-label="`Your money over ${store.records.length} races, now ${dollars(store.money)}`"
        >
          <path
            :d="`M0 ${line.start}H600`"
            stroke="#fff"
            stroke-dasharray="4 5"
          />
          <path
            v-if="line.goal !== null"
            :d="`M0 ${line.goal}H600`"
            stroke="#4ade80"
            stroke-dasharray="4 5"
          />
          <path
            :d="line.d"
            fill="none"
            stroke="#fbbf24"
            stroke-width="3"
            stroke-linejoin="round"
          />
        </svg>
      </figure>
      <div class="overflow-x-auto">
        <table data-test="races">
          <thead>
            <tr>
              <th scope="col">
                Race
              </th><th scope="col">
                Came in
              </th><th scope="col">
                {{ store.form ? 'Quinella paid' : 'Paid' }}
              </th><th scope="col">
                Your bets
              </th><th scope="col">
                Result
              </th><th scope="col">
                Money
              </th><th scope="col">
                Room
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in rows"
              :key="r.id"
            >
              <td>{{ r.id }}</td>
              <td>
                <PairBadge
                  :pair="r.winner"
                  :horses="r.first"
                  small
                />
              </td>
              <td>{{ r.pays }}</td>
              <td class="bets">
                {{ r.bets }}
              </td>
              <td :class="{ up: r.net > 0, down: r.net < 0 }">
                {{ r.bet === 0 ? '—' : signed(r.net) }}
              </td>
              <td>{{ dollars(r.after) }}</td>
              <td>{{ r.room }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <button
        v-if="store.records.length > shown"
        type="button"
        class="more"
        @click="shown += PAGE"
      >
        Show {{ Math.min(PAGE, store.records.length - shown) }} more
      </button>
      <p class="text-sm text-neutral-400">
        Kept only in this browser. The totals count the whole session; the list keeps its last 500 races.
      </p>
    </template>
  </div>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.stats div, figure { padding: 12px 14px; border: 1px solid #404040; border-radius: 12px; background: #171717; }
dt, figcaption { font-size: 14px; }
dd { color: #fff; font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; }
svg { display: block; width: 100%; height: auto; margin-top: 8px; }
table { width: 100%; min-width: 720px; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
th, td { padding: 8px 10px; border-top: 1px solid #333; text-align: left; }
thead th { border: 0; font-size: 13px; }
.bets { max-width: 270px; }
.up { color: #4ade80; }
.down { color: #fca5a5; }
.more { min-height: 44px; padding: 4px 22px; border: 1px solid #fbbf24; border-radius: 22px; color: #fbbf24; cursor: pointer; }
.more:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
</style>
