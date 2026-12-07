// The page of panes, measured in a real browser: the frame's margin, a row's
// height and tracks at every width the layout changes at, where a pane's text
// starts, that a media pane clips to its corner, that the ground reads against
// the page in both themes, and that the type roles compose a statement.
//
// Run: node scripts/mosaic.mjs [out-dir]   (needs dist/theme.css: `node scripts/compose-theme.mjs`)
//
// jsdom lays nothing out, and the whole question is layout: which track list a
// row has at 895 and at 896, how tall it is, where the text sits in a pane.
//
// Sizes are asserted to a pixel. A row's width and height, the halves and the
// mast are whole numbers. `2fr 3fr` is not: `fr` divides what is left after the
// 6px gap, so at 1440 it is 568.8 and 853.2, and it is held to the ratio (3 over
// 2) and to adding up to the row, not to a figure that ignores the gap.
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

import { alias } from './alias.mjs'

const UI = dirname(dirname(fileURLToPath(import.meta.url)))
const OUT = resolve(process.argv[2] ?? join(UI, 'test-results', 'mosaic'))
mkdirSync(OUT, { recursive: true })

const server = await createServer({
  root: UI,
  configFile: false,
  logLevel: 'error',
  css: { postcss: { plugins: [] } },
  resolve: { alias },
  optimizeDeps: { include: ['react', 'react-dom/client', 'react-native-web'] },
  server: { port: 0 },
})
await server.listen()
const base = `${server.resolvedUrls.local[0].replace(/\/$/, '')}/test/mosaic.html`

const browser = await chromium.launch()
const failures = []
let asserted = 0
const check = (ok, what) => {
  asserted++
  if (!ok) failures.push(what)
}
const near = (a, b, what) => check(Math.abs(a - b) <= 1, `${what}: ${a} is not ${b} (±1)`)
/** An inset is a whole number of px that is declared, so it is held exactly. */
const exactly = (a, b, what) => check(Math.abs(a - b) < 0.5, `${what}: ${a} is not ${b}`)

/** Every box read in ONE frame, so a scroll between two reads cannot skew them. */
const read = (tab) =>
  tab.evaluate(() => {
    const box = (el) => {
      const b = el.getBoundingClientRect()
      return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }
    }
    const rows = [...document.querySelectorAll('[data-row]')].map((row) => ({
      name: row.getAttribute('data-row'),
      ...box(row),
      panes: [...row.querySelectorAll(':scope > [data-slot="slab"]')].map((p) => ({
        ...box(p),
        text: p.querySelector('[data-text]') ? box(p.querySelector('[data-text]')) : null,
      })),
    }))
    return {
      vw: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
      page: box(document.querySelector('[data-page]')),
      rows,
    }
  })

const open = async (width, height, theme) => {
  const ctx = await browser.newContext({
    viewport: { width, height },
    colorScheme: theme,
    hasTouch: width < 600,
  })
  const tab = await ctx.newPage()
  const oops = []
  tab.on('pageerror', (e) => oops.push(String(e)))
  await tab.goto(`${base}?theme=${theme}`)
  await tab.waitForSelector('[data-row]', { timeout: 60_000 })
  // Is the instrument switched on. An unstyled document lays every box out as
  // plain block HTML and fails every question below for the wrong reason.
  const grid = await tab.evaluate(() => getComputedStyle(document.querySelector('[data-row]')).display)
  check(grid === 'grid', `${width}: styling arrived (a row is display ${grid})`)
  await tab.waitForTimeout(300)
  return { ctx, tab, oops }
}

const row = (r, name) => r.rows.find((x) => x.name === name)

