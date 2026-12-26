<!-- The lap counter over the table: which lap the leader is on, and how much is left. The
     caller says the same thing aloud, so the sign itself is hidden from screen readers. -->
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ state: 'waiting' | 'running' | 'over', /** laps run by the leader */ leader: number, laps: number, /** what it's like out there, in Racing Form */ track?: string }>()
const lap = computed(() => Math.min(props.laps, Math.max(1, Math.floor(props.leader) + 1)))
const final = computed(() => props.state === 'running' && lap.value === props.laps)
const title = computed(() => props.state === 'waiting' ? 'Race' : props.state === 'over' ? 'Finish' : final.value ? 'Final lap' : 'Lap')
const filled = (n: number): string => `${Math.round((props.state === 'waiting' ? 0 : Math.min(1, Math.max(0, props.leader - n + 1))) * 100)}%`
</script>

<template>
  <div
    class="sign"
    :class="{ final, over: state === 'over' }"
    aria-hidden="true"
    data-test="laps"
  >
    <span class="title">{{ title }}</span>
    <span
      v-if="state === 'waiting'"
      class="count"
    >{{ laps }} <small>{{ laps === 1 ? 'lap' : 'laps' }}</small></span>
    <span
      v-else
      :key="lap"
      class="count"
    >{{ lap }}/{{ laps }}</span>
    <span
      v-if="track"
      class="title"
    >{{ track }}</span>
    <span class="bars">
      <i
        v-for="n in laps"
        :key="n"
      ><b :style="{ width: filled(n) }" /></i>
    </span>
  </div>
</template>

<style scoped>
.sign { position: absolute; right: 1.6%; top: 2.6%; width: clamp(84px, 23cqw, 220px); display: grid; justify-items: center; gap: .35em; padding: .55em .6em .65em; border: .2em solid var(--trim); border-radius: .7em; background: #080405f2; color: #ffb84a; font-size: clamp(9px, 1.9cqw, 17px); box-shadow: 0 .3em 1.2em #000b; }
.title { font: 1.15em/1 Bungee, sans-serif; color: #fff; white-space: nowrap; }
.count { font: 700 4em/.95 Orbitron, monospace; text-shadow: 0 0 .25em #ff8a00b0; white-space: nowrap; animation: flip .45s ease-out; }
.count small { font-size: .38em; }
.bars { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: .35em; width: 100%; }
.bars i { height: .6em; overflow: hidden; border-radius: .3em; background: #4a3420; }
.bars b { display: block; height: 100%; background: #ffb84a; }
.final { background: #a50f26; border-color: #ffe27a; color: #ffe27a; animation: glow .8s ease-in-out infinite alternate; }
.final .bars i { background: #5a0814; }
.final .bars b { background: #ffe27a; }
@keyframes flip { from { transform: scale(1.7); opacity: 0; } }
@keyframes glow { to { box-shadow: 0 0 1.8em .5em #ffcf4ad0; } }
@media (prefers-reduced-motion: reduce) { .count, .final { animation: none; } }
</style>
