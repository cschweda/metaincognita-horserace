<!-- One labelled bar. -->
<script setup lang="ts">
defineProps<{ label: string, value: string, share: number, color?: string }>()
</script>

<template>
  <div class="row">
    <span>{{ label }}</span>
    <i aria-hidden="true"><b :style="{ width: `${Math.min(100, share * 100)}%`, background: color ?? '#fbbf24' }" /></i>
    <strong>{{ value }}</strong>
  </div>
</template>

<style scoped>
.row { display: grid; grid-template-columns: minmax(96px, 30%) 1fr minmax(64px, auto); align-items: center; gap: 12px; min-height: 30px; font-size: 15px; }
i { height: 16px; border-radius: 4px; background: #ffffff1c; overflow: hidden; }
i b { display: block; height: 100%; border-radius: 4px; }
strong { text-align: right; font-variant-numeric: tabular-nums; color: #fff; }
</style>
