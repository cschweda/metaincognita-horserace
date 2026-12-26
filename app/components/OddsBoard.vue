<!-- The ten pairs and their prices. Click one to put a quarter on it. -->
<script setup lang="ts">
import { computed } from 'vue'
import { MAX_BET } from '~/engine/bets'
import { boardChances, pairName, PAIRS } from '~/engine/board'
import { useTrackStore } from '~/stores/track'
import { play } from '~/utils/casinoAudio'
import { dollars, oneIn } from '~/utils/money'

const store = useTrackStore()
const chances = computed(() => boardChances(store.pays))
const open = computed(() => store.phase === 'betting' && !store.over)
const rows = computed(() => PAIRS.map((_, i) => ({ i, name: pairName(i), pays: store.pays[i]!, bet: store.slip[i]!, won: store.winner === i, chance: oneIn(chances.value[i]!) })))
function add(i: number): void {
  const before = store.onSlip
  store.add(i)
  if (store.onSlip > before) play('coins', 1)
}
function take(i: number): void {
  store.take(i)
  play('click')
}
</script>

<template>
  <ul
    class="board"
    :class="{ shut: !open }"
    aria-label="Pick the first two, in either order"
  >
    <li
      v-for="r in rows"
      :key="r.i"
      :class="{ on: r.bet > 0, won: r.won }"
    >
      <button
        type="button"
        class="pair"
        :data-test="`pair-${r.name}`"
        :disabled="!open || r.bet >= MAX_BET || store.money === 0"
        @click="add(r.i)"
      >
        <PairBadge :pair="r.i" />
        <span class="sr-only">pays</span>
        <span class="pays">{{ r.pays }}</span>
        <span
          v-if="store.xray"
          class="chance"
        ><span class="sr-only">comes in</span> {{ r.chance }}</span>
        <span class="sr-only">{{ r.bet > 0 ? `${dollars(r.bet)} on it, ` : '' }}add a quarter</span>
      </button>
      <span
        v-if="r.bet > 0"
        class="bet"
      >
        <b :data-test="`bet-${r.name}`">{{ dollars(r.bet) }}</b>
        <button
          v-if="open"
          type="button"
          :aria-label="`Take a quarter off ${r.name}`"
          @click="take(r.i)"
        >−</button>
      </span>
    </li>
  </ul>
</template>

<style scoped>
.board { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
li { position: relative; border: 2px solid #ffffff38; border-radius: 11px; background: #0b1a10; }
.on { border-color: #ffe27a; background: #2c2408; }
.won { border-color: #fff; background: #8a5a00; animation: won .5s steps(2) 6; }
@keyframes won { 50% { background: #d99a10; } }
.pair { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 64px; padding: 5px 10px; border-radius: 9px; color: #fff; cursor: pointer; text-align: left; }
.pair:hover:not(:disabled) { background: #ffffff1a; }
.pair:disabled { cursor: default; }
.pair:focus-visible, .bet button:focus-visible { outline: 3px solid #fff; outline-offset: 1px; }
.pays { color: #ffb84a; font: 700 27px/1 Orbitron, monospace; text-shadow: 0 0 12px #ff8a1a99; }
.won .pays { color: #fff; text-shadow: none; }
.chance { position: absolute; left: 82px; bottom: 6px; font-size: 12px; color: #9af0c0; }
li:has(.chance) .pays, .on .pays { margin-bottom: 16px; }
.bet { position: absolute; inset: 4px 5px 4px auto; display: flex; flex-direction: column-reverse; align-items: end; justify-content: space-between; pointer-events: none; }
.bet b { padding: 3px 7px; border-radius: 12px; background: #ffe27a; color: #2a1408; font-size: 13px; font-variant-numeric: tabular-nums; }
.bet button { pointer-events: auto; width: 28px; height: 28px; border-radius: 50%; background: #fff; color: #2a1408; font: 700 18px/1 system-ui; cursor: pointer; }
.shut li:not(.on, .won) { opacity: .72; }
@media (max-width: 420px) { .pair { gap: 6px; padding: 5px 7px; } .pays { font-size: 22px; } .bet b { padding: 3px 5px; font-size: 12px; } .bet button { width: 26px; height: 26px; } .chance { left: 78px; } }
@media (prefers-reduced-motion: reduce) { .won { animation: none; } }
@media (max-width: 360px) { .pair { gap: 4px; } .pair :deep(.badge) { gap: 2px; } .pair :deep(.badge b) { width: 24px; height: 24px; font-size: 14px; } .chance { left: 8px; bottom: 3px; font-size: 11px; } .pair:has(.chance) :deep(.badge) { margin-bottom: 14px; } .bet b { padding: 3px 4px; font-size: 11px; } }
</style>
