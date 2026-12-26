// Tests the production build in a real browser, under a subpath like GitHub Pages.
// Run "npm run build" first. Uses the installed Edge or Chrome.
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { chromium } from 'playwright-core'

const BASE = '/ai-learning-companion/'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }
const WIDTHS = [360, 390, 430, 768, 1024, 1440]
const PAGES = ['dashboard', 'roadmap', 'lessons', 'day/1', 'day/6', 'day/13', 'day/13/project', 'day/14/project', 'day/15', 'day/16', 'day/17', 'day/18', 'day/19', 'day/20', 'day/20/project', 'day/21', 'day/21/project', 'day/22', 'day/23', 'day/24', 'day/25', 'day/26', 'day/27', 'day/27/project', 'day/28', 'day/28/project', 'day/29', 'day/30', 'day/31', 'practice', 'bookmarks', 'revision', 'progress', 'search', 'more', 'nowhere']
let server, browser, url
let newVersion = false // Pretends that a new version was published.

// A browser sometimes hangs while it starts, above all on a busy build machine. Then try the next one.
async function startBrowser(channels = ['msedge', 'chrome', 'msedge', 'chrome']) {
  const problems = []
  for (const channel of channels) {
    try {
      return await chromium.launch({ channel, timeout: 20000 })
    } catch (error) {
      problems.push(`${channel}: ${error.message.split('\n')[0]}`)
    }
  }
  throw new Error(`No browser started. ${problems.join(' | ')}`)
}

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname
    try {
      if (!path.startsWith(BASE)) throw new Error('outside the subpath')
      const file = join('dist', normalize(path.slice(BASE.length) || 'index.html'))
      let body = await readFile(file)
      if (newVersion && file.endsWith('sw.js')) body = body.toString().replace(/VERSION = "\w+"/, 'VERSION = "next"')
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  url = `http://127.0.0.1:${server.address().port}${BASE}`
  browser = await startBrowser()
  if (process.env.SHOTS) await mkdir(process.env.SHOTS, { recursive: true })
}, 100000)
afterAll(async () => {
  await browser?.close()
  server?.close()
}, 30000)

async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.location().url) && errors.push(m.text()))
  return { context, page, errors }
}
async function start(page, name = 'Learner 1') {
  await page.goto(url)
  await page.getByRole('textbox').fill(name)
  await page.getByRole('button', { name: /^(Start|Add)$/ }).click()
  await page.getByRole('link', { name: 'Start learning' }).waitFor()
}
const shot = (page, name, fullPage = false) => process.env.SHOTS && page.screenshot({ path: join(process.env.SHOTS, `${name}.png`), fullPage })

describe.concurrent('layout', () => {
  // Linux and Android have wider letters than Windows, so 360 px is also tested with wide fonts.
  test.each([...WIDTHS.map((w) => [w, 'normal']), [360, 'wide']])('no sideways scrolling and big enough touch targets at %i px with %s fonts', async (width, fonts) => {
    const { context, page, errors } = await open({ viewport: { width, height: 844 }, hasTouch: width < 1024, isMobile: width < 1024 })
    await start(page)
    if (fonts === 'wide') await page.addStyleTag({ content: ':root { --mono: "Courier New", monospace !important } body, button, input { font-family: Verdana, "DejaVu Sans", sans-serif !important } code, pre { letter-spacing: .02em }' })
    for (const p of PAGES) {
      await page.goto(`${url}#/${p}`)
      await page.locator('h1').first().waitFor()
      if (['day/1', 'day/6', 'day/13', 'day/15', 'day/16', 'day/17', 'day/18', 'day/19', 'day/20', 'day/21', 'day/22', 'day/23', 'day/24', 'day/25', 'day/26', 'day/27', 'day/28', 'day/29', 'day/30'].includes(p)) {
        await page.getByRole('button', { name: 'Expand all sections' }).click()
        await page.locator('summary').evaluateAll((all) => all.forEach((el) => el.click()))
        expect(await page.locator('details:not([open])').count(), `${p}: everything is open`).toBe(0)
      }
      if (p === 'day/6' || p.endsWith('/project')) {
        const choices = await page.locator('.tracks input').all()
        for (const choice of choices.length ? choices : [null]) {
          await choice?.check()
          for (const b of await page.locator('.step-toggle').all()) if ((await b.getAttribute('aria-expanded')) === 'false') {
            await b.click()
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
          }
        }
      }
      if (p === 'search') {
        await page.getByRole('searchbox').fill('model')
        await page.getByText(/The best 30 of/).waitFor()
      }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(wide, `${p} at ${width}`).toBeLessThanOrEqual(0)
      const clipped = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => !el.closest('pre, .table-wrap, .sr') && el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.className || el.tagName))
      expect(clipped, `${p} at ${width}`).toEqual([])
      if (width < 1024) {
        const small = await page.evaluate(() => [...document.querySelectorAll('button, .btn, .bar a, .days a, .row, summary')].filter((el) => el.offsetParent && el.getBoundingClientRect().height < 43.5).map((el) => el.textContent))
        expect(small, `${p} at ${width}`).toEqual([])
      }
    }
    expect(errors).toEqual([])
    await context.close()
  }, 90000)
})