// 1440 × 900, dark: the numbers the layout is made of.
{
  const { ctx, tab, oops } = await open(1440, 900, 'dark')
  const r = await read(tab)
  const halves = row(r, 'halves')
  near(halves.x, 6, '1440: the frame starts at x')
  near(halves.y, 6, '1440: the frame starts at y')
  near(halves.w, 1428, '1440: a row is the width less the frame')
  near(halves.h, 888, '1440: a row is a screen tall less the frame')
  const next = row(r, 'fifths')
  near(next.y, 900, '1440: the next row starts one screen down')
  near(row(r, 'mast').y, 1794, '1440: and the next')
  near(halves.panes[0].w, 711, '1440: halves, the first')
  near(halves.panes[1].w, 711, '1440: halves, the second')
  near(halves.panes[1].x - halves.panes[0].r, 6, '1440: halves are 6px apart')
  const [a, b] = row(r, 'fifths').panes
  near(a.w + 6 + b.w, 1428, '1440: 2fr 3fr fill the row')
  near(a.w * 3, b.w * 2, '1440: 2fr 3fr are in the ratio 2 to 3')
  near(a.w, 568.8, '1440: 2fr 3fr, the first (the width less the gap, two fifths)')
  const [m, rest] = row(r, 'mast').panes
  near(m.w, 392, '1440: mast, the side column')
  near(rest.w, 1030, '1440: mast, the rest')
  for (const p of [...halves.panes, a, b, m, rest]) exactly(p.text.x - p.x, 65, '1440: text starts 65px in')
  near(row(r, 'whole').panes[0].w, 1428, '1440: whole is one pane across')
  check(r.scroll <= r.vw, `1440: no sideways scroll (${r.scroll} > ${r.vw})`)

  // A row may grow with its content, and the next row follows it.
  const grown = await tab.evaluate(() => {
    const first = document.querySelector('[data-row="halves"] [data-text]')
    const pad = document.createElement('div')
    pad.style.height = '1400px'
    first.after(pad)
    const rows = [...document.querySelectorAll('[data-row]')]
    return { h: rows[0].getBoundingClientRect().height, next: rows[1].getBoundingClientRect().top }
  })
  check(grown.h > 1400, `1440: a row grows with its content (${grown.h})`)
  near(grown.next, 6 + grown.h + 6, '1440: the next row follows a grown row')
  await tab.reload()
  await tab.waitForSelector('[data-row]')
  await tab.waitForTimeout(300)

  // The plain row's two panes: media runs to the corner; the statement is one size.
  const panes = await tab.evaluate(() => {
    const css = (el) => getComputedStyle(el)
    const media = document.querySelector('[data-pane="media"]')
    const fill = media.querySelector('[data-fill]')
    const m = media.getBoundingClientRect()
    const f = fill.getBoundingClientRect()
    const inCorner = document.elementFromPoint(m.left + 1, m.top + 1)
    const slab = document.querySelector('[data-pane]:not([data-pane="media"]):not([data-pane="statement"])')
    const primary = document.querySelector('[data-primary]')
    const statement = document.querySelector('[data-statement]')
    const probe = (token) => {
      const el = document.createElement('i')
      el.style.color = `var(${token})`
      document.body.append(el)
      const c = css(el).color
      el.remove()
      return c
    }
    return {
      media: { pad: css(media).padding, overflow: css(media).overflow, fill: { x: f.left - m.left, y: f.top - m.top, w: f.width, h: f.height }, box: { w: m.width, h: m.height }, cornerIsFill: inCorner === fill },
      radius: css(slab).borderTopLeftRadius,
      edge: css(slab).boxShadow,
      statement: { primary: css(primary).fontSize, rest: css(statement).fontSize, primaryInk: css(primary).color, restInk: css(statement).color, foreground: probe('--foreground'), muted: probe('--muted-foreground') },
    }
  })
  check(panes.media.pad === '0px', `1440: a media pane has no inset (${panes.media.pad})`)
  check(panes.media.overflow === 'hidden', `1440: a media pane clips (${panes.media.overflow})`)
  near(panes.media.fill.x, 0, '1440: media starts at the pane edge')
  near(panes.media.fill.w, panes.media.box.w, '1440: media is the pane wide')
  check(!panes.media.cornerIsFill, '1440: media is clipped away at the rounded corner')
  check(panes.radius === '16px', `1440: a pane is rounded by the large-surface radius (${panes.radius})`)
  check(/inset/.test(panes.edge), `1440: a pane has the hairline edge (${panes.edge})`)
  check(panes.statement.primary === panes.statement.rest, `1440: a statement is one size (${panes.statement.primary} / ${panes.statement.rest})`)
  check(panes.statement.primaryInk === panes.statement.foreground, `1440: its first sentence is primary ink (${panes.statement.primaryInk})`)
  check(panes.statement.restInk === panes.statement.muted, `1440: the rest is secondary ink (${panes.statement.restInk})`)
  check(panes.statement.primaryInk !== panes.statement.restInk, '1440: and the two inks differ')
  await tab.screenshot({ path: join(OUT, '1440-dark.png') })
  check(oops.length === 0, `1440: page errors: ${oops.join(' | ')}`)
  await ctx.close()
}

