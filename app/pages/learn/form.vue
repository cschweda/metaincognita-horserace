<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import LearnPage from '~/components/learn/LearnPage.vue'
import LearnSection from '~/components/learn/LearnSection.vue'
import type { FormPlanId } from '~/engine/form'
import { drawCard, drawFormRace, FORM_PLANS, formPrices, newStable, recordRace, suits, trueChances } from '~/engine/form'
import { seededRng } from '~/engine/rng'
import { formReturn } from '~/engine/simulate'

const KEEP = 0.15
const SHOWN: readonly FormPlanId[] = ['f-lately', 'f-longest', 'f-eyes', 'f-favorite', 'f-suited']
const plans = ref<{ name: string, back: number }[]>([])
const NAMES = ['Wrong on both', 'Wrong on one', 'Neither here nor there', 'Right on one', 'Right on both']
const fits = ref<{ name: string, wins: number, back: number }[]>([])
onMounted(() => {
  plans.value = SHOWN.map(id => ({ name: FORM_PLANS.find(p => p.id === id)!.name, back: formReturn(id, KEEP) }))
  const rng = seededRng(7)
  const sums = NAMES.map(() => ({ n: 0, wins: 0, back: 0 }))
  for (let s = 0; s < 100; s++) {
    let stable = newStable(rng)
    for (let d = 0; d < 40; d++) {
      const card = drawCard(rng)
      const [pays, win] = [formPrices(stable, card, KEEP, rng), trueChances(stable, card)]
      card.runners.forEach((id, i) => {
        const fit = suits(stable[id]!, card)
        const sum = sums[fit.distance + fit.track + 2]!
        sum.n++
        sum.wins += win[i]!
        sum.back += win[i]! * pays[i]!
      })
      stable = recordRace(stable, card, drawFormRace(rng, stable, card))
    }
  }
  fits.value = sums.map((s, i) => ({ name: NAMES[i]!, wins: s.wins / s.n, back: s.back / s.n }))
})
const cents = (x: number): string => `${(x * 100).toFixed(0)}¢`
const best = computed(() => plans.value.at(-1)?.back ?? 0)
</script>

<template>
  <LearnPage
    title="How to read the form"
    lead="In Racing Form the same twelve horses keep coming back, and the crowd sets the prices. The crowd can be wrong."
    :next="{ to: '/learn/glossary', label: 'Next: the glossary' }"
  >
    <LearnSection title="What the form tells you">
      <template #intuition>
        <ul class="list-disc pl-6 space-y-2">
          <li><b>How it runs.</b> A fast starter is better over 1 lap. A late closer is better over 2. A steady horse doesn't mind.</li>
          <li><b>The track it likes.</b> Some like it wet, some like it dry.</li>
          <li><b>Its last five finishes</b>, newest first, and its wins so far.</li>
        </ul>
        <p>Then look at the sign over the table: 1 lap or 2, wet or dry. That is today's question. Which horse is today made for?</p>
      </template>
    </LearnSection>
    <LearnSection title="What the crowd gets wrong">
      <template #intuition>
        <p>The crowd knows roughly which horses are good. But it is too impressed by how a horse ran last time, and makes too little of the distance and the rain. So horses that suit the day tend to pay a bit more than they should. We ran 4,000 races:</p>
      </template>
      <div data-test="fits">
        <BarRow
          v-for="f in fits"
          :key="f.name"
          :label="f.name"
          :value="`${(f.wins * 100).toFixed(0)}% win, ${cents(f.back)} back`"
          :share="f.back / 1.2"
        />
      </div>
      <p class="text-neutral-300 leading-relaxed">
        "Back" is what comes back from each dollar bet on them to win, with the house keeping 15%.
      </p>
    </LearnSection>
    <LearnSection title="How much is that worth?">
      <template #intuition>
        <p>Here is what each way of picking a winner gets back, again at 15%:</p>
      </template>
      <div data-test="plans">
        <BarRow
          v-for="p in plans"
          :key="p.name"
          :label="p.name"
          :value="cents(p.back)"
          :share="p.back / 1.2"
        />
      </div>
      <p class="text-neutral-300 leading-relaxed">
        Backing the horse that suits the day gets you {{ cents(best) }} of each dollar: about even. Set the house's cut lower and it comes out a little ahead; set it to 20% and it loses. Chasing last week's winner is the worst of the lot, because everybody else is chasing it too.
      </p>
    </LearnSection>
    <LearnSection title="Does this work at a real track?">
      <template #intuition>
        <p>The idea is real: at a racetrack you bet against the other people there, and the track takes its cut whoever wins. To come out ahead you have to be better than the crowd by more than that cut.</p>
        <p>The ease of it is not. We made up these horses and this crowd, and gave the crowd a simple blind spot. Real crowds are far harder to beat.</p>
        <p>And none of it applies to the classic game. On the real machine the horses had no form, and nothing you could read would help.</p>
      </template>
    </LearnSection>
  </LearnPage>
</template>
