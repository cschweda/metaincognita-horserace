<script setup lang="ts">
import LearnPage from '~/components/learn/LearnPage.vue'

const WORDS: [string, string][] = [
  ['Board', 'The ten pairs and their prices for the next race. It changes every time.'],
  ['Call to the Post', 'The bugle tune that brings the horses to the track.'],
  ['Dry spell', 'A run of races without a winning bet. On long shots, hundreds of races is ordinary.'],
  ['Due', 'What people say of a pair that hasn\'t come in lately. It has no effect on the next race.'],
  ['Exacta', 'Racing Form: a bet on the first two finishers in the right order.'],
  ['Favorite', 'The pair with the lowest price, and so the likeliest to come in.'],
  ['Form', 'What is known about a horse: how it runs, the track it likes and how it has done. Only Racing Form has it. The real machine had none.'],
  ['For one', 'A price that counts your own stake. 15 for one hands you 15 coins, one of them yours. 15 to one would hand you 16.'],
  ['House edge', 'The share of each bet the casino keeps in the long run. On these machines it was about 10% to 20%.'],
  ['Long shot', 'A pair with a high price that rarely comes in.'],
  ['Payback', 'What comes back to players from each dollar bet, in the long run. A 15% edge is an 85% payback.'],
  ['Photo finish', 'A finish too close to call by eye. Here it is always for second place, the one that decides who gets paid.'],
  ['Place', 'Racing Form: a bet that a horse comes first or second.'],
  ['Quinella', 'A bet on the first two finishers in either order. It is the only bet on the real machine.'],
  ['Rail', 'The edge of the track, and the people who lean on it.'],
  ['Silks', 'A jockey\'s colored jacket. Ours follow the saddlecloth colors American tracks use: 1 red, 2 white, 3 blue, 4 yellow, 5 green.'],
  ['Stretch', 'The last straight run to the line.'],
  ['Takeout', 'The racetrack\'s word for its cut of the money bet.'],
  ['Two bits', 'An old American name for a quarter.'],
  ['X-ray', 'Our own switch. It shows how often each pair really comes in, which no casino machine did.']
]
</script>

<template>
  <LearnPage
    title="Glossary"
    lead="The words around the table, in plain English."
  >
    <dl class="space-y-4">
      <div
        v-for="[word, meaning] in WORDS"
        :key="word"
        class="border-t border-neutral-800 pt-3"
      >
        <dt class="font-bold text-amber-400">
          {{ word }}
        </dt>
        <dd class="text-neutral-300 leading-relaxed">
          {{ meaning }}
        </dd>
      </div>
    </dl>
  </LearnPage>
</template>
