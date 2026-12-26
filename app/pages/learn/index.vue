<script setup lang="ts">
import LearnTopicCard from '~/components/learn/LearnTopicCard.vue'
import { useTrophyStore } from '~/stores/trophies'

const trophies = useTrophyStore()
const topics = [
  { to: '/learn/board', icon: 'i-lucide-percent', title: 'Read the board', blurb: 'The prices give away exactly what the house keeps. How to work it out in a minute.' },
  { to: '/learn/due', icon: 'i-lucide-dices', title: 'No horse is due', blurb: 'Your pair hasn\'t come in for forty races. What are its chances now?' },
  { to: '/learn/long-shots', icon: 'i-lucide-activity', title: 'Favorites and long shots', blurb: 'They cost the same. They feel nothing alike.' },
  { to: '/learn/form', icon: 'i-lucide-newspaper', title: 'How to read the form', blurb: 'In Racing Form the horses last and the crowd can be wrong. What to look for.' },
  { to: '/learn/glossary', icon: 'i-lucide-book-a', title: 'Glossary', blurb: 'Quinella, for one, takeout: the words around the table, in plain English.' }
]
</script>

<template>
  <div class="px-4 py-8 max-w-[900px] mx-auto space-y-8">
    <header class="space-y-2">
      <h1 class="text-4xl font-bold tracking-tight">
        <span class="text-amber-400">Learn</span> the race
      </h1>
      <p class="text-neutral-300 max-w-2xl leading-relaxed">
        The table shows you galloping horses. These pages show you what the prices are saying.
      </p>
    </header>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <LearnTopicCard
        v-for="t in topics"
        :key="t.to"
        v-bind="t"
        :done="trophies.lessons.includes(t.to)"
      />
    </div>
    <NuxtLink
      to="/lab"
      class="inline-flex items-center gap-2 text-sm text-amber-400 hover:text-amber-300"
    >
      Try it all in the Race Lab →
    </NuxtLink>
  </div>
</template>
