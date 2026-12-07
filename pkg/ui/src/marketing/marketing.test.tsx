// @vitest-environment jsdom

/**
 * The marketing components' contract, asserted on compiled markup: the slot
 * marks, the tokens that became classes, the document a crawler reads. Never on
 * computed style.
 */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { GuiProvider } from '@hanzo/gui'

import config from '../gui-config'
import { PageLoading } from './PageLoading'

export const html = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <GuiProvider config={config} defaultTheme="dark">
      {node}
    </GuiProvider>,
  )

describe('PageLoading', () => {
  it('is one status region holding one spinner and nothing else', () => {
    const out = html(<PageLoading />)
    expect(out).toMatch(/data-slot="page-loading"/)
    expect(out).toMatch(/role="status"[^>]*aria-label="Loading"|aria-label="Loading"[^>]*role="status"/)
    expect(out.match(/data-slot="spinner"/g)).toHaveLength(1)
    expect(out).not.toMatch(/<(a|button|header|footer|nav)[ >]/)
  })

  it('fills the viewport from tokens, so the frame after it starts the same size', () => {
    const out = html(<PageLoading label="Signing in" />)
    expect(out).toContain('aria-label="Signing in"')
    expect(out).toMatch(/class="[^"]*_minH-100dvh/)
  })
})

import { ClosingCta } from './ClosingCta'
import { Faq } from './Faq'
import { Footer } from './Footer'
import { Hero } from './Hero'
import { Media } from './Media'
import { Lede, Line } from './type'
import { Plans } from './Plans'
import { Feature, FeatureGrid, LogoRow, PageHeader, Quote, Section, Steps } from './blocks'
import { charge, merged, money, saving, seats, way, type PlanRow } from './rows'

const PLANS: PlanRow[] = [
  { id: 'free', name: 'Free', priceMonthly: 0, category: 'personal', features: ['Chat with every model'] },
  { id: 'pro', name: 'Pro', priceMonthly: 20, annualTotal: 200, category: 'personal', popular: true, features: ['Agents', 'Dev'] },
  {
    id: 'team',
    name: 'Team',
    priceMonthly: 24,
    annualTotal: 240,
    category: 'team',
    pricePerUser: true,
    limits: { minSeats: 2 },
    features: ['Shared workspace'],
  },
  { id: 'enterprise', name: 'Enterprise', priceMonthly: null, category: 'enterprise', contactSales: true, features: ['SSO'] },
]

describe('Hero', () => {
  const out = html(
    <Hero
      title="Build what’s next"
      subtitle="Chat to think it through."
      signIn={<form id="signin" />}
      terms="Terms"
      download={{ href: '/download', label: 'Download desktop app' }}
      media={<div id="demo" />}
    />,
  )

  it('carries the page’s one h1, the sign-in, and the download link', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1)
    expect(out).toContain('id="signin"')
    expect(out).toMatch(/<a[^>]*href="\/download"/)
  })

  it('stacks first and becomes two columns from the large breakpoint', () => {
    expect(out).toMatch(/data-slot="hero"[^>]*class="[^"]*_fd-column/)
    expect(out).toMatch(/_lg_fd-row|_fd-_lg_row/)
    expect(out).toContain('data-slot="hero-copy"')
    expect(out).toContain('data-slot="hero-media"')
  })

  it('reserves the media card’s shape from tokens before anything loads', () => {
    expect(out).toMatch(/data-slot="hero-media"[^>]*class="[^"]*_aspectRatio-/)
  })

  it('gives a self-shaped picture the column without the card around it', () => {
    const bare = html(<Hero title="Sign in" media={<i>shot</i>} mediaFrame={false} />)
    expect(bare).toContain('data-slot="hero-media"')
    expect(bare).not.toMatch(/data-slot="hero-media"[^>]*class="[^"]*_(aspectRatio|borderTopWidth|overflow)-/)
  })

  it('draws no media column when there is no media', () => {
    expect(html(<Hero title="Sign in" />)).not.toContain('data-slot="hero-media"')
  })
})