describe.concurrent('learning', () => {
  test('quiz, bookmark, completion and learner separation all survive a reload', async () => {
    const { context, page, errors } = await open()
    await start(page, 'One')
    await page.goto(`${url}#/day/1/simple-explanation`)
    await page.locator('#concept-stateless').getByRole('button', { name: 'Save' }).click()
    await page.goto(`${url}#/day/1/knowledge-check`)
    const q = page.locator('.question')
    await q.nth(0).getByRole('button', { name: 'The model needs more training' }).click()
    await q.nth(0).getByText('Not quite').waitFor()
    await q.nth(1).getByRole('button', { name: /room for only/ }).click()
    await q.nth(2).getByRole('button', { name: /cut off/ }).click()
    await q.nth(3).getByRole('button', { name: /^Low/ }).click()
    await q.nth(4).getByRole('button', { name: /Compare/ }).click()
    await q.nth(4).getByRole('button', { name: /main points/ }).click()
    await page.getByText('4 of 5 correct.').waitFor()
    await shot(page, 'quiz')
    await page.getByRole('button', { name: 'Mark as complete' }).click()
    await page.reload()
    await page.getByText('4 of 5 correct.').waitFor()

    await page.goto(`${url}#/dashboard`)
    await page.getByText('1 of 30 days complete').waitFor()
    await page.getByRole('heading', { name: 'Prompts and tokens' }).waitFor()
    await page.getByText('The model has no memory').waitFor()
    await page.getByText('1 quiz answer to review').waitFor()
    await page.goto(`${url}#/revision`)
    await page.locator('summary').first().waitFor()

    await page.goto(`${url}#/dashboard`)
    await page.getByRole('button', { name: 'Switch' }).click()
    await page.getByRole('textbox').fill('Two')
    await page.getByRole('button', { name: 'Add' }).click()
    await page.getByText('0 of 30 days complete').waitFor()
    await page.getByRole('button', { name: 'Switch' }).click()
    await page.getByRole('button', { name: 'One' }).click()
    await page.getByText('1 of 30 days complete').waitFor()
    expect(errors).toEqual([])
    await context.close()
  }, 40000)

  test('a project with a choice remembers it, and shows only its own steps', async () => {
    const { context, page, errors } = await open()
    await start(page)
    await page.goto(`${url}#/day/21/project`)
    await page.getByRole('radio', { name: /Support agent/ }).waitFor()
    expect(await page.locator('.step-toggle').count()).toBe(0)
    await page.getByRole('radio', { name: /Invoice reader/ }).check()
    await page.getByText('0 of 5 steps done').waitFor()
    await page.getByRole('button', { name: 'Done, next step' }).click()
    await page.getByText('1 of 5 steps done').waitFor()
    await page.reload()
    await page.getByText('1 of 5 steps done').waitFor()
    expect(await page.getByRole('radio', { name: /Invoice reader/ }).isChecked()).toBe(true)
    await shot(page, 'project-choice')
    expect(errors).toEqual([])
    await context.close()
  }, 40000)

  test('resumes at the paragraph where reading stopped', async () => {
    const { context, page } = await open()
    await start(page)
    await page.goto(`${url}#/day/1/how-it-works`)
    await page.getByText('Why it makes things up').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 60))
    await page.waitForTimeout(900)
    await page.goto(`${url}#/dashboard`)
    await page.getByText('You stopped at “How it works”.').waitFor()
    await page.reload()
    await page.getByRole('link', { name: 'Continue learning' }).click()
    await page.getByText('Why it makes things up').waitFor()
    await page.waitForTimeout(300)
    const top = await page.getByText('Why it makes things up').evaluate((el) => el.getBoundingClientRect().top)
    expect(Math.abs(top)).toBeLessThan(200)
    await context.close()
  }, 30000)

  test('a project build carries on at the next unfinished step after a reload', async () => {
    const { context, page, errors } = await open()
    await start(page)
    await page.goto(`${url}#/day/6/project`)
    await page.getByText('0 of 7 steps done', { exact: false }).waitFor()
    await page.getByRole('button', { name: 'Done, next step' }).click()
    await page.getByRole('button', { name: /^2\. Stream from the model/ }).and(page.locator('[aria-expanded="true"]')).waitFor()
    await page.reload()
    await page.getByText('1 of 7 steps done', { exact: false }).waitFor()
    await page.getByRole('button', { name: /^2\. / }).and(page.locator('[aria-expanded="true"]')).waitFor()
    await page.getByRole('button', { name: /^1\. / }).click()
    await page.getByRole('button', { name: 'Mark as not done' }).click()
    await page.getByText('0 of 7 steps done', { exact: false }).waitFor()
    expect(errors).toEqual([])
    await context.close()
  }, 30000)

  test('search opens the exact place, and Back returns to the results', async () => {
    const { context, page, errors } = await open()
    await start(page)
    await page.goto(`${url}#/day/1/how-it-works`)
    await page.getByText('Why it makes things up').waitFor()
    await page.goto(`${url}#/search`)
    const box = page.getByRole('searchbox')
    await box.fill('zzzz')
    await page.getByText('Nothing found.', { exact: false }).waitFor()
    await box.fill('why it makes things up')
    await page.locator('.result-row').first().waitFor()
    await shot(page, 'search')
    await page.locator('.result-row').first().click()
    const heading = page.getByRole('heading', { name: 'Why it makes things up' })
    await heading.waitFor()
    await page.waitForTimeout(300)
    expect(Math.abs(await heading.evaluate((el) => el.getBoundingClientRect().top))).toBeLessThan(200)
    await page.goBack()
    await page.locator('.result-row').first().waitFor()
    expect(await box.inputValue()).toBe('why it makes things up')

    // A project step opens even when it is not the next unfinished one.
    await box.fill('stream from the model')
    await page.locator('.result-row[href*="/day/6/project/"]').first().click()
    await page.locator('.step-toggle[aria-expanded="true"]', { hasText: 'Stream from the model' }).waitFor()
    // So does a step of one project choice.
    await page.goto(`${url}#/search`)
    await box.fill('invoice reader')
    const step = page.locator('.result-row[href*="/day/21/project/"]').first()
    const id = (await step.getAttribute('href')).split('/').at(-1)
    await step.click()
    await page.locator(`#step-${id}[aria-expanded="true"]`).waitFor()
    expect(errors).toEqual([])
    await context.close()
  }, 40000)

  test('progress moves to another device with a file, and can be undone', async () => {
    const phone = await open()
    await start(phone.page, 'Anna')
    await phone.page.goto(`${url}#/day/3`)
    await phone.page.getByRole('button', { name: 'Mark as complete' }).click()
    await phone.page.getByRole('button', { name: 'Mark as not complete' }).waitFor()
    await phone.page.goto(`${url}#/more`)
    const [download] = await Promise.all([phone.page.waitForEvent('download'), phone.page.getByRole('button', { name: 'Save progress file' }).click()])
    expect(download.suggestedFilename()).toMatch(/^progress-anna-\d{4}-\d\d-\d\d\.json$/)
    const buffer = await readFile(await download.path())

    const laptop = await open()
    const { page } = laptop
    await start(page, 'Ben')
    await page.goto(`${url}#/day/1`)
    await page.getByRole('button', { name: 'Mark as complete' }).click()
    await page.getByRole('button', { name: 'Mark as not complete' }).waitFor()
    await page.goto(`${url}#/more`)
    const input = page.locator('input[type="file"]')
    await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
    await page.getByText('Nothing was changed.', { exact: false }).waitFor()
    await input.setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer })
    await page.getByText('This file belongs to Anna', { exact: false }).waitFor()
    await shot(page, 'transfer', true)
    await page.getByRole('button', { name: 'Add to my progress' }).click()
    await page.getByText('You now have 2 days complete.', { exact: false }).waitFor()
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.getByText('Undone.', { exact: false }).waitFor()
    await page.goto(`${url}#/dashboard`)
    await page.getByText('1 of 30 days complete').waitFor()
    await page.goto(`${url}#/more`)
    await input.setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer })
    await page.getByRole('button', { name: 'Add to my progress' }).click()
    await page.getByText('You now have 2 days complete.', { exact: false }).waitFor()
    await page.reload()
    await page.goto(`${url}#/dashboard`)
    await page.getByText('2 of 30 days complete').waitFor()
    expect([...phone.errors, ...laptop.errors]).toEqual([])
    await phone.context.close()
    await laptop.context.close()
  }, 40000)

  test('works by keyboard, and the next button opens the next section', async () => {
    const { context, page } = await open({ viewport: { width: 1280, height: 800 } })
    await start(page)
    await page.goto(`${url}#/day/1`)
    await page.getByRole('button', { name: 'Next: Simple explanation' }).press('Enter')
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => document.activeElement.textContent)).toContain('Simple explanation')
    await context.close()
  }, 30000)

  test('blocked storage shows a warning but the lessons still open', async () => {
    const { context, page } = await open()
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } }))
    await start(page)
    await page.getByRole('alert').waitFor()
    await page.goto(`${url}#/day/1`)
    await page.getByRole('heading', { name: 'Set up and first call' }).waitFor()
    await context.close()
  }, 30000)

  test('a lesson that fails to load can be retried', async () => {
    const { context, page } = await open()
    await start(page)
    await context.setOffline(true)
    await page.goto(`${url}#/day/1`)
    await page.getByText('This lesson could not be opened').waitFor()
    await context.setOffline(false)
    await page.getByRole('button', { name: 'Try again' }).click()
    await page.getByRole('heading', { name: 'Set up and first call' }).waitFor()
    await context.close()
  }, 30000)
})

