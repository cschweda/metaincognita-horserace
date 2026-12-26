<!-- Racing Form: the five in today's race, what is known of them, and four kinds of bet. -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { MAX_BET } from '~/engine/bets'
import type { Horse } from '~/engine/board'
import { HORSES } from '~/engine/board'
import type { BetKind } from '~/engine/form'
import { betName, betWins, FORM_BETS, KINDS, PAIR_AT, STYLES, suits, TASTES } from '~/engine/form'
import { useTrackStore } from '~/stores/track'
import { play } from '~/utils/casinoAudio'
import { short } from '~/utils/money'

const store = useTrackStore()
const TABS = [{ id: 'win', name: 'Win & place' }, { id: 'quinella', name: 'Quinella' }, { id: 'exacta', name: 'Exacta' }] as const
const tab = ref<BetKind>('win')
const open = computed(() => store.phase === 'betting' && !store.over)
const cells = computed(() => FORM_BETS.map((b, i) => ({
  i, ...b, name: betName(i), pays: store.pays[i]!, bet: store.slip[i]!,
  won: store.phase === 'result' && betWins(i, store.order!),
  back: store.chances[i]! * store.pays[i]!
})))
const runners = computed(() => store.field.map((r, i) => {
  const s = suits(r, store.card!)
  return { h: HORSES[i]!, name: store.names[i]!, r, style: STYLES[r.style].name, likes: TASTES[r.likes], distance: s.distance, track: s.track, win: cells.value[i]!, place: cells.value[i + 5]! }
}))
const quinellas = computed(() => cells.value.slice(PAIR_AT, PAIR_AT + 10))
const exacta = (a: Horse, b: Horse) => cells.value.find(c => c.kind === 'exacta' && c.horses[0] === a && c.horses[1] === b)
const bets = computed(() => cells.value.filter(c => c.bet > 0))
const mark = (n: number): string | undefined => !store.xray || n === 0 ? undefined : n > 0 ? 'good' : 'bad'
const label = (c: { name: string, pays: number, bet: number }): string => `${c.name} pays ${c.pays}${c.bet > 0 ? `, ${short(c.bet)} on it` : ''}, add $1`
function add(i: number): void {
  const before = store.onSlip
  store.add(i)
  if (store.onSlip > before) play('coins', 1)
}
function take(i: number): void {
  store.take(i)
  play('click')
}
const shut = (c: { bet: number }): boolean => !open.value || c.bet >= MAX_BET || store.money < store.step
</script>

