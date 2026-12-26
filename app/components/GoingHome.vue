<!-- The end of the session: how it went, and how much of that was the house. -->
<script setup lang="ts">
import { computed } from 'vue'
import { useTrackStore } from '~/stores/track'
import { dollars, signed } from '~/utils/money'

const store = useTrackStore()
defineEmits<{ again: [], setup: [] }>()
const net = computed(() => store.money - store.brought)
const luck = computed(() => net.value + store.totals.cost)
const title = computed(() => store.goal !== null && store.money >= store.goal ? 'You made it!' : net.value > 0 ? 'Home ahead' : store.money === 0 ? 'Cleaned out' : net.value === 0 ? 'Home even' : 'Home, a little lighter')
</script>

<template>
  <section
    class="ending"
    aria-labelledby="ending-h"
    data-test="ending"
  >
    <h2 id="ending-h">
      {{ title }}
    </h2>
    <p class="big">
      You brought {{ dollars(store.brought) }} and left with <b data-test="left-with">{{ dollars(store.money) }}</b>.
    </p>
    <dl>
      <div><dt>Races you bet on</dt><dd>{{ store.totals.bets }}</dd></div>
      <div><dt>Bet in all</dt><dd>{{ dollars(store.totals.bet) }}</dd></div>
      <div>
        <dt>{{ store.form ? 'What the prices cost you' : 'The house\'s cut of that' }}</dt><dd data-test="house">
          {{ signed(-store.totals.cost) }}
        </dd>
      </div>
      <div>
        <dt>Your luck</dt><dd data-test="luck">
          {{ signed(luck) }}
        </dd>
      </div>
      <div class="sum">
        <dt>How you did</dt><dd>{{ signed(net) }}</dd>
      </div>
    </dl>
    <p>{{ luck >= 0 ? 'Luck was on your side.' : 'Luck was against you.' }} It comes and goes. {{ store.form ? store.totals.cost < 0 ? 'But you read the form well: your bets were worth more than you paid for them.' : 'The prices are what you can work on: read the form for horses that suit the day.' : 'The cut comes out of every bet, on every pair.' }}</p>
    <div class="go">
      <button
        type="button"
        data-test="again"
        @click="$emit('again')"
      >
        Another $20
      </button>
      <button
        type="button"
        class="plain"
        @click="$emit('setup')"
      >
        Change rooms
      </button>
    </div>
  </section>
</template>

<style scoped>
.ending { padding: 20px; border: 5px solid var(--trim); border-radius: 18px; background: #f6efdc; color: #2a1410; }
h2 { font: clamp(28px, 4vw, 40px)/1.05 var(--font-sign); color: #a01228; }
.big { margin: 8px 0 12px; font-size: 18px; }
dl { margin-bottom: 12px; }
dl div { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-top: 1px solid #2a141033; font-size: 16px; }
dd { font-weight: 700; font-variant-numeric: tabular-nums; }
.sum { font-size: 19px !important; font-weight: 700; border-top-width: 3px !important; }
.go { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
button { min-height: 48px; padding: 6px 22px; border: 2px solid #a01228; border-radius: 26px; background: #a01228; color: #fff; font: 17px/1 Bungee, sans-serif; cursor: pointer; }
.plain { background: transparent; color: #a01228; }
button:hover { filter: brightness(1.15); }
button:focus-visible { outline: 3px solid #14060c; outline-offset: 3px; }
</style>