// 1920: the mast is a quarter of the screen once a quarter is more than 392.
{
  const { ctx, tab } = await open(1920, 900, 'dark')
  const r = await read(tab)
  near(row(r, 'mast').panes[0].w, 480, '1920: mast, the side column is 25vw')
  await ctx.close()
}

// The edge the tracks open at: 896 is two columns, 895 is one.
{
  const { ctx, tab } = await open(896, 900, 'dark')
  const r = await read(tab)
  const [a, b] = row(r, 'halves').panes
  near(a.w, 439, '896: halves, the first')
  near(b.w, 439, '896: halves, the second')
  near(row(r, 'halves').h, 888, '896: a row is a screen tall')
  exactly(a.text.x - a.x, 65, '896: text starts 65px in')
  await ctx.close()
}
{
  const { ctx, tab } = await open(895, 900, 'dark')
  const r = await read(tab)
  const halves = row(r, 'halves')
  const [a, b] = halves.panes
  near(a.w, 883, '895: one column, the first pane is the row')
  near(b.w, 883, '895: one column, the second pane is the row')
  near(b.y - a.b, 6, '895: stacked panes are 6px apart')
  check(a.y < b.y && Math.abs(a.x - b.x) <= 1, '895: stacked in source order')
  near(halves.h, a.h + 6 + b.h, '895: a row is as tall as its panes, no minimum')
  exactly(a.text.x - a.x, 24, '895: text starts 24px in')
  await ctx.close()
}

// A phone, both themes.
for (const theme of ['dark', 'light']) {
  const { ctx, tab, oops } = await open(375, 812, theme)
  const r = await read(tab)
  const a = row(r, 'halves').panes[0]
  near(a.w, 363, `375 ${theme}: a pane is the width less the frame`)
  near(a.text.x, 30, `375 ${theme}: text starts at x`)
  check(r.scroll === 375, `375 ${theme}: no sideways scroll (${r.scroll})`)
  await tab.screenshot({ path: join(OUT, `375-${theme}.png`) })
  check(oops.length === 0, `375 ${theme}: page errors: ${oops.join(' | ')}`)
  await ctx.close()
}

// The ground reads against the page, in both themes.
for (const theme of ['dark', 'light']) {
  const { ctx, tab } = await open(1440, 900, theme)
  const g = await tab.evaluate(() => {
    const css = (el) => getComputedStyle(el)
    const probe = (token) => {
      const el = document.createElement('i')
      el.style.background = `var(${token})`
      document.body.append(el)
      const c = css(el).backgroundColor
      el.remove()
      return c
    }
    return {
      pane: css(document.querySelector('[data-slot="slab"]')).backgroundColor,
      card: probe('--surface-card'),
      page: css(document.body).backgroundColor,
    }
  })
  check(g.pane === g.card, `${theme}: a pane is on the card ground (${g.pane} vs ${g.card})`)
  check(g.pane !== g.page, `${theme}: the ground differs from the page (${g.pane})`)
  await tab.screenshot({ path: join(OUT, `1440-${theme}.png`) })
  await ctx.close()
}

await browser.close()
await server.close()

console.log(`mosaic: ${asserted} checks, screenshots in ${OUT}`)
if (failures.length) {
  console.error(failures.map((f) => `  ✗ ${f}`).join('\n'))
  process.exit(1)
}
console.log('mosaic: every check passed')