describe('as an app', () => {
  const cacheNames = (page) => page.evaluate(() => caches.keys())

  test('every lesson and the search open without internet', async () => {
    const { context, page, errors } = await open({ serviceWorkers: 'allow' })
    await start(page)
    await page.goto(`${url}#/more`)
    await page.getByText('All lessons are saved on this device.', { exact: false }).waitFor({ timeout: 20000 })
    await shot(page, 'app', true)
    await context.setOffline(true)
    await page.reload()
    for (let day = 1; day <= 30; day++) {
      await page.goto(`${url}#/day/${day}`)
      await page.getByText(`Day ${day} of 30`, { exact: false }).waitFor()
      await page.getByRole('button', { name: 'Expand all sections' }).waitFor()
    }
    await page.goto(`${url}#/search`)
    await page.getByRole('searchbox').fill('embedding')
    await page.locator('.result-row').first().waitFor()
    expect(await page.evaluate(async () => (await fetch('files/acme-handbook.pdf')).ok)).toBe(true)
    expect(errors).toEqual([])
    await context.close()
  }, 60000)

  test('a new version waits for the button, and progress stays', async () => {
    const { context, page } = await open({ serviceWorkers: 'allow' })
    await start(page)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.goto(`${url}#/day/1`)
    await page.getByRole('button', { name: 'Mark as complete' }).click()
    await page.getByRole('button', { name: 'Mark as not complete' }).waitFor()
    await page.evaluate(() => caches.open('another-site'))
    const [old] = await cacheNames(page)
    try {
      newVersion = true
      await page.reload()
      const button = page.getByRole('button', { name: 'Update' })
      await button.waitFor({ timeout: 20000 })
      expect(await cacheNames(page)).toContain(old)
      await Promise.all([page.waitForEvent('load'), button.click()])
      await page.getByRole('button', { name: 'Mark as not complete' }).waitFor()
      await expect.poll(() => cacheNames(page)).toEqual(expect.arrayContaining(['another-site', 'ai-learning-companion-next']))
      await expect.poll(async () => (await cacheNames(page)).length).toBe(2)
      expect(await button.count()).toBe(0)
    } finally {
      newVersion = false
    }
    await context.close()
  }, 60000)

  test('the browser accepts it as an app, and the install button works once', async () => {
    const { context, page } = await open({ serviceWorkers: 'allow' })
    await start(page)
    const cdp = await context.newCDPSession(page)
    const manifest = await cdp.send('Page.getAppManifest')
    expect(manifest.errors).toEqual([])
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
    expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito')).toEqual([])
    for (const { src } of JSON.parse(manifest.data).icons) expect(await page.evaluate(async (s) => (await fetch(s)).ok, src)).toBe(true)

    await page.goto(`${url}#/more`)
    await page.evaluate(() => {
      const e = new Event('beforeinstallprompt', { cancelable: true })
      e.prompt = async () => { window.asked = (window.asked ?? 0) + 1 }
      window.dispatchEvent(e)
    })
    await page.getByRole('button', { name: 'Install the app' }).click()
    await page.getByText('open your browser’s menu', { exact: false }).waitFor()
    expect(await page.evaluate(() => window.asked)).toBe(1)
    await context.close()
  }, 40000)

  test('an iPhone gets the Home Screen steps', async () => {
    const { context, page } = await open({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' })
    await start(page)
    await page.goto(`${url}#/more`)
    await page.getByText('choose Add to Home Screen', { exact: false }).waitFor()
    await shot(page, 'app-iphone', true)
    await context.close()
  }, 30000)
})

test.runIf(process.env.SHOTS)('screenshots', async () => {
  const phone = await open({ deviceScaleFactor: 1 })
  await start(phone.page)
  await shot(phone.page, 'phone-home', true)
  await phone.page.goto(`${url}#/day/1/how-it-works`)
  await phone.page.waitForTimeout(400)
  await shot(phone.page, 'phone-lesson', true)
  await phone.page.goto(`${url}#/day/6/project`)
  await phone.page.waitForTimeout(400)
  await shot(phone.page, 'phone-build')
  await phone.page.goto(`${url}#/day/5/simple-explanation`)
  await phone.page.waitForTimeout(400)
  await shot(phone.page, 'phone-day5', true)
  const wide = await open({ viewport: { width: 1366, height: 900 }, colorScheme: 'dark' })
  await start(wide.page)
  await wide.page.goto(`${url}#/day/1/build-it`)
  await wide.page.getByText('What each part does').first().evaluate((el) => el.scrollIntoView({ block: 'end' }))
  await wide.page.waitForTimeout(400)
  await shot(wide.page, 'wide-lesson')
  await wide.page.goto(`${url}#/roadmap`)
  await wide.page.waitForTimeout(200)
  await shot(wide.page, 'wide-roadmap')
}, 40000)