describe('Media', () => {
  it('is a muted looping video with a poster, autoplay and every source', () => {
    const out = html(
      <Media
        label="The builder at work"
        poster="/demo.jpg"
        sources={[
          { src: '/demo.webm', type: 'video/webm' },
          { src: '/demo.mp4', type: 'video/mp4' },
        ]}
      />,
    )
    expect(out).toMatch(/<video[^>]*autoPlay|<video[^>]*autoplay/i)
    expect(out).toMatch(/<video[^>]*muted/)
    expect(out).toMatch(/<video[^>]*loop/)
    expect(out).toContain('poster="/demo.jpg"')
    expect(out).toContain('<source src="/demo.webm" type="video/webm"')
    expect(out).toContain('<source src="/demo.mp4" type="video/mp4"')
    expect(out).toContain('aria-label="The builder at work"')
  })
})

describe('plans arithmetic', () => {
  it('reads the catalog and types no price of its own', () => {
    expect(money(20)).toBe('$20')
    expect(money(16.67)).toBe('$16.67')
    expect(charge(PLANS[1]!, 'year')).toBe(200)
    expect(saving(PLANS[1]!)).toBe(17)
    expect(seats(PLANS[2]!)).toBe(2)
    expect(way(PLANS[0]!)).toBe('free')
    expect(way(PLANS[3]!)).toBe('sales')
  })
})

describe('Plans', () => {
  const checkout = (p: PlanRow, every: string) => `/pay?plan=${p.id}&interval=${every}`
  const out = html(<Plans plans={PLANS} checkout={checkout} heading="h2" />)

  it('opens on Individual with a tab for Team & Enterprise', () => {
    expect(out).toContain('Individual')
    expect(out).toContain('Team &amp; Enterprise')
    expect(out).toMatch(/<h2[^>]*>Plans that grow with you/)
  })

  it('gives Free its own button and a paid plan the checkout for that plan', () => {
    expect(out).toMatch(/<a[^>]*href="\/login"[^>]*>Try Hanzo/)
    expect(out).toMatch(/<a[^>]*href="\/login\?next=%2Fpay%3Fplan%3Dpro%26interval%3Dmonth"[^>]*>Try Hanzo/)
    expect(out).toContain('No commitment · Cancel anytime')
  })

  it('offers the annual switch only where a year is sold, and names the saving', () => {
    expect(out).toContain('Save 17% with annual')
    expect(html(<Plans plans={[PLANS[0]!]} checkout={checkout} />)).not.toContain('with annual')
  })

  it('sends Enterprise to sales and quotes a seat floor on Team', () => {
    const team = html(<Plans plans={PLANS.filter((p) => p.category !== 'personal')} checkout={checkout} />)
    expect(team).toMatch(/<a[^>]*href="\/contact-sales"[^>]*>Get Enterprise plan/)
    expect(team).toMatch(/<a[^>]*href="\/login\?next=[^"]*"[^>]*>Get Team plan/)
    expect(team).toContain('$24')
    expect(team).toContain('USD/seat/month')
    expect(team).toContain('from 2 seats')
  })
})

describe('merged', () => {
  it('offers the Max tiers as one card priced from the cheaper', () => {
    const rows: PlanRow[] = [
      PLANS[0]!,
      { id: 'max5', name: 'Max 5x', priceMonthly: 100, category: 'personal', features: ['Everything in Pro', "5x Pro's usage"] },
      { id: 'max20', name: 'Max 20x', priceMonthly: 200, category: 'personal', features: ['Everything in Pro', "20x Pro's usage"] },
    ]
    const { plans, from } = merged(rows)
    expect(plans.map((p) => p.name)).toEqual(['Free', 'Max'])
    expect(plans[1]!.priceMonthly).toBe(100)
    expect(plans[1]!.features).toEqual(['Everything in Pro'])
    expect([...from]).toEqual(['max5'])
  })
})

