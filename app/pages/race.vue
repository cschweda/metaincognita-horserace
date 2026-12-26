<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useWall } from '~/composables/useWall'
import type { Horse } from '~/engine/board'
import { pairName, PAIRS } from '~/engine/board'
import { PAIR_AT } from '~/engine/form'
import { useTrackStore } from '~/stores/track'
import { useTrophyStore } from '~/stores/trophies'
import { play, playPost } from '~/utils/casinoAudio'
import { dollars, short } from '~/utils/money'
import { roomById, ROOMS, SILKS } from '~/utils/rooms'

const store = useTrackStore()
const trophies = useTrophyStore()
const wall = useWall(() => store.room)
const room = computed(() => roomById(store.room))
const hello = (): string => store.card === null
  ? 'Pick the two that will finish first and second. Either order wins.'
  : `${store.laps === 1 ? 'One lap' : 'Two laps'} on a ${store.card.wet ? 'wet' : 'dry'} track. Who does that suit?`
const said = ref(store.phase === 'result' ? 'The race is over. Ready for the next one?' : hello())
const paid = computed(() => store.paid)
const field = computed(() => store.names.map((name, i) => ({ n: i + 1, name, silk: SILKS[i + 1 as 1] })))
const last = computed(() => store.records.slice(-20).toReversed().map((r) => {
  const pair = PAIRS.findIndex(p => p.includes(r.order[0]) && p.includes(r.order[1]))
  return { id: r.id, pair, pays: r.pays[store.form ? PAIR_AT + pair : pair]!, order: r.order.slice(0, 2) as Horse[] }
}))
/** the "you made your goal" note, until it is waved away */
const kept = ref(false)
const tableEl = ref<HTMLElement | null>(null)

let hush = (): void => {}
watch(() => store.phase, (phase) => {
  if (phase === 'betting') {
    said.value = hello()
    if (!store.quick && !store.over) hush = playPost()
  }
  if (phase === 'running') hush()
  if (phase === 'result' && store.onSlip > 0) {
    if (paid.value === 0) play('lose')
    else if (paid.value > store.onSlip) play(paid.value >= store.onSlip * 8 ? 'bigWin' : 'win')
    else play('push') // money back, or less than you bet: nothing to cheer
  }
})
function go(): void {
  if (store.over) return
  if (store.phase === 'result') store.next()
  else {
    store.start()
    // on a phone the bets are below the table: bring the race back into view
    if (window.innerWidth <= 1020) tableEl.value?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
}
function again(): void {
  kept.value = false
  store.newSession(store.room, store.cut, store.goal)
}
function onKey(e: KeyboardEvent): void {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  const el = e.target as HTMLElement | null
  if (el?.closest('input, select, textarea')) return
  if (/^\d$/.test(e.key)) {
    const before = store.onSlip
    const n = (Number(e.key) + 9) % 10
    if (!store.form || n < 5) store.add(n)
    if (store.onSlip > before) play('coins', 1)
  } else if ((e.key === ' ' || e.key === 'Enter') && !el?.closest('button, a')) {
    e.preventDefault()
    if (store.phase !== 'running') go()
  }
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  trophies.merge()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  hush()
})
</script>

