<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { GOAL_PLANS, useGoalOdds } from '~/composables/useGoalOdds'
import { useWall } from '~/composables/useWall'
import { CUTS } from '~/engine/board'
import { planName } from '~/engine/simulate'
import type { Mode } from '~/stores/track'
import { useTrackStore } from '~/stores/track'
import { play } from '~/utils/casinoAudio'
import { BRING, GOALS, short, USUAL_BET } from '~/utils/money'
import { roomById, ROOMS } from '~/utils/rooms'

const store = useTrackStore()
const room = ref(store.room)
const cut = ref(store.cut)
const goal = ref<number | null>(store.goal)
const mode = ref<Mode>(store.mode)
const MODES = [
  { id: 'classic', name: 'Classic', about: 'As in the casino' },
  { id: 'form', name: 'Racing Form', about: 'Skill helps' }
] as const
const wall = useWall(() => room.value)
const odds = useGoalOdds(() => cut.value, () => mode.value)
const best = computed(() => {
  const i = GOALS.indexOf(goal.value as 100)
  return i < 0 || odds.value === null ? null : odds.value.map((row, p) => ({ plan: planName(GOAL_PLANS[mode.value][p]!), ...row[i]! }))
})
const sure = ref(false)
onMounted(() => {
  sure.value = false
})
function start(): void {
  if (store.active && !sure.value) {
    sure.value = true
    return
  }
  play('button')
  store.newSession(room.value, cut.value, goal.value, mode.value)
  void navigateTo('/race')
}
function back(): void {
  store.moveTo(room.value)
  void navigateTo('/race')
}
</script>

