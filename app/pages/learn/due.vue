<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import LearnPage from '~/components/learn/LearnPage.vue'
import LearnSection from '~/components/learn/LearnSection.vue'
import { PAIRS } from '~/engine/board'
import { pickWeighted, seededRng } from '~/engine/rng'
import { deckOf } from '~/engine/simulate'

const RACES = 200_000
/** how long the pair had been missing before the race */
const GROUPS = [[0, 4], [5, 9], [10, 19], [20, 29], [30, 39], [40, Infinity]] as const
const counts = ref(GROUPS.map(() => ({ asked: 0, came: 0 })))
const run = ref(0)
let timer = 0
onMounted(() => {
  const rng = seededRng(crypto.getRandomValues(new Uint32Array(1))[0]!)
  const deck = deckOf(0.15)
  const missing = PAIRS.map(() => 0)
  const tally = GROUPS.map(() => ({ asked: 0, came: 0 }))
  const slice = (): void => {
    for (let n = 0; n < 5000; n++) {
      const winner = pickWeighted(rng, deck[Math.floor(rng() * deck.length)]!.chances)
      for (let i = 0; i < missing.length; i++) {
        const g = tally[GROUPS.findIndex(([a, b]) => missing[i]! >= a && missing[i]! <= b)]!
        g.asked++
        if (i === winner) {
          g.came++
          missing[i] = 0
        } else missing[i]!++
      }
    }
    run.value += 5000
    counts.value = tally.map(t => ({ ...t }))
    if (run.value < RACES) timer = window.setTimeout(slice, 16)
  }
  slice()
})
onBeforeUnmount(() => window.clearTimeout(timer))
const rows = computed(() => counts.value.map((c, i) => {
  const [a, b] = GROUPS[i]!
  const p = c.asked === 0 ? 0 : c.came / c.asked
  return { label: `${a}${b === Infinity ? ' or more' : ` to ${b}`} races`, share: p * 5, value: `${(p * 100).toFixed(1)}%`, asked: c.asked }
}))
</script>

<template>
  <LearnPage
    title="No horse is due"
    lead="Your pair hasn't come in for forty races. It must be close now, surely?"
    :next="{ to: '/learn/long-shots', label: 'Next: favorites and long shots' }"
  >
    <LearnSection
      title="We ran 200,000 races to find out"
      headline-label="Races so far"
      :headline="run.toLocaleString('en-US')"
    >
      <template #intuition>
        <p>Before every race we asked how long each of the ten pairs had been missing. Then we looked at how often it came in.</p>
      </template>
      <div
        class="space-y-1"
        data-test="due-rows"
      >
        <p class="text-sm">
          Missing for…
        </p>
        <BarRow
          v-for="r in rows"
          :key="r.label"
          :label="r.label"
          :value="r.value"
          :share="r.share"
        />
      </div>
      <p class="text-neutral-300 leading-relaxed">
        About 10% every time: one pair in ten. The pair that has been gone for ages does no better than the one that just won. The last bar rests on {{ rows.at(-1)!.asked.toLocaleString('en-US') }} cases, so it can wobble a little.
      </p>
    </LearnSection>
    <LearnSection title="Why it feels otherwise">
      <template #intuition>
        <p>Over a long time every pair comes in about as often as the rest, so it seems as if a missing one has to catch up. It doesn't. The early gap simply gets lost among all the races that follow.</p>
        <p>A machine that owed you a winner would need to remember. This one draws a fresh winner each time, from that race's prices alone.</p>
        <p>Then what are the last 20 results on the board for? They are true, and they are fun to argue over. They don't tell you anything about the next race.</p>
      </template>
    </LearnSection>
    <LearnSection title="Meet Vern">
      <template #intuition>
        <p>
          Vern, at the rail, bets only on whoever is due. Watch his total against the other three over an evening, or let 2,000 Verns loose in the <NuxtLink
            class="underline text-amber-400"
            to="/lab"
          >Race Lab</NuxtLink>.
        </p>
      </template>
    </LearnSection>
  </LearnPage>
</template>