<template>
  <div
    class="page"
    :style="wall"
  >
    <h1 class="sr-only">
      {{ room.name }}
    </h1>
    <MoneyBar @home="store.goHome()" />
    <div class="cols">
      <div class="left">
        <div ref="tableEl">
          <RaceTable @call="said = $event" />
        </div>
        <p
          class="caller"
          aria-live="polite"
          data-test="caller"
        >
          {{ said }}
        </p>
        <ul
          v-if="!store.form"
          class="field"
          :aria-label="`Today's ${room.one}s`"
        >
          <li
            v-for="f in field"
            :key="f.n"
          >
            <b :style="{ background: f.silk.cloth, color: f.silk.ink }">{{ f.n }}</b> {{ f.name }}
          </li>
        </ul>
        <section
          class="last"
          aria-labelledby="last-h"
        >
          <h2 id="last-h">
            Last 20 results
          </h2>
          <p v-if="last.length === 0">
            {{ store.form ? 'Nothing yet. These are the first two home, in order.' : 'Nothing yet. When there is, it won\'t help you pick: every race starts from scratch.' }}
          </p>
          <ol v-else>
            <li
              v-for="l in last"
              :key="l.id"
            >
              <PairBadge
                :pair="l.pair"
                :horses="store.form ? l.order : undefined"
                small
              /> <span>{{ l.pays }}</span>
            </li>
          </ol>
        </section>
      </div>

      <div class="right">
        <GoingHome
          v-if="store.over"
          @again="again"
          @setup="navigateTo('/')"
        />
        <template v-else>
          <div
            v-if="store.made && !kept"
            class="note"
            data-test="made"
          >
            <b>You made your {{ short(store.goal!) }}!</b> The surest way to keep it is to go home now.
            <div>
              <button
                type="button"
                @click="store.goHome()"
              >
                Go home with {{ dollars(store.money) }}
              </button>
              <button
                type="button"
                class="plain"
                @click="kept = true"
              >
                Keep playing
              </button>
            </div>
          </div>
          <div
            v-else-if="store.broke"
            class="note"
            data-test="broke"
          >
            <b>{{ store.money === 0 ? 'That was the last quarter.' : `${dollars(store.money)} left, and a bet is $1.` }}</b>
            <div>
              <button
                type="button"
                @click="store.goal === null ? store.addMoney() : store.goHome()"
              >
                {{ store.goal === null ? 'Add $20' : 'See how it went' }}
              </button>
            </div>
          </div>
          <div class="tools">
            <h2>{{ store.phase === 'betting' ? store.form ? 'Pays for each $1' : 'Pays for each quarter' : store.phase === 'running' ? 'No more bets' : 'The result' }}</h2>
            <button
              type="button"
              role="switch"
              :aria-checked="store.xray"
              data-test="xray"
              @click="store.xray = !store.xray"
            >
              X-ray {{ store.xray ? 'on' : 'off' }}
            </button>
            <button
              type="button"
              role="switch"
              :aria-checked="store.quick"
              data-test="quick"
              @click="store.quick = !store.quick"
            >
              {{ store.form ? 'Quick' : 'Quick race' }} {{ store.quick ? 'on' : 'off' }}
            </button>
          </div>
          <FormBoard v-if="store.form" />
          <OddsBoard v-else />
          <p
            v-if="store.xray && !store.form"
            class="xray"
          >
            Every pair here pays back the same {{ (1 / store.pays.reduce((s, p) => s + 1 / p, 0) * 100).toFixed(1) }}¢ of each dollar.
            <NuxtLink to="/learn/board">
              How to work it out
            </NuxtLink>
          </p>
          <p
            v-if="store.phase === 'result'"
            class="paid"
            :class="{ win: paid > store.onSlip }"
            data-test="paid"
          >
            <template v-if="store.form">
              {{ store.names[store.order![0] - 1] }}, then {{ store.names[store.order![1] - 1] }}. {{ store.onSlip === 0 ? 'You had no bet.' : paid === 0 ? `You lost ${dollars(store.onSlip)}.` : `You get ${dollars(paid)} for the ${dollars(store.onSlip)} you bet.${paid < store.onSlip ? ' That\'s a loss.' : ''}` }}
            </template>
            <template v-else-if="store.onSlip === 0">
              {{ pairName(store.winner!) }} came in. You had nothing on it.
            </template>
            <template v-else-if="paid === 0">
              {{ pairName(store.winner!) }} came in. You lost {{ dollars(store.onSlip) }}.
            </template>
            <template v-else-if="paid >= store.onSlip">
              {{ pairName(store.winner!) }} pays you {{ dollars(paid) }}. You bet {{ dollars(store.onSlip) }}.
            </template>
            <template v-else>
              {{ pairName(store.winner!) }} pays you {{ dollars(paid) }}, but you bet {{ dollars(store.onSlip) }}. That's a loss.
            </template>
          </p>
          <div class="act">
            <template v-if="store.phase === 'betting'">
              <button
                type="button"
                class="plain"
                data-test="clear"
                :disabled="store.onSlip === 0"
                @click="store.clear()"
              >
                Clear
              </button>
              <button
                type="button"
                class="plain"
                data-test="same"
                :disabled="store.lastSlip === null"
                @click="store.same()"
              >
                Same bets
              </button>
            </template>
            <button
              type="button"
              class="start"
              data-test="start"
              :disabled="store.phase === 'running'"
              @click="go"
            >
              {{ store.phase === 'running' ? 'They\'re running' : store.phase === 'result' ? 'Next race' : store.onSlip > 0 ? `Race for ${dollars(store.onSlip)}` : 'Just watch' }}
            </button>
          </div>
          <p class="keys">
            {{ store.form ? 'Keys: 1 to 5 put $1 on a horse to win, Space starts.' : 'Keys: 1 to 0 add a quarter to a pair, Space starts.' }}
          </p>
        </template>
      </div>
    </div>
    <TheRail />
    <nav
      class="rooms"
      aria-label="Other rooms"
    >
      <span>Move to</span>
      <button
        v-for="r in ROOMS.filter(x => x.id !== store.room)"
        :key="r.id"
        type="button"
        :disabled="store.phase === 'running'"
        :data-test="`move-${r.id}`"
        @click="store.moveTo(r.id)"
      >
        {{ r.name }}
      </button>
      <span>Your money and bets come with you.</span>
    </nav>
  </div>
