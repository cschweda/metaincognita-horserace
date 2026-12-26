<script setup lang="ts">
import { computed } from 'vue'
import { useTrophyStore } from '~/stores/trophies'
import { ROOMS } from '~/utils/rooms'
import { LESSONS, TROPHIES } from '~/utils/trophies'

const trophies = useTrophyStore()
const shelf = computed(() => TROPHIES.map(t => ({
  ...t,
  got: trophies.earned.includes(t.id),
  sofar: t.id === 'rooms' ? `${trophies.rooms.length} of ${ROOMS.length}` : t.id === 'lessons' ? `${trophies.lessons.length} of ${LESSONS.length}` : ''
})))
</script>

<template>
  <div class="trophies">
    <div class="inner">
      <h1>Trophies: {{ trophies.earned.length }} of {{ TROPHIES.length }}</h1>
      <p>Every one is for trying or learning something. None needs a bigger bet, a long session or a big win.</p>
      <ul>
        <li
          v-for="t in shelf"
          :key="t.id"
          :class="{ got: t.got }"
          data-test="trophy"
        >
          <AppTrophyCup :tier="t.tier" />
          <div>
            <b>{{ t.name }}</b>
            <p>{{ t.how }}</p>
            <p class="tier">
              {{ t.tier }}{{ t.got ? ', earned' : t.sofar ? `, ${t.sofar} so far` : '' }}
            </p>
          </div>
        </li>
      </ul>
      <p>Your trophies are saved in this browser. Starting a new session doesn't clear them.</p>
    </div>
  </div>
</template>

<style scoped>
.trophies { min-height: 100%; background: #07323a; color: #fff; }
.inner { display: grid; gap: 18px; max-width: 1080px; margin: 0 auto; padding: 34px 16px 48px; font-size: 16px; }
h1 { font: clamp(28px, 6vw, 48px)/1.05 Bungee, sans-serif; }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 12px; }
li { display: grid; grid-template-columns: 50px minmax(0, 1fr); gap: 14px; align-items: center; padding: 12px 16px; border-radius: 16px; background: #0a3a43; }
li:not(.got) svg { filter: grayscale(1) brightness(.6); }
.got { background: #0f5563; }
b { font-size: 18px; }
li p { font-size: 15px; line-height: 1.3; }
.tier { color: #ffe27a; }
.tier::first-letter { text-transform: uppercase; }
</style>
