<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import LearnPage from '~/components/learn/LearnPage.vue'
import LearnSection from '~/components/learn/LearnSection.vue'
import type { LabResult } from '~/engine/simulate'
import { labRun } from '~/engine/simulate'

const RACES = 80
const PEOPLE = 4000
const results = ref<LabResult[] | null>(null)
let timer = 0
onMounted(() => {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]!
  const jobs = (['favorite', 'middle', 'longest'] as const).map((plan, i) => labRun({ plan, keep: 0.15, races: RACES, people: PEOPLE }, seed + i))
  const slice = (): void => {
    const until = performance.now() + 14
    while (performance.now() < until) {
      const job = jobs.find(j => !j.done())
      if (job === undefined) {
        results.value = jobs.map(j => j.result())
        return
      }
      job.playOne()
    }
    timer = window.setTimeout(slice)
  }
  timer = window.setTimeout(slice, 50)
})
onBeforeUnmount(() => window.clearTimeout(timer))
const NAMES = ['The favorite', 'A middle price', 'The longest shot']
const money = (x: number): string => `${x < 0 ? '−' : '+'}$${Math.abs(Math.round(x))}`
const rows = computed(() => results.value?.map((r, i) => ({
  name: NAMES[i]!,
  hits: `${(r.hits * 100).toFixed(1)}%`,
  middle: money(r.ends[r.ends.length >> 1]!),
  nothing: `${(r.ends.filter(e => e <= -RACES).length / r.ends.length * 100).toFixed(0)}%`,
  best: money(r.ends.at(-1)!)
})))
</script>

<template>
  <LearnPage
    title="Favorites and long shots"
    lead="Marge only bets the favorite. Big Sal only bets the longest shot. Which of them has it right?"
    :next="{ to: '/learn/form', label: 'Next: how to read the form' }"
  >
    <LearnSection
      title="They pay the same price"
      headline-label="The house keeps, from each"
      headline="15¢ of every dollar"
    >
      <template #intuition>
        <p>At a real racetrack, long shots are a worse bet than favorites, because so many people like a big price. On this machine nobody else's money moves the odds. Every pair on a board gives back the same share.</p>
        <p>So neither is right, and neither is wrong. What they're buying is a different evening.</p>
      </template>
    </LearnSection>
    <LearnSection title="An evening of 80 races, $1 each">
      <template #intuition>
        <p>4,000 people played each way, just now, in your browser.</p>
      </template>
      <p
        v-if="!rows"
        role="status"
      >
        They're running…
      </p>
      <div
        v-else
        class="overflow-x-auto"
      >
        <table
          class="w-full min-w-[520px] text-right tabular-nums"
          data-test="shots-table"
        >
          <thead class="text-sm">
            <tr>
              <th class="text-left py-1">
                Bet on
              </th><th>Races that paid</th><th>Middle person</th><th>Never won once</th><th>Best of 4,000</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in rows"
              :key="r.name"
              class="border-t border-neutral-800"
            >
              <th class="text-left py-2 text-neutral-100">
                {{ r.name }}
              </th><td>{{ r.hits }}</td><td>{{ r.middle }}</td><td>{{ r.nothing }}</td><td>{{ r.best }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </LearnSection>
    <LearnSection title="Reaching a goal">
      <template #intuition>
        <p>Here the choice does matter. With $20 and a goal of $30, middle prices get there far more often than favorites. Favorites win small, so it takes a great many races, and the cut takes a bite out of every one. The longest shot usually runs out of money before it comes in at all.</p>
        <p>The front page shows the odds for each way of playing. Look at both columns: even the best way of playing loses the whole $20 more often than it makes the goal.</p>
      </template>
    </LearnSection>
    <LearnSection title="Covering everything">
      <template #intuition>
        <p>You can bet on all ten pairs and win every single race. You will also lose about 15% of your money, a little more smoothly than everyone else.</p>
      </template>
    </LearnSection>
  </LearnPage>
</template>