describe('Footer', () => {
  it('names each column, draws its doors and puts the ask above them', () => {
    const out = html(
      <Footer
        ask={<form aria-label="Ask Hanzo anything" />}
        columns={[{ id: 'p', title: 'Product', href: '/products', links: [{ label: 'Models', href: '/models' }, { label: 'Docs', href: 'https://docs.hanzo.ai', out: true }] }]}
        legal={[{ label: 'Terms', href: '/terms' }]}
        copyright="© Hanzo"
      />,
    )
    expect(out).toMatch(/<footer/)
    expect(out.indexOf('Ask Hanzo anything')).toBeLessThan(out.indexOf('Product'))
    expect(out).toMatch(/<nav[^>]*aria-label="Product"/)
    expect(out).toMatch(/<a[^>]*href="\/models"[^>]*>Models/)
    expect(out).toMatch(/<a[^>]*href="https:\/\/docs\.hanzo\.ai"[^>]*target="_blank"/)
    expect(out).toMatch(/<nav[^>]*aria-label="Terms &amp; Policies"/)
  })

  it('stands the site’s own line above the last row, which puts the copyright and the legal line first and the wordmark at its end', () => {
    const out = html(
      <Footer
        columns={[]}
        legal={[{ label: 'Terms', href: '/terms' }]}
        copyright="© Hanzo"
        wordmark={<span data-mark="">Hanzo AI</span>}
        after={<nav aria-label="Socials" />}
      />,
    )
    const at = (s: string) => out.indexOf(s)
    expect(at('aria-label="Socials"')).toBeLessThan(at('© Hanzo'))
    expect(at('© Hanzo')).toBeLessThan(at('Terms'))
    expect(at('Terms')).toBeLessThan(at('data-mark'))
    expect(at('data-mark')).toBeLessThan(at('</footer>'))
  })
})

describe('Faq', () => {
  it('keeps every answer in the document while the rows are closed', () => {
    const out = html(<Faq items={[{ q: 'Is it free?', a: 'The Free plan is.' }, { q: 'Can I cancel?', a: 'Anytime.' }]} />)
    expect(out.match(/<details/g)).toHaveLength(2)
    expect(out).toContain('The Free plan is.')
    expect(out).toContain('Anytime.')
    expect(out).not.toMatch(/<details[^>]* open/)
  })
})

describe('ClosingCta', () => {
  it('ends at sign-in, payment second, with the docs as the second way', () => {
    const out = html(<ClosingCta />)
    expect(out).toMatch(/<a[^>]*href="\/login"[^>]*>Try Hanzo/)
    expect(html(<ClosingCta next="/pay?plan=pro" />)).toMatch(/href="\/login\?next=%2Fpay%3Fplan%3Dpro"/)
    expect(out).toMatch(/<a[^>]*href="https:\/\/docs\.hanzo\.ai"[^>]*>Read the docs/)
    expect(out).not.toContain('Start free')
    expect(out).not.toContain('Choose plan')
  })

  it('is named by its own headline, so a host that says the words in a language names it in that language', () => {
    const out = html(<ClosingCta title="ابنِ ما هو قادم." />)
    expect(out).not.toContain('aria-label="Try Hanzo"')
    const id = out.match(/aria-labelledby="([^"]+)"/)?.[1]
    expect(id).toBeTruthy()
    expect(out).toMatch(new RegExp(`<h2[^>]*id="${id}"[^>]*>ابنِ ما هو قادم.`))
  })
})

describe('page blocks', () => {
  it('draw a page from content: one h1, sections with h2, features with h3', () => {
    const out = html(
      <>
        <PageHeader eyebrow="Platform" title="One cloud" lede="Everything runs on it." />
        <Section title="What it does">
          <FeatureGrid>
            <Feature title="Agents" href="/agents">Run them.</Feature>
            <Feature title="Models">Route them.</Feature>
          </FeatureGrid>
        </Section>
        <Steps steps={[{ title: 'Describe', body: 'Say it.' }, { title: 'Ship', body: 'Done.' }]} />
        <Quote quote="It shipped." name="A customer" role="CTO" />
        <LogoRow label="Trusted by" logos={[{ name: 'Acme' }, { name: 'Globex', href: 'https://globex.example' }]} />
      </>,
    )
    expect(out.match(/<h1[ >]/g)).toHaveLength(1)
    expect(out).toMatch(/<h2[^>]*>What it does/)
    expect(out.match(/<h3[ >]/g)?.length).toBeGreaterThanOrEqual(4)
    expect(out).toMatch(/<ol[^>]*data-slot="steps"/)
    expect(out).toMatch(/<figure[^>]*data-slot="quote"/)
    expect(out).toMatch(/<a[^>]*href="\/agents"/)
    expect(out).toContain('Acme')
  })
})

import { TextLink } from './Cta'

describe('TextLink', () => {
  it('is an anchor in the surrounding ink, underlined from tokens', () => {
    const out = html(<TextLink href="/pricing">pricing</TextLink>)
    expect(out).toMatch(/<a[^>]*href="\/pricing"[^>]*data-slot="text-link"|<a[^>]*data-slot="text-link"[^>]*href="\/pricing"/)
    expect(out).toMatch(/_td-underline/)
  })
})