</template>

<style scoped>
.page { min-height: 100%; padding: 12px; display: grid; gap: 12px; align-content: start; justify-content: center; grid-template-columns: minmax(0, 1500px); color: #fff; }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 12px; align-items: start; }
.left { display: grid; gap: 8px; width: 100%; max-width: calc((100vh - 270px) * 1.79); min-width: min(100%, 560px); margin: 0 auto; }
.right { display: grid; gap: 8px; padding: 12px; border-radius: 16px; background: #12060cf2; }
.caller { min-height: 46px; display: grid; place-items: center; padding: 6px 12px; border-radius: 10px; background: #050807; color: #ffb84a; font: 700 clamp(15px, 1.5vw, 19px)/1.25 Orbitron, monospace; text-align: center; }
.field { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; padding: 7px 10px; border-radius: 10px; background: #12060cf2; font-size: 14px; }
.field li { display: flex; align-items: center; gap: 6px; }
.field b { display: grid; place-items: center; width: 21px; height: 21px; border-radius: 4px; font: 12px/1 Bungee, sans-serif; }
.last { padding: 8px 12px; border-radius: 10px; background: #12060cf2; font-size: 14px; }
h2 { font: 17px/1.2 Bungee, sans-serif; color: var(--trim); }
.last ol { display: flex; gap: 12px; margin-top: 6px; overflow-x: auto; }
.last li { display: flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.tools h2 { flex: 1 0 auto; }
.tools button, .rooms button { min-height: 32px; padding: 3px 12px; border: 1.5px solid #ffffff70; border-radius: 17px; font-size: 13px; font-weight: 600; cursor: pointer; }
.tools [aria-checked=true] { border-color: #9af0c0; color: #9af0c0; }
.act { display: flex; gap: 8px; }
.act button, .note button { min-height: 52px; padding: 6px 14px; border-radius: 28px; font-weight: 700; cursor: pointer; }
.start { flex: 1; background: linear-gradient(#d8332e, #a50f26); border: 3px solid #ffd98a; font: 19px/1 Bungee, sans-serif !important; box-shadow: 0 4px 0 #5a0814; }
.start:active { transform: translateY(3px); box-shadow: none; }
.plain { border: 2px solid #ffffff80; }
.note .plain { border-color: #2a1410; }
button:disabled { opacity: .55; cursor: default; }
button:hover:not(:disabled) { filter: brightness(1.15); }
button:focus-visible, a:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.paid { padding: 6px 12px; border-radius: 10px; background: #3a2028; font-size: 15px; line-height: 1.35; font-weight: 600; }
.win { background: #ffe27a; color: #2a1408; }
.xray { font-size: 14px; color: #9af0c0; }
a { text-decoration: underline; text-underline-offset: 3px; }
.keys { font-size: 13px; color: #d9c9cf; }
.note { padding: 12px 14px; border-radius: 12px; background: #ffe27a; color: #2a1408; font-size: 16px; }
.note b { font-size: 19px; }
.note div { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.note button:not(.plain) { background: #a01228; color: #fff; }
.note button:focus-visible { outline-color: #14060c; }
.rooms { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 12px; background: #12060cf2; font-size: 14px; }
@media (max-width: 1020px) { .cols { grid-template-columns: minmax(0, 1fr); } .left { display: contents; } .right { order: 1; } .field { order: 2; } .last { order: 3; } }
@media (max-width: 640px) { .page { padding: 8px; gap: 8px; } .right { padding: 8px; } .keys { display: none; } .field { font-size: 12px; gap: 4px 9px; } .caller { min-height: 58px; } .tools h2 { flex-basis: 100%; } }
</style>
