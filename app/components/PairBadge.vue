<!-- Saddlecloths: the pair you are betting on, or any horses in any order. -->
<script setup lang="ts">
import { computed } from 'vue'
import type { Horse } from '~/engine/board'
import { PAIRS } from '~/engine/board'
import { SILKS } from '~/utils/rooms'

const props = defineProps<{ pair?: number, horses?: readonly Horse[], small?: boolean }>()
const cloths = computed(() => (props.horses ?? PAIRS[props.pair ?? 0]!).map(h => ({ h, style: { background: SILKS[h].cloth, color: SILKS[h].ink } })))
</script>

<template>
  <span
    class="badge"
    :class="{ small }"
  >
    <span class="sr-only">{{ cloths.map(c => c.h).join(' and ') }}</span>
    <b
      v-for="c in cloths"
      :key="c.h"
      :style="c.style"
      aria-hidden="true"
    >{{ c.h }}</b>
  </span>
</template>

<style scoped>
.badge { display: inline-flex; gap: 3px; flex: none; }
b { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 6px; border: 1.5px solid #000a; font: 18px/1 Bungee, sans-serif; box-shadow: inset 0 0 0 1px #fff5; }
.small b { width: 21px; height: 21px; font-size: 12px; border-radius: 4px; }
</style>
