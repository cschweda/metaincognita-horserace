<script setup lang="ts">
import { computed, ref } from 'vue'
import LearnPage from '~/components/learn/LearnPage.vue'
import LearnSection from '~/components/learn/LearnSection.vue'
import { boardChances, boardReturn, CUTS, makeBoard } from '~/engine/board'
import { liveRng } from '~/engine/rng'
import { oneIn } from '~/utils/money'

/** Copied down by the Wizard of Odds in Laughlin, Nevada. */
const REAL = [5, 39, 200, 19, 4, 20, 2, 160, 15, 79]
const pays = ref<number[]>(REAL)
const real = ref(true)
const back = computed(() => boardReturn(pays.value))
const rows = computed(() => {
  const chances = boardChances(pays.value)
  return pays.value.map((p, i) => ({ i, p, share: (1 / p).toFixed(3), chance: chances[i]!, often: oneIn(chances[i]!), worth: (p * chances[i]! * 100).toFixed(1) }))
})
const sum = computed(() => pays.value.reduce((s, p) => s + 1 / p, 0))
function another(): void {
  real.value = false
  pays.value = makeBoard(liveRng, CUTS[Math.floor(liveRng() * CUTS.length)]!.keep)
}
</script>

<template>
  <LearnPage
    title="Read the board"
    lead="Ten pairs, ten prices. Together they tell you what the house keeps, and the machine never mentions it."
    :next="{ to: '/learn/due', label: 'Next: no horse is due' }"
  >
    <LearnSection title="What a price means">
      <template #intuition>
        <p>You bet on which two horses come in first and second, in either order. If the board says 15, a winning quarter gets you 15 quarters back.</p>
        <p>Your own quarter is one of the 15, so you are 14 ahead. Casinos call that <b>15 for one</b>. A price of 2 for one only doubles your money.</p>
      </template>
    </LearnSection>

    <LearnSection
      title="Finding the house's cut"
      headline-label="This board pays back"
      :headline="`${(back * 100).toFixed(1)}¢ of every dollar`"
    >
      <template #intuition>
        <p>Suppose you wanted the same amount back whatever happened. You'd bet a little on the big prices and a lot on the small ones: $1 ÷ price on each pair.</p>
        <p>Add those bets up. On this board, being sure of getting $1 back costs <b>${{ sum.toFixed(3) }}</b>. The extra is the house's cut. Divide 1 by that total and you have the payback.</p>
      </template>
      <p class="text-sm">
        {{ real ? 'This is a real board, copied down at a Laughlin, Nevada casino by the Wizard of Odds.' : 'This one was just made by the same code as the table.' }}
        <button
          type="button"
          class="ml-1 underline underline-offset-4 text-amber-400 cursor-pointer"
          data-test="another-board"
          @click="another"
        >
          Show another board
        </button>
      </p>
      <div class="overflow-x-auto">
        <table
          class="w-full min-w-[430px] text-right tabular-nums"
          data-test="board-table"
        >
          <thead class="text-sm">
            <tr>
              <th class="text-left py-1">
                Pair
              </th><th>Pays</th><th>1 ÷ price</th><th>Comes in</th><th>Worth per $1</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in rows"
              :key="r.i"
              class="border-t border-neutral-800"
            >
              <td class="text-left py-1.5">
                <PairBadge
                  :pair="r.i"
                  small
                />
              </td><td class="text-amber-300 font-bold">
                {{ r.p }}
              </td><td>{{ r.share }}</td><td>{{ r.often }}</td><td>{{ r.worth }}¢</td>
            </tr>
          </tbody>
        </table>
      </div>
    </LearnSection>

    <LearnSection title="Why the last column never changes">
      <template #intuition>
        <p>These machines draw each pair exactly as often as its price implies, less the same cut for all ten. So there is no bargain to spot, and studying the board can't help you pick.</p>
        <p>It can tell you whether to sit down. The boards measured on real machines kept from about 10% to about 20%. Double-zero roulette, a few steps away, keeps 5.3%.</p>
      </template>
    </LearnSection>
    <p class="text-sm text-neutral-400">
      The method and the measurements are from the <a
        class="underline text-amber-400"
        href="https://wizardofodds.com/games/derby/"
      >Wizard of Odds</a>. Our boards are made to follow it.
    </p>
  </LearnPage>
</template>
