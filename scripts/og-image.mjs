#!/usr/bin/env node
// Draws public/og-image.png, the picture people see when they share a link, with the
// game's own art: `pnpm og`. Needs Chrome; set CHROME_PATH if it isn't in the usual place.
import { readFileSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import puppeteer from 'puppeteer-core'

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const { outputFiles } = await build({
  entryPoints: ['scripts/og-art.ts'], bundle: true, write: false, format: 'iife', globalName: 'og', alias: { '~': './app' }
})
const font = (name, file) => `@font-face{font-family:${name};font-weight:400 900;src:url(data:font/woff2;base64,${readFileSync(`public/fonts/${file}`, 'base64')})}`
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true })
const page = await browser.newPage()
await page.setContent(`<style>${font('Bungee', 'Bungee-Regular.woff2')}${font('Shrikhand', 'Shrikhand-Regular.woff2')}${font('Orbitron', 'Orbitron-Variable.woff2')}</style><canvas width="1200" height="630"></canvas>`)
await page.addScriptTag({ content: outputFiles[0].text })
const png = await page.evaluate(async () => {
  await Promise.all(['20px Bungee', '20px Shrikhand', '700 20px Orbitron'].map(f => document.fonts.load(f)))
  const canvas = document.querySelector('canvas')
  window.og.drawCard(canvas.getContext('2d'))
  return canvas.toDataURL('image/png').split(',')[1]
})
writeFileSync('public/og-image.png', Buffer.from(png, 'base64'))
await browser.close()
console.log('public/og-image.png written')