import { Course, Mosaic, Slab, type Tracks } from './mosaic'

describe('Mosaic, Course and Slab', () => {
  /** The sheet gui writes with the markup: what each atomic class is. */
  const sheet = (out: string) => out.match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
  const wide = (rule: string) => new RegExp(`@media \\(min-width: 896px\\)\\{[^}]*${rule}`)

  it('stack a frame, rows and panes, each marked', () => {
    const out = html(
      <Mosaic>
        <Course>
          <Slab>a</Slab>
        </Course>
      </Mosaic>,
    )
    const at = (s: string) => out.indexOf(s)
    expect(at('data-slot="mosaic"')).toBeLessThan(at('data-slot="course"'))
    expect(at('data-slot="course"')).toBeLessThan(at('data-slot="slab"'))
  })

  it('frame the page by 6px and put 6px between rows', () => {
    const out = html(<Mosaic />)
    expect(out).toMatch(/data-slot="mosaic"[^>]*_pt-6px _pr-6px _pb-6px _pl-6px _gap-6px|data-slot="mosaic"[^>]*_gap-6px/)
    expect(sheet(out)).toMatch(/_gap-6px\{gap:6px/)
    for (const side of ['top', 'right', 'bottom', 'left']) expect(sheet(out)).toContain(`padding-${side}:6px`)
  })

  it('are one column with a 6px gap until 896px, and then a screen tall', () => {
    const css = sheet(html(<Course />))
    expect(css).toMatch(/display:grid/)
    expect(css).toMatch(/grid-template-columns:1fr;/)
    expect(css).toMatch(/gap:6px/)
    expect(css).toMatch(wide('min-height:calc\\(100svh - 12px\\)'))
    expect(css.replace(/@media[^{]*\{[^}]*\}\}/g, '')).not.toContain('100svh')
  })

  it.each<[Tracks, string]>([
    ['whole', '1fr'],
    ['halves', '1fr 1fr'],
    ['fifths', '2fr 3fr'],
    ['mast', 'max\\(392px, 25vw\\) 1fr'],
  ])('divide the width as %s from 896px up: %s', (tracks, list) => {
    expect(sheet(html(<Course tracks={tracks} />))).toMatch(wide(`grid-template-columns:${list};`))
  })

  it('round a pane with the large-surface corner, on the card ground with a hairline edge, inset 24 and then 65', () => {
    const out = html(<Slab>a</Slab>)
    const css = sheet(out)
    expect(css).toContain('border-top-left-radius:var(--radius-xl)')
    expect(css).toContain('background-color:var(--surface-card)')
    expect(css).toContain('box-shadow:inset 0 0 0 1px var(--border)')
    expect(css).toContain('padding-left:24px')
    expect(css).toMatch(wide('padding-left:65px'))
    expect(css).toContain('min-width:0px')
  })

  it('leave a media pane without inset and clip what is in it to the corner', () => {
    const out = html(<Slab media>a</Slab>)
    const classes = out.match(/data-slot="slab" class="([^"]*)"/)?.[1] ?? ''
    expect(classes).toMatch(/_ox-hidden _oy-hidden/)
    expect(classes).not.toMatch(/_p[trbl]-/)
  })

  it('take the element a caller names, and a caller’s own props over the defaults', () => {
    const out = html(
      <Mosaic render="main">
        <Slab render="section" bg="var(--surface-card-emphasis)" />
      </Mosaic>,
    )
    expect(out).toMatch(/<main[^>]*data-slot="mosaic"/)
    expect(out).toMatch(/<section[^>]*data-slot="slab"/)
    expect(sheet(out)).toContain('background-color:var(--surface-card-emphasis)')
  })
})

describe('a statement', () => {
  it('is one paragraph the type roles compose: the first sentence in primary ink, the rest in the lede’s secondary ink', () => {
    const out = html(
      <Lede>
        <Line>First.</Line> Rest.
      </Lede>,
    )
    expect(out.match(/<p[ >]/g)).toHaveLength(1)
    expect(out).toMatch(/<p[^>]*data-slot="lede"[^>]*>.*<span[^>]*>First\.<\/span> Rest\./)
    const css = out.match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('color:var(--ink)')
    expect(css).toContain('color:var(--muted-foreground)')
  })
})
