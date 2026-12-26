// Draws the PNG icons from public/icons/icon.svg. Run it again only after changing the drawing.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const svg = readFileSync('public/icons/icon.svg', 'utf8')
const square = svg.replace(' rx="112"', '') // Phones cut their own corners.
const browser = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch({ channel: 'chrome' }))
for (const [name, size, source] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['maskable-512', 512, square], ['apple-touch-icon', 180, square]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${source}`)
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true })
}
await browser.close()
