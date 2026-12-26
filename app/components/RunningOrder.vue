<!-- Who is in front right now, over the table. The caller says it aloud, so this is for the eye only. -->
<script setup lang="ts">
import type { Horse } from '~/engine/board'
import { SILKS } from '~/utils/rooms'

defineProps<{ order: readonly Horse[], mine: readonly Horse[] }>()
</script>

<template>
  <TransitionGroup
    tag="ol"
    name="swap"
    class="order"
    aria-hidden="true"
    data-test="running-order"
  >
    <li
      v-for="h in order"
      :key="h"
      :class="{ mine: mine.includes(h) }"
      :style="{ background: SILKS[h].cloth, color: SILKS[h].ink }"
    >
      {{ h }}
    </li>
  </TransitionGroup>
</template>

<style scoped>
.order { position: absolute; left: 1.6%; bottom: 2.6%; display: flex; gap: .3em; padding: .4em; border: .15em solid var(--trim); border-radius: .6em; background: #080405e8; font-size: clamp(10px, 2.1cqw, 19px); }
li { display: grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: .3em; font: 1em/1.7em Bungee, sans-serif; opacity: .75; }
.mine { opacity: 1; outline: .17em solid #ffe27a; outline-offset: .06em; }
.swap-move { transition: transform .3s; }
@media (prefers-reduced-motion: reduce) { .swap-move { transition: none; } }
</style>
