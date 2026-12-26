<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTrackStore } from '~/stores/track'
import { TROPHY_KEY, useTrophyStore } from '~/stores/trophies'
import { initCasinoAudio, setOnFloor } from '~/utils/casinoAudio'
import { APP_VERSION } from '~/utils/version'

const store = useTrackStore()
const trophies = useTrophyStore()
store.open()
const route = useRoute()
const path = computed(() => route.path.replace(/(.)\/$/, '$1'))

// The main area is the scroller and outlives page changes: start each page at its top.
const mainEl = ref<HTMLElement | null>(null)
watch(() => route.path, () => {
  if (route.hash === '') mainEl.value?.scrollTo(0, 0)
}, { flush: 'post' })
// A lesson counts as read once you have scrolled to the end of it.
function onScroll(): void {
  const el = mainEl.value
  if (el === null || el.scrollTop <= 0 || el.scrollTop + el.clientHeight < el.scrollHeight - 200) return
  trophies.read(route.path)
  if (path.value === '/story') trophies.earn('story')
}
watch(path, at => setOnFloor(at === '/' || at === '/race'), { immediate: true })
let quiet = (): void => {}
const onStorage = (e: StorageEvent): void => {
  if (e.key === TROPHY_KEY) trophies.merge()
}
onMounted(() => {
  quiet = initCasinoAudio()
  window.addEventListener('storage', onStorage)
})
onBeforeUnmount(() => {
  quiet()
  window.removeEventListener('storage', onStorage)
})

const NAV = [
  { to: '/', icon: 'i-lucide-store', label: 'Rooms' },
  { to: '/race', icon: 'i-lucide-flag', label: 'Race' },
  { to: '/lab', icon: 'i-lucide-flask-conical', label: 'Lab' },
  { to: '/learn', icon: 'i-lucide-book-open', label: 'Learn' },
  { to: '/story', icon: 'i-lucide-landmark', label: 'Story' },
  { to: '/history', icon: 'i-lucide-scroll-text', label: 'History' },
  { to: '/trophies', icon: 'i-lucide-trophy', label: 'Trophies' }
]
</script>

<template>
  <div class="h-dvh flex flex-col bg-neutral-950 text-neutral-300">
    <nav
      aria-label="App"
      class="h-9 flex items-center justify-between gap-2 px-3 bg-neutral-900 border-b border-neutral-800 shrink-0 z-50"
    >
      <div class="flex items-center gap-2 min-w-0">
        <AppHubLink />
        <span
          class="h-4 w-px bg-neutral-800"
          aria-hidden="true"
        />
        <NuxtLink
          v-if="path !== '/'"
          to="/"
          class="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-200 transition-colors whitespace-nowrap"
          data-test="to-rooms"
        >
          <UIcon
            name="i-lucide-arrow-left"
            class="w-3.5 h-3.5"
          /> Rooms
        </NuxtLink>
        <span
          v-else
          class="text-xs text-neutral-400 whitespace-nowrap truncate"
        ><span class="text-amber-500">Two-Bit</span> Downs</span>
      </div>
      <SoundSwitches />
    </nav>

    <!-- relative: hidden screen-reader text deep in a long page must not scroll the window -->
    <main
      ref="mainEl"
      class="relative flex-1 min-h-0 overflow-y-auto"
      @scroll.passive="onScroll"
    >
      <slot />
    </main>

    <TrophyToast />

    <nav
      aria-label="Pages"
      class="h-9 flex items-center justify-between px-3 bg-neutral-900 border-t border-neutral-800 shrink-0"
    >
      <div class="flex items-center gap-4 max-sm:gap-3 max-[359px]:gap-2 max-[359px]:tracking-tighter whitespace-nowrap">
        <NuxtLink
          v-for="item in NAV"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-1.5 text-xs transition-colors text-neutral-400 hover:text-neutral-300"
          active-class=""
          exact-active-class="text-amber-400 hover:text-amber-300"
        >
          <UIcon
            :name="item.icon"
            class="w-3.5 h-3.5 max-sm:hidden"
          />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </div>
      <div class="flex items-center gap-3 min-w-0">
        <span
          class="text-[10px] text-neutral-400 max-lg:sr-only"
        >Play money only — bankrolls are fictitious</span>
        <span
          data-test="app-version"
          class="text-[10px] font-mono text-neutral-400 max-sm:hidden"
        >v{{ APP_VERSION }}</span>
        <a
          href="https://github.com/cschweda/metaincognita-horserace"
          target="_blank"
          rel="noopener noreferrer"
          class="text-neutral-500 hover:text-neutral-300 transition-colors max-sm:hidden"
          aria-label="Source on GitHub"
        >
          <UIcon
            name="i-lucide-github"
            class="w-3.5 h-3.5"
          />
        </a>
      </div>
    </nav>
  </div>
</template>
