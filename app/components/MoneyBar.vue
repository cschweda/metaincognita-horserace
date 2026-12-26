<!-- What you have, what you're after, and the way home. -->
<script setup lang="ts">
import { computed } from 'vue'
import { useCountUp } from '~/composables/useCountUp'
import { useTrackStore } from '~/stores/track'
import { dollars, short } from '~/utils/money'

const store = useTrackStore()
defineEmits<{ home: [] }>()
const money = useCountUp(() => store.money)
const share = computed(() => store.goal === null ? 0 : Math.max(0, Math.min(100, store.money / store.goal * 100)))
</script>

<template>
  <section
    class="money"
    aria-label="Your money"
  >
    <p class="have">
      <span>You have</span>
      <b data-test="money">{{ dollars(money) }}</b>
    </p>
    <div
      v-if="store.goal !== null"
      class="goal"
    >
      <p>Goal <b>{{ short(store.goal) }}</b></p>
      <div
        class="track"
        role="progressbar"
        aria-label="Progress to your goal"
        :aria-valuenow="Math.round(share)"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <i :style="{ width: `${share}%` }" />
        <u
          :style="{ left: `${store.brought / store.goal * 100}%` }"
          title="What you brought"
        />
      </div>
    </div>
    <p
      v-else
      class="goal"
    >
      Practice
      <button
        type="button"
        data-test="more-money"
        :disabled="store.over"
        @click="store.addMoney()"
      >
        Add $20
      </button>
    </p>
    <p class="net">
      <span>{{ store.net < 0 ? 'Down' : store.net > 0 ? 'Up' : 'Even' }}</span>
      <b data-test="net">{{ store.net === 0 ? '' : dollars(store.net) }}</b>
    </p>
    <button
      type="button"
      class="home"
      data-test="go-home"
      :disabled="store.phase === 'running' || store.totals.races === 0 || store.over"
      @click="$emit('home')"
    >
      Go home
    </button>
  </section>
</template>

<style scoped>
.money { display: flex; align-items: center; gap: 10px 22px; padding: 8px 14px; border: 3px solid var(--trim); border-radius: 14px; background: #12060cf2; color: #fff; }
p { font-size: 14px; white-space: nowrap; }
.have b { margin-left: 8px; color: #ffe27a; font: 26px/1 Bungee, sans-serif; font-variant-numeric: tabular-nums; }
.net b { margin-left: 6px; font-size: 17px; font-variant-numeric: tabular-nums; }
.goal { flex: 1; display: flex; align-items: center; gap: 12px; min-width: 0; }
.goal b { font-size: 17px; }
.track { position: relative; flex: 1; height: 16px; border-radius: 9px; background: #ffffff2e; overflow: hidden; }
.track i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(#ffe27a, #e39a1e); transition: width .5s; }
.track u { position: absolute; top: 0; bottom: 0; width: 2px; background: #fff; }
button { min-height: 36px; padding: 4px 16px; border: 2px solid var(--trim); border-radius: 20px; font-weight: 700; font-size: 15px; cursor: pointer; white-space: nowrap; }
button:hover:not(:disabled) { background: #ffffff22; }
button:disabled { opacity: .55; cursor: default; }
button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
@media (max-width: 640px) {
  .money { flex-wrap: wrap; justify-content: space-between; gap: 6px 12px; padding: 8px 10px; }
  .goal { order: 5; flex-basis: 100%; }
  .have span { display: none; }
  .have b { margin: 0; font-size: 22px; }
  button { padding: 4px 12px; font-size: 14px; }
  p, .net b { font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) { .track i { transition: none; } }
@media (max-width: 360px) { .money { gap: 6px; } .have b { font-size: 19px; } button { padding: 4px 9px; font-size: 13px; } p, .net b { font-size: 13px; } }
</style>
