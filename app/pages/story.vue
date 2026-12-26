<script setup lang="ts">
import RoomPicture from '~/components/RoomPicture.vue'

const CUTS = [
  ['Las Vegas Hilton', 10.13], ['Caesars Palace', 14.90], ['Luxor', 15.32], ['Frontier', 20.14], ['The D', 20.16]
] as const
const SOURCES = [
  ['Wizard of Odds: Sigma Derby', 'https://wizardofodds.com/games/derby/'],
  ['Wikipedia: Sigma Derby', 'https://en.wikipedia.org/wiki/Sigma_Derby'],
  ['Atlas Obscura: What is Sigma Derby?', 'https://www.atlasobscura.com/articles/what-is-sigma-derby'],
  ['CDC Gaming: Derek Stevens and a good old-fashioned horse race game', 'https://cdcgaming.com/commentary/derek-stevens-and-a-good-old-fashioned-horse-race-game/'],
  ['CDC Gaming: Sigma Derby makes a comeback', 'https://cdcgaming.com/focus-on-next-gaming-popular-80s-racetrack-game-sigma-derby-makes-a-comeback/'],
  ['Casinos.com: New Sigma Derby debuts at Four Queens', 'https://www.casinos.com/us/news/new-sigma-derby-debuts-at-four-queens-before-hitting-the-strip'],
  ['Casino.org: The last original moves to the Golden Gate', 'https://www.casino.org/news/vegas-parade-to-trot-last-remaining-sigma-derby-slot-to-new-casino/']
] as const
</script>

<template>
  <article class="story">
    <header>
      <h1>The little horses that wouldn't leave</h1>
      <p>For forty years, some of the most loyal gamblers in Las Vegas have sat shoulder to shoulder, yelling at plastic horses over a quarter.</p>
    </header>
    <RoomPicture
      room="lounge"
      class="hero"
    />
    <section>
      <h2>1985: a table from Japan</h2>
      <p>The game was called Sigma Derby, after the Japanese company that made it, Sigma Game. Five mechanical horses ran around an oval track under a clear cover. Up to ten people sat around it, each with their own screen of prices and a slot for quarters.</p>
      <p>There was one bet: the two horses that come in first and second, in either order. Prices ran from 2 to 200 for a quarter. A race came around about every minute and a half.</p>
      <p>What it had that a slot machine didn't was other people. Everyone watched the same race. Half the table wanted the 3 horse and the other half wanted it to fall over.</p>
    </section>
    <section>
      <h2>Camels, cabs and chariots</h2>
      <p>As the Strip's casinos took on themes, some of the horses changed too. Luxor, the pyramid, raced camels. New York-New York raced taxis. Caesars Palace had chariots.</p>
      <p>Our Pyramid Stakes and Crosstown Cabs rooms are a nod to two of those. The art and the names are ours.</p>
      <div class="pair">
        <RoomPicture room="pyramid" />
        <RoomPicture room="crosstown" />
      </div>
    </section>
    <section>
      <h2>What it cost to sit there</h2>
      <p>The prices on the board give away the house's cut, and the Wizard of Odds went around and measured it. These are the shares of every bet the machines kept.</p>
      <div class="bars">
        <BarRow
          v-for="[name, cut] in CUTS"
          :key="name"
          :label="name"
          :value="`${cut.toFixed(2)}%`"
          :share="cut / 25"
          color="#e0533a"
        />
        <BarRow
          label="Double-zero roulette"
          value="5.26%"
          :share="5.26 / 25"
          color="#4ade80"
        />
      </div>
      <p>That is a steep cut. It was also a slow one: a dollar a race, forty races an hour, 15% kept, comes to about $6 an hour. For a seat, a crowd and something to shout at, plenty of people thought that was fair.</p>
    </section>
    <section>
      <h2>Why they went away</h2>
      <p>Casinos did the same sum from the other side. The table took up the floor space of a bank of slot machines, 14 by one count and more by another, and a slot machine plays a new game every few seconds. The horses were also old, and their parts were no longer made.</p>
      <p>One by one they were pulled out. The MGM Grand's went in 2018. That left one of the originals: a machine from the New Frontier that had been in storage until The D, downtown, put it back to work in 2012.</p>
      <p>Its last race there was on June 14, 2026. Two days later it was paraded over to its new home at the Golden Gate.</p>
    </section>
    <section>
      <h2>And came back</h2>
      <p>Meanwhile, a new version had appeared. It keeps the mechanical horses and the shared table and adds modern screens, bets from 25¢ to $5, and tickets in place of buckets of quarters. The Four Queens had it first. The Venetian, the Palazzo and the Strat followed.</p>
      <p>A casino can set it to return anywhere from 86% to 94%. The board still gives it away, if you do the sum. <NuxtLink to="/learn/board">Here's how</NuxtLink>.</p>
    </section>
    <section>
      <h2>What we changed</h2>
      <p>The bet, the range of prices, the 20-quarter limit and the way each pair's chance follows from its price are all like the original. The horses' looks, names and rooms are made up, and so are the four regulars.</p>
      <p>We added two things no casino offers: you choose the house's cut, and an X-ray shows the true odds before you bet.</p>
      <p>Racing Form is ours alone. The real machine's horses had no past and no form: they were five numbers with prices. We gave twelve of them a record, a way of running and a track they like, and let a crowd set the prices, so that there is something to read. <NuxtLink to="/learn/form">How to read the form</NuxtLink>.</p>
      <NuxtLink
        class="go"
        to="/"
      >
        Go to the races
      </NuxtLink>
    </section>
    <section class="sources">
      <h2>Sources</h2>
      <ul>
        <li
          v-for="[name, url] in SOURCES"
          :key="url"
        >
          <a :href="url">{{ name }}</a>
        </li>
      </ul>
      <p>Two-Bit Downs is an original, educational simulator. It isn't connected to Sigma or to any casino named here.</p>
    </section>
  </article>
</template>

<style scoped>
.story { min-height: 100%; padding: 34px 16px 50px; background: #1b0a12; color: #f4e9dc; font-size: 18px; line-height: 1.6; }
.story > * { max-width: 780px; margin-inline: auto; }
h1 { font: clamp(34px, 6.5vw, 62px)/1.05 var(--font-sign); color: #ffe08a; text-wrap: balance; }
header p { margin: 14px 0 22px; font-size: 21px; line-height: 1.45; }
h2 { margin: 34px 0 8px; font: clamp(21px, 3.4vw, 28px)/1.15 Bungee, sans-serif; color: #ff9a7a; }
section p + p { margin-top: 12px; }
.hero, .pair canvas { border: 4px solid #e8b64c; border-radius: 14px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; }
.bars { margin: 14px 0; padding: 14px 16px; border-radius: 12px; background: #0f0509; line-height: 1.2; }
a { color: #ffd24a; text-decoration: underline; text-underline-offset: 3px; }
a:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.go { display: inline-block; margin-top: 18px; padding: 12px 28px; border: 3px solid #ffd98a; border-radius: 30px; background: #b3122a; color: #fff; font: 20px/1.2 Bungee, sans-serif; text-decoration: none; }
.sources { font-size: 16px; }
.sources ul { margin-bottom: 12px; list-style: disc; padding-left: 22px; }
@media (max-width: 560px) { .pair { grid-template-columns: 1fr; } .story { font-size: 17px; } }
</style>
