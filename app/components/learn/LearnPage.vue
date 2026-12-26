<!-- The frame of a lesson: a way back, a title, and where to go next. -->
<script setup lang="ts">
defineProps<{ title: string, lead: string, next?: { to: string, label: string } }>()
</script>

<template>
  <article class="px-4 py-8 max-w-[760px] mx-auto space-y-8">
    <header class="space-y-3">
      <NuxtLink
        to="/learn"
        class="text-sm text-amber-400 hover:text-amber-300"
      >
        ← All lessons
      </NuxtLink>
      <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-100">
        {{ title }}
      </h1>
      <p class="text-lg text-neutral-300 leading-relaxed">
        {{ lead }}
      </p>
    </header>
    <slot />
    <footer
      v-if="next"
      class="pt-4 border-t border-neutral-800"
    >
      <NuxtLink
        :to="next.to"
        class="text-amber-400 hover:text-amber-300 font-semibold"
      >
        {{ next.label }} →
      </NuxtLink>
    </footer>
  </article>
</template>
