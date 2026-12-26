<!-- The regulars, their systems and how those are going. -->
<script setup lang="ts">
import { computed } from 'vue'
import { PAIRS } from '~/engine/board'
import { FORM_BETS } from '~/engine/form'
import { useTrackStore } from '~/stores/track'
import { signed } from '~/utils/money'
import { REGULARS } from '~/utils/regulars'

const store = useTrackStore()
const people = computed(() => REGULARS.map((r) => {
  const { bet } = store.railBets.find(b => b.id === r.id)!
  const horses = store.form ? FORM_BETS[bet]!.horses : PAIRS[bet]!
  // once the race is paid, "due" has moved on: show what they had on the race just run
  return { ...r, creed: store.form ? r.formCreed : r.creed, horses, net: store.rail[r.id] ?? 0 }
}))
const together = computed(() => people.value.reduce((sum, p) => sum + p.net, 0))
</script>

<template>
  <section
    class="rail"
    aria-labelledby="rail-h"
  >
    <h2 id="rail-h">
      The rail
    </h2>
    <p>Four regulars, four systems, $1 a race each. After {{ store.totals.races }} {{ store.totals.races === 1 ? 'race' : 'races' }}: <b data-test="rail-total">{{ signed(together) }}</b> together.</p>
    <ul>
      <li
        v-for="p in people"
        :key="p.id"
      >
        <div><b>{{ p.name }}</b> <span>{{ p.creed }}</span></div>
        <PairBadge
          v-if="store.phase !== 'result'"
          :horses="p.horses"
          small
        />
        <strong :class="{ up: p.net > 0 }">{{ signed(p.net) }}</strong>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.rail { padding: 12px 14px; border-radius: 14px; background: #12060cf2; color: #fff; }
h2 { color: var(--trim); font: 20px/1.1 Bungee, sans-serif; }
p { margin: 4px 0 8px; font-size: 14px; }
ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); gap: 6px 18px; }
li { display: flex; align-items: center; gap: 10px; min-height: 40px; border-top: 1px solid #ffffff26; }
li div { flex: 1; min-width: 0; font-size: 15px; line-height: 1.2; }
li span { display: block; font-size: 13px; color: #d9c9cf; }
.badge { display: inline-flex; }
strong { min-width: 74px; text-align: right; font-variant-numeric: tabular-nums; color: #ffb3a6; }
.up { color: #9af0c0; }
</style>
