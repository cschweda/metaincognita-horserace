<!-- A still of a room's table, drawn by the same code as the race. -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { drawTable, TABLE_H, TABLE_W } from '~/utils/tableArt'
import { roomById, ROOMS } from '~/utils/rooms'

const props = defineProps<{ room: string }>()
const el = ref<HTMLCanvasElement | null>(null)
const SCALE = 0.62
onMounted(async () => {
  await Promise.all([document.fonts?.load('20px Bungee'), document.fonts?.load('20px Shrikhand')]).catch(() => {})
  // one at a time, so four of them don't hold the page up
  await new Promise(done => window.setTimeout(done, 60 * ROOMS.findIndex(r => r.id === props.room)))
  const g = el.value?.getContext('2d')
  if (g) drawTable(g, SCALE, { room: roomById(props.room), laps: [0.93, 0.99, 0.945, 1.0, 0.9], clock: 1.2, running: true, won: [], mine: [], wet: false, calm: true })
})
</script>

<template>
  <canvas
    ref="el"
    :width="TABLE_W * SCALE"
    :height="TABLE_H * SCALE"
    aria-hidden="true"
  />
</template>

<style scoped>
canvas { display: block; width: 100%; height: auto; aspect-ratio: 1000 / 560; background: #1b0a12; }
</style>