<template>
  <div class="form">
    <div
      class="tabs"
      role="group"
      aria-label="Kind of bet"
    >
      <button
        v-for="t in TABS"
        :key="t.id"
        type="button"
        :aria-pressed="tab === t.id"
        :data-test="`tab-${t.id}`"
        @click="tab = t.id"
      >
        {{ t.name }}
      </button>
    </div>

    <ul
      v-if="tab === 'win'"
      class="runners"
      aria-label="Today's five"
    >
      <li
        v-for="x in runners"
        :key="x.h"
        :class="{ on: store.mine.includes(x.h) }"
      >
        <PairBadge :horses="[x.h]" />
        <div class="who">
          <b>{{ x.name }}</b>
          <p><span :class="mark(x.distance)">{{ x.style }}</span> · <span :class="mark(x.track)">{{ x.likes }}</span></p>
          <p class="last">
            <span class="sr-only">Last five finishes, newest first:</span>
            <i
              v-for="(f, k) in x.r.last"
              :key="k"
              :class="{ wet: f.wet }"
            >{{ f.place }}<span class="sr-only">{{ f.wet ? ' wet' : ' dry' }}, </span></i>
            <span>{{ x.r.wins }} {{ x.r.wins === 1 ? 'win' : 'wins' }} in {{ x.r.starts }}</span>
          </p>
        </div>
        <button
          v-for="c in [x.win, x.place]"
          :key="c.i"
          type="button"
          class="cell"
          :class="{ has: c.bet > 0, won: c.won, value: store.xray && c.back >= 1 }"
          :disabled="shut(c)"
          :aria-label="label(c)"
          :data-test="`bet-${c.kind}-${x.h}`"
          @click="add(c.i)"
        >
          <small>{{ KINDS[c.kind].name }}</small>
          <b>{{ c.pays }}</b>
          <small v-if="store.xray">{{ Math.round(c.back * 100) }}¢</small>
        </button>
      </li>
    </ul>

    <ul
      v-else-if="tab === 'quinella'"
      class="pairs"
    >
      <li
        v-for="c in quinellas"
        :key="c.i"
      >
        <button
          type="button"
          class="cell wide"
          :class="{ has: c.bet > 0, won: c.won, value: store.xray && c.back >= 1 }"
          :disabled="shut(c)"
          :aria-label="label(c)"
          :data-test="`bet-quinella-${c.horses.join('-')}`"
          @click="add(c.i)"
        >
          <PairBadge :horses="c.horses" />
          <b>{{ c.pays }}</b>
          <small v-if="store.xray">{{ Math.round(c.back * 100) }}¢</small>
        </button>
      </li>
    </ul>

    <table
      v-else
      class="exacta"
    >
      <caption>First down the side, second along the top</caption>
      <thead>
        <tr>
          <td />
          <th
            v-for="b in HORSES"
            :key="b"
            scope="col"
          >
            <PairBadge
              :horses="[b]"
              small
            />
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="a in HORSES"
          :key="a"
        >
          <th scope="row">
            <PairBadge :horses="[a]" />
          </th>
          <td
            v-for="b in HORSES"
            :key="b"
          >
            <button
              v-if="a !== b"
              type="button"
              class="cell"
              :class="{ has: exacta(a, b)!.bet > 0, won: exacta(a, b)!.won, value: store.xray && exacta(a, b)!.back >= 1 }"
              :disabled="shut(exacta(a, b)!)"
              :aria-label="label(exacta(a, b)!)"
              :data-test="`bet-exacta-${a}-${b}`"
              @click="add(exacta(a, b)!.i)"
            >
              <b>{{ exacta(a, b)!.pays }}</b>
              <small v-if="store.xray">{{ Math.round(exacta(a, b)!.back * 100) }}¢</small>
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <p
      v-if="store.phase !== 'result'"
      class="hint"
    >
      <template v-if="store.xray">
        ¢ = what each $1 is really worth. <NuxtLink to="/learn/form">
          How to read the form
        </NuxtLink>
      </template>
      <template v-else>
        {{ tab === 'win' ? 'Blue: that finish was on a wet track.' : `${KINDS[tab].about}.` }}
      </template>
    </p>
    <ul
      class="slip"
      aria-label="Your bets"
      data-test="form-slip"
    >
      <li v-if="bets.length === 0">
        No bets yet. Click a price to put $1 on it.
      </li>
      <li
        v-for="c in bets"
        :key="c.i"
        class="mine"
        :class="{ hit: c.won }"
      >
        {{ c.name }} <b>{{ short(c.bet) }}</b>
        <button
          v-if="open"
          type="button"
          :aria-label="`Take $1 off ${c.name}`"
          @click="take(c.i)"
        >
          −
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.form { display: grid; gap: 7px; }
.tabs { display: grid; grid-template-columns: 1.25fr 1fr 1fr; gap: 6px; }
.tabs button { min-height: 36px; border: 1.5px solid #ffffff70; border-radius: 9px; font-size: 14px; font-weight: 700; cursor: pointer; }
.tabs [aria-pressed=true] { border-color: #ffe27a; background: #ffe27a; color: #2a1408; }
.runners { display: grid; gap: 5px; }
.runners li { display: grid; grid-template-columns: auto minmax(0, 1fr) 58px 58px; gap: 7px; align-items: center; padding: 5px 7px; border: 1.5px solid #ffffff30; border-radius: 10px; background: #0b1a10; }
.runners .on { border-color: #ffe27a; }
.who b { display: block; overflow: hidden; font-size: 15px; line-height: 1.2; white-space: nowrap; text-overflow: ellipsis; }
.who p { font-size: 12px; line-height: 1.35; color: #e6dcd6; }
.who .last { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; margin-top: 2px; }
.last i { display: grid; place-items: center; width: 16px; height: 16px; border-radius: 3px; background: #4a3420; color: #fff; font: 700 11px/1 system-ui; }
.last .wet { background: #1d5fae; }
.last > span:last-child { margin-left: 4px; }
.good { color: #7df0ae; font-weight: 700; }
.bad { color: #ff9d8c; }
.cell { display: grid; place-content: center; justify-items: center; width: 100%; min-height: 50px; padding: 3px 2px; border: 1.5px solid #ffffff50; border-radius: 9px; background: #050807; color: #fff; cursor: pointer; }
.cell b { color: #ffb84a; font: 700 18px/1.1 Orbitron, monospace; }
.cell small { font-size: 11px; line-height: 1.15; }
.cell:hover:not(:disabled) { background: #3a2708; }
.cell:disabled { cursor: default; }
.cell.has { border-color: #ffe27a; background: #4a3408; }
.cell.value small:last-child { color: #7df0ae; font-weight: 700; }
.cell.won { border-color: #fff; background: #9a6500; }
.cell.won b { color: #fff; }
button:focus-visible { outline: 3px solid #fff; outline-offset: 1px; }
.pairs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.wide { grid-auto-flow: column; justify-content: start; align-items: center; gap: 10px; min-height: 58px; padding: 4px 10px; }
.wide b { font-size: 22px; }
.wide :deep(.badge b) { color: inherit; font: 18px/1 Bungee, sans-serif; }
.exacta { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 4px; }
.exacta caption { font-size: 13px; text-align: left; }
.exacta th, .exacta td { text-align: center; padding: 0; }
.exacta .cell b { font-size: 16px; }
.hint { font-size: 12.5px; color: #e6dcd6; }
.hint a { color: #9af0c0; text-decoration: underline; text-underline-offset: 3px; }
.hint a:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.slip { display: flex; flex-wrap: wrap; gap: 5px; min-height: 32px; align-items: center; font-size: 13px; }
.mine { display: flex; align-items: center; gap: 6px; min-height: 30px; padding: 2px 4px 2px 10px; border-radius: 15px; background: #ffe27a; color: #2a1408; }
.mine:not(:has(button)) { padding-right: 10px; }
.mine button { width: 24px; height: 24px; border-radius: 50%; background: #fff; font: 700 16px/1 system-ui; cursor: pointer; }
.hit { background: #7df0ae; }
@media (max-width: 420px) { .runners li { grid-template-columns: auto minmax(0, 1fr) 50px 50px; gap: 5px; padding: 5px; } .cell b { font-size: 16px; } .exacta { border-spacing: 2px; } .exacta .cell b { font-size: 13px; } }
@media (max-width: 360px) { .runners li { grid-template-columns: auto minmax(0, 1fr) 44px 44px; } .who b { font-size: 13px; white-space: normal; } .last > span:last-child { display: none; } .wide { padding: 4px 6px; gap: 5px; } .wide b { font-size: 17px; } }
</style>
