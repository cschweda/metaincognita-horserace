<!-- Watches the play and pops each trophy up when it is earned. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { FORM_BETS, suits } from '~/engine/form'
import { useTrackStore } from '~/stores/track'
import { useTrophyStore } from '~/stores/trophies'
import { play } from '~/utils/casinoAudio'
import { TROPHIES } from '~/utils/trophies'

const SHOW_MS = 4500
const store = useTrackStore()
const trophies = useTrophyStore()

watch(() => store.totals.races, (now, was) => {
  const race = store.records.at(-1)
  if (now !== was + 1 || race === undefined) return
  const bets = race.slip.filter(n => n > 0).length
  trophies.sawRoom(race.room)
  trophies.earn(bets > 0 ? 'off' : 'watched')
  if (bets === race.slip.length) trophies.earn('cover')
  if (store.paid > 0) trophies.earn('cashed')
  const card = store.card
  if (card === null || bets === 0) return
  trophies.earn('form')
  const suited = (i: number): boolean => {
    const s = suits(store.stable[card.runners[FORM_BETS[i]!.horses[0]! - 1]!]!, card)
    return s.distance + s.track === 2
  }
  if (!store.xray && race.slip.some((n, i) => n > 0 && FORM_BETS[i]!.kind === 'win' && suited(i))) trophies.earn('eye')
})
watch(() => store.over, (over) => {
  if (!over) return
  if (store.goal !== null) trophies.earn('home')
  if (store.goal !== null && store.money > store.brought) trophies.earn('ahead')
})
watch(() => store.xray, on => on && trophies.earn('xray'))

const showing = ref<string | null>(null)
const trophy = computed(() => TROPHIES.find(t => t.id === showing.value))
let timer = 0
function next(): void {
  window.clearTimeout(timer)
  showing.value = trophies.waiting.shift() ?? null
  if (showing.value === null) return
  play('win')
  timer = window.setTimeout(next, SHOW_MS)
}
watch(() => trophies.waiting.length, n => n > 0 && showing.value === null && next(), { immediate: true })
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<template>
  <div
    class="spot"
    role="status"
  >
    <div
      v-if="trophy"
      class="toast"
      data-test="trophy-toast"
    >
      <AppTrophyCup :tier="trophy.tier" />
      <NuxtLink to="/trophies">
        <b>{{ trophy.name }}</b> {{ trophy.how }}
      </NuxtLink>
      <button
        type="button"
        aria-label="Close"
        @click="next"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
.spot { position: fixed; left: 12px; bottom: 48px; z-index: 60; max-width: calc(100vw - 24px); }
.toast { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 3px solid #ffd24a; border-radius: 14px; background: #1c0a10; color: #fff; box-shadow: 0 8px 30px #000c; }
svg { width: 34px; flex: none; }
a { font-size: 14px; line-height: 1.3; }
a b { display: block; color: #ffe27a; font-size: 16px; }
button { width: 32px; height: 32px; font-size: 22px; cursor: pointer; }
a:focus-visible, button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
</style>