<template>
  <div
    class="page"
    :style="wall"
  >
    <header class="sign">
      <h1>Two-Bit Downs</h1>
      <p>Five toy horses. Pick the first two. 25¢ a pair.</p>
    </header>

    <div class="cols">
      <div class="left">
        <fieldset>
          <legend>Pick a room</legend>
          <div class="rooms">
            <label
              v-for="r in ROOMS"
              :key="r.id"
              :class="{ on: room === r.id }"
            >
              <input
                v-model="room"
                type="radio"
                name="room"
                :value="r.id"
                :data-test="`room-${r.id}`"
              >
              <RoomPicture :room="r.id" />
              <b>{{ r.name }}</b>
              <span>{{ r.about }}</span>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>How much does the house keep?</legend>
          <p>The real machines kept anywhere from about 10% to 20% of every bet, and a player had no way of knowing which. Here you choose.</p>
          <div class="cuts">
            <label
              v-for="c in CUTS"
              :key="c.id"
              :class="{ on: cut === c.id }"
            >
              <input
                v-model="cut"
                type="radio"
                name="cut"
                :value="c.id"
                :data-test="`cut-${c.id}`"
              >
              <b>{{ c.name }}</b>
              <span>{{ c.about }}</span>
            </label>
          </div>
        </fieldset>
      </div>

      <aside class="right">
        <fieldset>
          <legend>Pick your game</legend>
          <div class="goals">
            <label
              v-for="m in MODES"
              :key="m.id"
              :class="{ on: mode === m.id }"
            >
              <input
                v-model="mode"
                type="radio"
                name="mode"
                :value="m.id"
                :data-test="`mode-${m.id}`"
              >
              {{ m.name }} <span>{{ m.about }}</span>
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>You have {{ short(BRING) }}. Goal?</legend>
          <div class="goals four">
            <label
              v-for="g in GOALS"
              :key="g"
              :class="{ on: goal === g }"
            >
              <input
                v-model="goal"
                type="radio"
                name="goal"
                :value="g"
                :data-test="`goal-${g}`"
              >
              <span class="sr-only">Leave with</span> {{ short(g) }}
            </label>
            <label :class="{ on: goal === null }">
              <input
                v-model="goal"
                type="radio"
                name="goal"
                :value="null"
                data-test="goal-none"
              >
              Practice
            </label>
          </div>
        </fieldset>
        <div
          v-if="goal !== null"
          class="odds"
          aria-live="polite"
        >
          <p v-if="best === null">
            Working out your chances…
          </p>
          <table
            v-else
            data-test="goal-odds"
          >
            <caption>If you bet {{ short(USUAL_BET) }} a race on…</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span class="sr-only">Plan</span>
                </th><th scope="col">
                  Make it
                </th><th scope="col">
                  Go broke
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="b in best"
                :key="b.plan"
              >
                <th scope="row">
                  {{ b.plan }}
                </th><td>{{ b.made }}%</td><td>{{ 100 - b.made }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <button
          v-if="store.active"
          type="button"
          class="play"
          data-test="resume"
          @click="back"
        >
          Back to the race
        </button>
        <p v-if="store.active">
          You have {{ short(store.money + (store.phase === 'result' ? 0 : store.onSlip)) }} on the table{{ room === store.room ? '' : `, and it comes with you to ${roomById(room).name}` }}.
        </p>
        <button
          type="button"
          :class="store.active ? 'plain' : 'play'"
          data-test="play"
          @click="start"
        >
          {{ sure ? 'Yes, start over' : store.active ? `Start over with ${short(BRING)}` : 'Play' }}
        </button>
        <p
          v-if="sure"
          role="status"
        >
          This ends the session you're in.
        </p>
        <p v-if="mode === 'form'">
          The same twelve horses race again and again. Each has a record, a way of running and a track it likes. Bet to win, to place, on two together, or on the exact order. <NuxtLink to="/learn/form">
            How to read the form
          </NuxtLink>
        </p>
        <p class="fine">
          Pretend money. No account, nothing to buy.
        </p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page { min-height: 100%; padding: 22px 16px 40px; color: #fff; }
.sign { position: relative; width: fit-content; max-width: 100%; margin: 0 auto 22px; padding: 18px clamp(20px, 5vw, 54px) 16px; border: 5px solid #f0d58a; border-radius: 24px; background: linear-gradient(#b8213a, #6a0f22); text-align: center; box-shadow: 0 0 50px #ff9a3a55, 0 10px 30px #000a; outline: 6px dotted #ffe9a8; outline-offset: -17px; }
h1 { padding: 4px 10px 0; font: clamp(34px, 7vw, 74px)/1.1 var(--font-sign); color: #ffe08a; text-shadow: 0 4px 0 #3a0510; }
.sign p { padding: 4px 10px 6px; font: clamp(12px, 1.7vw, 18px)/1.3 Bungee, sans-serif; }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 18px; max-width: 1280px; margin: 0 auto; align-items: start; }
.left { display: grid; gap: 18px; }
fieldset, .right { min-width: 0; }
.left fieldset, .right { padding: 16px; border: 3px solid var(--trim); border-radius: 18px; background: #12060cf2; }
.right { position: sticky; top: 14px; display: grid; gap: 14px; }
legend { float: left; width: 100%; margin-bottom: 10px; color: var(--trim); font: clamp(19px, 2vw, 25px)/1.15 Bungee, sans-serif; }
legend + * { clear: both; }
fieldset p { margin-bottom: 12px; max-width: 70ch; font-size: 15px; line-height: 1.45; }
.rooms { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
label { position: relative; display: block; border: 3px solid #ffffff40; border-radius: 13px; overflow: hidden; background: #1f0f18; cursor: pointer; }
label:hover { border-color: #ffffffa0; }
label.on { border-color: #ffe27a; background: #3a2708; }
label:has(:focus-visible) { outline: 3px solid #fff; outline-offset: 2px; }
input { position: absolute; opacity: 0; }
.rooms b { display: block; padding: 9px 12px 0; font: 17px/1.15 Bungee, sans-serif; }
.rooms span { display: block; padding: 4px 12px 12px; font-size: 14px; line-height: 1.35; }
.cuts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.cuts label { padding: 10px 12px; }
.cuts b { display: block; color: #ffb84a; font: 700 26px/1.1 Orbitron, monospace; }
.cuts span { font-size: 13px; line-height: 1.3; display: block; margin-top: 4px; }
.goals { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.goals span:not(.sr-only) { display: block; margin-top: 3px; font-size: 13px; font-weight: 500; }
.four { grid-template-columns: repeat(4, auto); }
.right a { text-decoration: underline; text-underline-offset: 3px; }
.right a:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.goals label { padding: 11px 6px; text-align: center; font-weight: 700; font-size: 15px; }
table { width: 100%; font-size: 15px; border-collapse: collapse; }
caption { text-align: left; font-size: 15px; padding-bottom: 4px; }
th, td { padding: 6px 0; border-top: 1px solid #ffffff2e; text-align: right; font-variant-numeric: tabular-nums; }
thead th { border: 0; font-size: 13px; }
tbody th { text-align: left; font-weight: 500; }
td { font-weight: 700; }
.odds { min-height: 142px; }
.play, .plain { min-height: 62px; border-radius: 32px; cursor: pointer; font: 26px/1 Bungee, sans-serif; }
.play { border: 4px solid #ffd98a; background: linear-gradient(#d8332e, #a50f26); box-shadow: 0 5px 0 #5a0814, 0 0 34px #ff5a4a66; }
.plain { min-height: 46px; border: 2px solid #ffffff80; font: 700 15px/1 system-ui; }
.play:hover, .plain:hover { filter: brightness(1.15); }
.play:focus-visible, .plain:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
.right > p { font-size: 15px; line-height: 1.4; }
.fine { color: #d9c9cf; font-size: 13px !important; text-align: center; }
@media (max-width: 1000px) { .cols { grid-template-columns: minmax(0, 1fr); } .right { position: static; order: -1; } }
@media (max-width: 640px) { .page { padding: 14px 8px 28px; } .cuts { grid-template-columns: 1fr 1fr; } .rooms { gap: 8px; } .left fieldset, .right { padding: 12px; } }
@media (max-width: 460px) { .rooms { grid-template-columns: 1fr; } }
</style>
